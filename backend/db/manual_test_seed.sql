-- ClarityChain manual test seed data
-- Safe to run multiple times: all inserts use fixed UUIDs and ON CONFLICT DO NOTHING.
-- Execute this file in the Supabase SQL editor to populate sample data for frontend testing.

BEGIN;

INSERT INTO profiles (id, email, full_name, password_hash, role, metadata)
VALUES
  (
    '11111111-1111-1111-1111-111111111111',
    'admin@example.com',
    'Admin User',
    'password123',
    'admin',
    '{"seed": true, "label": "admin"}'::jsonb
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'requester@example.com',
    'Requester One',
    'password123',
    'requester',
    '{"seed": true, "label": "requester"}'::jsonb
  ),
  (
    '33333333-3333-3333-3333-333333333333',
    'donor1@example.com',
    'Donor One',
    'password123',
    'donor',
    '{"seed": true, "label": "donor-1"}'::jsonb
  ),
  (
    '44444444-4444-4444-4444-444444444444',
    'donor2@example.com',
    'Donor Two',
    'password123',
    'donor',
    '{"seed": true, "label": "donor-2"}'::jsonb
  ),
  (
    '55555555-5555-5555-5555-555555555555',
    'donor3@example.com',
    'Donor Three',
    'password123',
    'donor',
    '{"seed": true, "label": "donor-3"}'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO funds (
  id, owner_id, name, description, category, goal_amount, current_balance, contract_address, metadata, is_active
)
VALUES
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '22222222-2222-2222-2222-222222222222',
    'Community School Support',
    'Raise funds for school supplies, desks, and learning materials for underserved students.',
    'Education',
    10000,
    4200,
    NULL,
    '{"seed": true, "priority": "high"}'::jsonb,
    TRUE
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '22222222-2222-2222-2222-222222222222',
    'Medical Relief Fund',
    'Support urgent medical costs, treatments, and recovery assistance for families in need.',
    'Health',
    20000,
    11850,
    NULL,
    '{"seed": true, "priority": "critical"}'::jsonb,
    TRUE
  ),
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    '22222222-2222-2222-2222-222222222222',
    'Clean Water Initiative',
    'Build and maintain water access points for rural communities.',
    'Infrastructure',
    15000,
    3300,
    NULL,
    '{"seed": true, "priority": "medium"}'::jsonb,
    TRUE
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO donations (id, fund_id, donor_id, amount, tx_hash, metadata)
VALUES
  (
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '33333333-3333-3333-3333-333333333333',
    500,
    '0xseeddonation0001',
    '{"seed": true, "note": "initial donation"}'::jsonb
  ),
  (
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '44444444-4444-4444-4444-444444444444',
    750,
    '0xseeddonation0002',
    '{"seed": true, "note": "medical support"}'::jsonb
  ),
  (
    'ffffffff-ffff-ffff-ffff-ffffffffffff',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    '55555555-5555-5555-5555-555555555555',
    300,
    '0xseeddonation0003',
    '{"seed": true, "note": "water project"}'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO requests (
  id,
  fund_id,
  requester_id,
  title,
  description,
  requested_amount,
  attachments,
  status,
  approved_at,
  rejected_at,
  disbursed_at,
  recipient_wallet,
  transaction_hash
)
VALUES
  (
    '12121212-1212-1212-1212-121212121212',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '22222222-2222-2222-2222-222222222222',
    'Buy classroom books and notebooks',
    'Requesting support to purchase essential classroom learning supplies for the next semester.',
    1200,
    '[]'::jsonb,
    'pending',
    NULL,
    NULL,
    NULL,
    '0x1111111111111111111111111111111111111111',
    NULL
  ),
  (
    '34343434-3434-3434-3434-343434343434',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '22222222-2222-2222-2222-222222222222',
    'Hospital transport assistance',
    'Funding for transport and temporary lodging during treatment appointments.',
    1800,
    '[]'::jsonb,
    'pending',
    NULL,
    NULL,
    NULL,
    '0x2222222222222222222222222222222222222222',
    NULL
  ),
  (
    '56565656-5656-5656-5656-565656565656',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    '22222222-2222-2222-2222-222222222222',
    'Expand clean water access point',
    'Materials and labor to extend the current water access point to a neighboring cluster.',
    2500,
    '[]'::jsonb,
    'approved',
    now() - interval '2 days',
    NULL,
    NULL,
    '0x3333333333333333333333333333333333333333',
    '0xseedtxapproved0001'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO fund_assigned_donors (id, fund_id, donor_id, assigned_at)
VALUES
  (
    '77777777-7777-7777-7777-777777777771',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '33333333-3333-3333-3333-333333333333',
    now() - interval '3 days'
  ),
  (
    '77777777-7777-7777-7777-777777777772',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '44444444-4444-4444-4444-444444444444',
    now() - interval '3 days'
  ),
  (
    '77777777-7777-7777-7777-777777777773',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '33333333-3333-3333-3333-333333333333',
    now() - interval '2 days'
  ),
  (
    '77777777-7777-7777-7777-777777777774',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '55555555-5555-5555-5555-555555555555',
    now() - interval '2 days'
  )
ON CONFLICT (fund_id, donor_id) DO NOTHING;

INSERT INTO request_votes (id, request_id, donor_id, vote, reason)
VALUES
  (
    '88888888-8888-8888-8888-888888888881',
    '56565656-5656-5656-5656-565656565656',
    '33333333-3333-3333-3333-333333333333',
    TRUE,
    'Looks valid and high impact.'
  )
ON CONFLICT (request_id, donor_id) DO NOTHING;

INSERT INTO transactions (
  id, fund_id, request_id, tx_type, amount, tx_hash, metadata
)
VALUES
  (
    '99999999-9999-9999-9999-999999999991',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    NULL,
    'donation',
    500,
    '0xseedtxdonation0001',
    '{"seed": true, "note": "matched donation record"}'::jsonb
  ),
  (
    '99999999-9999-9999-9999-999999999992',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    '56565656-5656-5656-5656-565656565656',
    'disbursement',
    2500,
    '0xseedtxdisburse0001',
    '{"seed": true, "note": "approved request payout"}'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

COMMIT;