-- Supabase / PostgreSQL schema for ClarityChain
-- Tables: profiles, funds, donations, requests, request_votes, transactions
-- Uses UUID primary keys, foreign keys, timestamps, indexes, and sample RLS policies

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Profiles
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  password_hash TEXT,
  role TEXT NOT NULL DEFAULT 'user', -- user | donor | requester | admin
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

-- Funds
CREATE TABLE IF NOT EXISTS funds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  goal_amount NUMERIC(20,2) DEFAULT 0,
  current_balance NUMERIC(20,2) DEFAULT 0,
  contract_address TEXT, -- blockchain contract address
  metadata JSONB,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_funds_owner ON funds(owner_id);
CREATE INDEX IF NOT EXISTS idx_funds_category ON funds(category);

-- Donations
CREATE TABLE IF NOT EXISTS donations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fund_id UUID REFERENCES funds(id) ON DELETE CASCADE,
  donor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  amount NUMERIC(20,2) NOT NULL CHECK (amount > 0),
  tx_hash TEXT, -- blockchain transaction hash
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_donations_fund ON donations(fund_id);
CREATE INDEX IF NOT EXISTS idx_donations_donor ON donations(donor_id);

-- Requests (support requests from users)
CREATE TABLE IF NOT EXISTS requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fund_id UUID REFERENCES funds(id) ON DELETE SET NULL,
  requester_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  requested_amount NUMERIC(20,2) NOT NULL CHECK (requested_amount > 0),
  attachments JSONB, -- Supabase Storage references
  status TEXT NOT NULL DEFAULT 'pending', -- pending | approved | rejected | disbursed
  approved_at TIMESTAMP WITH TIME ZONE,
  rejected_at TIMESTAMP WITH TIME ZONE,
  disbursed_at TIMESTAMP WITH TIME ZONE,
  recipient_wallet TEXT,
  transaction_hash TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_requests_fund ON requests(fund_id);
CREATE INDEX IF NOT EXISTS idx_requests_requester ON requests(requester_id);
CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status);

-- Request Votes
CREATE TABLE IF NOT EXISTS request_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID REFERENCES requests(id) ON DELETE CASCADE,
  donor_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  vote BOOLEAN NOT NULL, -- TRUE = approve, FALSE = reject
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE (request_id, donor_id)
);

CREATE INDEX IF NOT EXISTS idx_votes_request ON request_votes(request_id);
CREATE INDEX IF NOT EXISTS idx_votes_donor ON request_votes(donor_id);

-- Transactions (record on-chain or off-chain disbursements)
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fund_id UUID REFERENCES funds(id) ON DELETE SET NULL,
  request_id UUID REFERENCES requests(id) ON DELETE SET NULL,
  tx_type TEXT NOT NULL, -- donation | disbursement
  amount NUMERIC(20,2) NOT NULL CHECK (amount >= 0),
  tx_hash TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_transactions_fund ON transactions(fund_id);
CREATE INDEX IF NOT EXISTS idx_transactions_request ON transactions(request_id);

-- Triggers to update updated_at
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_timestamp
BEFORE UPDATE ON profiles
FOR EACH ROW
EXECUTE PROCEDURE trigger_set_timestamp();

CREATE TRIGGER set_timestamp_funds
BEFORE UPDATE ON funds
FOR EACH ROW
EXECUTE PROCEDURE trigger_set_timestamp();

CREATE TRIGGER set_timestamp_requests
BEFORE UPDATE ON requests
FOR EACH ROW
EXECUTE PROCEDURE trigger_set_timestamp();

-- Row Level Security (RLS) setup examples
-- Enable RLS on sensitive tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE request_votes ENABLE ROW LEVEL SECURITY;

-- Policies
-- Profiles: users can read their own profile; admins can read all
CREATE POLICY "profiles_select_own"
  ON profiles FOR SELECT USING (auth.uid() = id OR (current_setting('app.role', true) = 'admin'));

CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE USING (auth.uid() = id);

-- Requests: users can insert their own requests
CREATE POLICY "requests_insert"
  ON requests FOR INSERT WITH CHECK (auth.uid() = requester_id);

-- Users can view their own requests
CREATE POLICY "requests_select_own"
  ON requests FOR SELECT USING (auth.uid() = requester_id OR (current_setting('app.role', true) = 'admin'));

-- Donations: public read access (donations are transparent)
ALTER TABLE donations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "donations_public_select"
  ON donations FOR SELECT USING (true);

-- Votes: only assigned donors can vote (this requires tracking assigned donors separately)
-- For demonstration, assume there's a helper table fund_assigned_donors(fund_id, donor_id)
CREATE TABLE IF NOT EXISTS fund_assigned_donors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fund_id UUID REFERENCES funds(id) ON DELETE CASCADE,
  donor_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE (fund_id, donor_id)
);

ALTER TABLE fund_assigned_donors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "assigned_donors_select"
  ON fund_assigned_donors FOR SELECT USING (auth.uid() = donor_id OR (current_setting('app.role', true) = 'admin'));

CREATE POLICY "request_votes_insert_only_assigned"
  ON request_votes FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM fund_assigned_donors fad JOIN requests r ON r.fund_id = fad.fund_id WHERE fad.donor_id = auth.uid() AND r.id = request_votes.request_id));

CREATE POLICY "request_votes_select"
  ON request_votes FOR SELECT USING (EXISTS (SELECT 1 FROM fund_assigned_donors fad JOIN requests r ON r.fund_id = fad.fund_id WHERE fad.donor_id = auth.uid() AND r.id = request_votes.request_id) OR (current_setting('app.role', true) = 'admin'));

-- Prevent double voting is enforced by UNIQUE(request_id, donor_id) constraint

-- Useful views
CREATE OR REPLACE VIEW fund_summary AS
SELECT f.id as fund_id, f.name, f.goal_amount, f.current_balance, COALESCE(SUM(d.amount),0) as total_donated
FROM funds f
LEFT JOIN donations d ON d.fund_id = f.id
GROUP BY f.id;

-- Sample initial data (optional seeds)
-- INSERT INTO profiles (id, email, full_name, role) VALUES (gen_random_uuid(), 'admin@example.com', 'Admin', 'admin');

-- End of schema
