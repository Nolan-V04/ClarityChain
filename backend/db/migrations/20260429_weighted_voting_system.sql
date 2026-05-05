-- ============================================================================
-- Migration: Implement Weighted Voting System with Timeout & Email Support
-- ============================================================================

-- 1. ALTER requests table: Add voting-related columns
ALTER TABLE requests
ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS selected_voters_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS votes_received_count INTEGER DEFAULT 0;

-- Ensure status has correct values
ALTER TABLE requests
ADD CONSTRAINT check_request_status 
CHECK (status IN ('pending', 'voting', 'approved', 'rejected', 'expired', 'disbursed'));

-- 2. CREATE donation_weights view: Calculate each donor's weight per fund
CREATE OR REPLACE VIEW donation_weights AS
SELECT
  d.fund_id,
  d.donor_id,
  SUM(d.amount) as total_donated,
  (SUM(d.amount)::NUMERIC / NULLIF((SELECT SUM(amount) FROM donations WHERE fund_id = d.fund_id), 0)) as donation_weight
FROM donations d
GROUP BY d.fund_id, d.donor_id;

-- 3. CREATE request_voting_state table: Track voting session info
CREATE TABLE IF NOT EXISTS request_voting_state (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID UNIQUE NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
  total_weight NUMERIC(20,10) DEFAULT 0, -- Sum of all selected voters' weights
  approve_weight NUMERIC(20,10) DEFAULT 0, -- Sum of approve votes' weights
  reject_weight NUMERIC(20,10) DEFAULT 0, -- Sum of reject votes' weights
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  finalized BOOLEAN DEFAULT FALSE,
  final_decision TEXT, -- approved | rejected | expired
  finalized_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX idx_voting_state_expires ON request_voting_state(expires_at);
CREATE INDEX idx_voting_state_finalized ON request_voting_state(finalized);

-- 4. ALTER request_votes: Add weight tracking
ALTER TABLE request_votes
ADD COLUMN IF NOT EXISTS voter_weight NUMERIC(20,10) DEFAULT 1, -- Weight at time of vote
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT now();

-- 5. CREATE assigned_voters_with_weight table: Replaces fund_assigned_donors
-- Tracks selected voters and their donation weight for weighted voting
CREATE TABLE IF NOT EXISTS assigned_voters_with_weight (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
  donor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  donor_weight NUMERIC(20,10) NOT NULL DEFAULT 0, -- Donation weight at selection time
  has_voted BOOLEAN DEFAULT FALSE,
  voted_at TIMESTAMP WITH TIME ZONE,
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE (request_id, donor_id)
);

CREATE INDEX idx_assigned_voters_request ON assigned_voters_with_weight(request_id);
CREATE INDEX idx_assigned_voters_donor ON assigned_voters_with_weight(donor_id);
CREATE INDEX idx_assigned_voters_has_voted ON assigned_voters_with_weight(has_voted);

-- 6. CREATE voter_notifications table: Track email notifications sent
CREATE TABLE IF NOT EXISTS voter_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  voter_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL DEFAULT 'vote_request', -- vote_request | vote_reminder | vote_final
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  email TEXT NOT NULL,
  status TEXT DEFAULT 'sent', -- sent | failed | bounced
  UNIQUE (request_id, voter_id, notification_type)
);

CREATE INDEX idx_notifications_request ON voter_notifications(request_id);
CREATE INDEX idx_notifications_voter ON voter_notifications(voter_id);

-- 7. FUNCTION: Calculate weighted approval for a request
CREATE OR REPLACE FUNCTION calculate_weighted_approval(p_request_id UUID)
RETURNS TABLE (
  total_weight NUMERIC,
  approve_weight NUMERIC,
  reject_weight NUMERIC,
  approval_percentage NUMERIC,
  is_approved BOOLEAN,
  votes_received INTEGER,
  total_voters INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COALESCE(SUM(avw.donor_weight), 0)::NUMERIC as total_weight,
    COALESCE(SUM(CASE WHEN rv.vote = TRUE THEN avw.donor_weight ELSE 0 END), 0)::NUMERIC as approve_weight,
    COALESCE(SUM(CASE WHEN rv.vote = FALSE THEN avw.donor_weight ELSE 0 END), 0)::NUMERIC as reject_weight,
    CASE 
      WHEN COALESCE(SUM(avw.donor_weight), 0) > 0 
      THEN ROUND((COALESCE(SUM(CASE WHEN rv.vote = TRUE THEN avw.donor_weight ELSE 0 END), 0) / COALESCE(SUM(avw.donor_weight), 0)) * 100, 2)
      ELSE 0
    END::NUMERIC as approval_percentage,
    CASE 
      WHEN COALESCE(SUM(avw.donor_weight), 0) > 0 
      THEN (COALESCE(SUM(CASE WHEN rv.vote = TRUE THEN avw.donor_weight ELSE 0 END), 0) / COALESCE(SUM(avw.donor_weight), 0)) >= 0.6
      ELSE FALSE
    END as is_approved,
    COUNT(DISTINCT rv.id)::INTEGER as votes_received,
    COUNT(DISTINCT avw.id)::INTEGER as total_voters
  FROM assigned_voters_with_weight avw
  LEFT JOIN request_votes rv ON rv.request_id = avw.request_id AND rv.donor_id = avw.donor_id
  WHERE avw.request_id = p_request_id;
END;
$$ LANGUAGE plpgsql;

-- 8. FUNCTION: Finalize voting after timeout
CREATE OR REPLACE FUNCTION finalize_expired_voting()
RETURNS TABLE (finalized_count INTEGER, approved_count INTEGER, rejected_count INTEGER) AS $$
DECLARE
  v_record RECORD;
  v_approved_count INTEGER := 0;
  v_rejected_count INTEGER := 0;
  v_finalized_count INTEGER := 0;
BEGIN
  -- Find all expired voting sessions that haven't been finalized
  FOR v_record IN
    SELECT rvs.id, rvs.request_id, rvs.fund_id
    FROM request_voting_state rvs
    WHERE rvs.finalized = FALSE AND rvs.expires_at <= NOW()
  LOOP
    -- Calculate final weighted approval
    SELECT approve_weight, total_weight, is_approved, votes_received, total_voters
    INTO v_record.approve_weight, v_record.total_weight, v_record.is_approved, v_record.votes_received, v_record.total_voters
    FROM calculate_weighted_approval(v_record.request_id);

    -- Determine final decision
    IF v_record.votes_received = 0 THEN
      -- No votes received - mark as expired
      UPDATE request_voting_state
      SET finalized = TRUE, final_decision = 'expired', finalized_at = NOW()
      WHERE id = v_record.id;
      
      UPDATE requests
      SET status = 'expired'
      WHERE id = v_record.request_id;
    ELSIF v_record.is_approved THEN
      -- Approved by weighted voting
      UPDATE request_voting_state
      SET finalized = TRUE, final_decision = 'approved', finalized_at = NOW()
      WHERE id = v_record.id;
      
      UPDATE requests
      SET status = 'approved', approved_at = NOW()
      WHERE id = v_record.request_id;
      
      v_approved_count := v_approved_count + 1;
    ELSE
      -- Rejected by weighted voting
      UPDATE request_voting_state
      SET finalized = TRUE, final_decision = 'rejected', finalized_at = NOW()
      WHERE id = v_record.id;
      
      UPDATE requests
      SET status = 'rejected', rejected_at = NOW()
      WHERE id = v_record.request_id;
      
      v_rejected_count := v_rejected_count + 1;
    END IF;

    v_finalized_count := v_finalized_count + 1;
  END LOOP;

  RETURN QUERY SELECT v_finalized_count, v_approved_count, v_rejected_count;
END;
$$ LANGUAGE plpgsql;

-- 9. FUNCTION: Update voting state after a vote is cast
CREATE OR REPLACE FUNCTION update_voting_state_on_vote()
RETURNS TRIGGER AS $$
DECLARE
  v_voter_weight NUMERIC(20,10);
  v_calculation RECORD;
BEGIN
  -- Get voter's weight for this fund
  SELECT donor_weight INTO v_voter_weight
  FROM assigned_voters_with_weight
  WHERE request_id = NEW.request_id AND donor_id = NEW.donor_id;

  -- Update voter's weight in the vote record
  NEW.voter_weight := COALESCE(v_voter_weight, 1);

  -- Update assigned_voters_with_weight to mark as voted
  UPDATE assigned_voters_with_weight
  SET has_voted = TRUE, voted_at = NOW()
  WHERE request_id = NEW.request_id AND donor_id = NEW.donor_id;

  -- Recalculate voting state
  SELECT * INTO v_calculation FROM calculate_weighted_approval(NEW.request_id);
  
  UPDATE request_voting_state
  SET
    approve_weight = v_calculation.approve_weight,
    reject_weight = v_calculation.reject_weight,
    total_weight = v_calculation.total_weight,
    votes_received_count = v_calculation.votes_received,
    updated_at = NOW()
  WHERE request_id = NEW.request_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 10. Trigger on vote insertion to update voting state
CREATE TRIGGER trigger_update_voting_state_on_vote
AFTER INSERT ON request_votes
FOR EACH ROW
EXECUTE PROCEDURE update_voting_state_on_vote();

-- 11. FUNCTION: Initialize voting session when request transitions to voting status
CREATE OR REPLACE FUNCTION initialize_voting_session(p_request_id UUID, p_voting_duration_hours INTEGER DEFAULT 72)
RETURNS UUID AS $$
DECLARE
  v_fund_id UUID;
  v_voters_count INTEGER;
  v_total_weight NUMERIC(20,10);
  v_voting_state_id UUID;
BEGIN
  -- Get fund_id from request
  SELECT fund_id INTO v_fund_id FROM requests WHERE id = p_request_id;

  -- Count assigned voters and calculate total weight
  SELECT COUNT(*), SUM(donor_weight)
  INTO v_voters_count, v_total_weight
  FROM assigned_voters_with_weight
  WHERE request_id = p_request_id;

  -- Create voting state record
  INSERT INTO request_voting_state (
    request_id,
    fund_id,
    total_weight,
    expires_at
  ) VALUES (
    p_request_id,
    v_fund_id,
    v_total_weight,
    NOW() + (p_voting_duration_hours || ' hours')::INTERVAL
  )
  RETURNING id INTO v_voting_state_id;

  -- Update request status to 'voting' and set expires_at
  UPDATE requests
  SET
    status = 'voting',
    expires_at = NOW() + (p_voting_duration_hours || ' hours')::INTERVAL,
    selected_voters_count = v_voters_count
  WHERE id = p_request_id;

  RETURN v_voting_state_id;
END;
$$ LANGUAGE plpgsql;

-- 12. Add email_sent_at column to requests (for tracking notification)
ALTER TABLE requests
ADD COLUMN IF NOT EXISTS notification_sent_at TIMESTAMP WITH TIME ZONE;

-- 13. Create index for request status queries
CREATE INDEX IF NOT EXISTS idx_requests_status_expires ON requests(status, expires_at)
WHERE status IN ('voting', 'pending');

-- 14. Timestamp update trigger for request_voting_state
CREATE TRIGGER set_timestamp_voting_state
BEFORE UPDATE ON request_voting_state
FOR EACH ROW
EXECUTE PROCEDURE trigger_set_timestamp();

-- 15. Grant permissions for backend
GRANT SELECT, INSERT, UPDATE ON request_voting_state TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON assigned_voters_with_weight TO anon, authenticated;
GRANT SELECT, INSERT ON voter_notifications TO anon, authenticated;
GRANT EXECUTE ON FUNCTION calculate_weighted_approval TO anon, authenticated;
GRANT EXECUTE ON FUNCTION finalize_expired_voting TO anon, authenticated;
GRANT EXECUTE ON FUNCTION initialize_voting_session TO anon, authenticated;

-- End of migration
