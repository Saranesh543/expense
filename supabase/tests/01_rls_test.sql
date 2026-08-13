BEGIN;
SELECT plan(13);

-- Setup test users
INSERT INTO auth.users (id, email) VALUES
    ('11111111-1111-1111-1111-111111111111', 'user_a@test.com'),
    ('22222222-2222-2222-2222-222222222222', 'user_b@test.com');

-- Setup test profiles
INSERT INTO public.profiles (id, reporting_timezone) VALUES
    ('11111111-1111-1111-1111-111111111111', 'UTC'),
    ('22222222-2222-2222-2222-222222222222', 'UTC');

-- Add custom category for User A
INSERT INTO public.categories (id, user_id, name, is_system) VALUES
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'A Custom', FALSE);

-- Add expense for User A and User B
INSERT INTO public.expenses (id, user_id, amount, currency, category_id, transaction_date) VALUES
    ('aaaaaaaa-1111-aaaa-1111-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 1000, 'INR', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', NOW()),
    ('bbbbbbbb-2222-bbbb-2222-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 2000, 'INR', '00000000-0000-0000-0000-000000000001', NOW());

-- Act as User A
SET local role authenticated;
SET local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

-- Test 1: User A can read User A's expense
SELECT results_eq(
    'SELECT amount FROM public.expenses WHERE id = ''aaaaaaaa-1111-aaaa-1111-aaaaaaaaaaaa''',
    ARRAY[1000::BIGINT],
    'User A can read their own expense'
);

-- Test 2: User A cannot read User B's expense
SELECT is_empty(
    'SELECT amount FROM public.expenses WHERE id = ''bbbbbbbb-2222-bbbb-2222-bbbbbbbbbbbb''',
    'User A cannot read User B''s expense'
);

-- Test 3: User A cannot update User B's expense
UPDATE public.expenses SET amount = 3000 WHERE id = 'bbbbbbbb-2222-bbbb-2222-bbbbbbbbbbbb';
SELECT is_empty(
    'SELECT amount FROM public.expenses WHERE amount = 3000',
    'User A cannot update User B''s expense'
);

-- Test 4: User A cannot delete User B's expense
DELETE FROM public.expenses WHERE id = 'bbbbbbbb-2222-bbbb-2222-bbbbbbbbbbbb';
-- Reset to postgres to check if it still exists
RESET role;
SELECT results_eq(
    'SELECT amount FROM public.expenses WHERE id = ''bbbbbbbb-2222-bbbb-2222-bbbbbbbbbbbb''',
    ARRAY[2000::BIGINT],
    'User A cannot delete User B''s expense'
);

-- Act as User A again
SET local role authenticated;
SET local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

-- Test 5: User A cannot create an expense owned by User B
PREPARE insert_b_expense AS INSERT INTO public.expenses (id, user_id, amount, currency, category_id, transaction_date) VALUES ('cccccccc-3333-cccc-3333-cccccccccccc', '22222222-2222-2222-2222-222222222222', 1500, 'INR', '00000000-0000-0000-0000-000000000001', NOW());
SELECT throws_ok('insert_b_expense', 'new row violates row-level security policy for table "expenses"', 'User A cannot insert expense owned by User B');

-- Test 6: User cannot modify system categories
UPDATE public.categories SET name = 'Hacked' WHERE id = '00000000-0000-0000-0000-000000000001';
RESET role;
SELECT results_eq('SELECT name FROM public.categories WHERE id = ''00000000-0000-0000-0000-000000000001''', ARRAY['Food'::TEXT], 'System category is protected from updates');
SET local role authenticated;
SET local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

-- Test 7: User can create their own custom category
INSERT INTO public.categories (id, user_id, name, is_system) VALUES ('dddddddd-4444-dddd-4444-dddddddddddd', '11111111-1111-1111-1111-111111111111', 'My Hobby', FALSE);
SELECT results_eq('SELECT name FROM public.categories WHERE id = ''dddddddd-4444-dddd-4444-dddddddddddd''', ARRAY['My Hobby'::TEXT], 'User A can create custom category');

-- Test 8: User can modify their own custom category
UPDATE public.categories SET name = 'My Better Hobby' WHERE id = 'dddddddd-4444-dddd-4444-dddddddddddd';
SELECT results_eq('SELECT name FROM public.categories WHERE id = ''dddddddd-4444-dddd-4444-dddddddddddd''', ARRAY['My Better Hobby'::TEXT], 'User A can modify own custom category');

-- Test 9: User can read system categories
SELECT results_eq('SELECT COUNT(*)::INT FROM public.categories WHERE is_system = TRUE', ARRAY[8::INT], 'User A can read all 8 system categories');

-- Test 10: User A can delete their own expense
DELETE FROM public.expenses WHERE id = 'aaaaaaaa-1111-aaaa-1111-aaaaaaaaaaaa';
SELECT is_empty(
    'SELECT amount FROM public.expenses WHERE id = ''aaaaaaaa-1111-aaaa-1111-aaaaaaaaaaaa''',
    'User A can delete their own expense'
);

-- Test 11: User A cannot change ownership of their expense
INSERT INTO public.expenses (id, user_id, amount, currency, category_id, transaction_date) VALUES ('ffffffff-1111-ffff-1111-ffffffffffff', '11111111-1111-1111-1111-111111111111', 1000, 'INR', '00000000-0000-0000-0000-000000000001', NOW());
PREPARE update_owner AS UPDATE public.expenses SET user_id = '22222222-2222-2222-2222-222222222222' WHERE id = 'ffffffff-1111-ffff-1111-ffffffffffff';
SELECT throws_ok('update_owner', 'new row violates row-level security policy for table "expenses"', 'User A cannot change ownership of their expense');

-- Test 12: Normal users cannot delete system categories
DELETE FROM public.categories WHERE id = '00000000-0000-0000-0000-000000000001';
SELECT isnt_empty(
    'SELECT name FROM public.categories WHERE id = ''00000000-0000-0000-0000-000000000001''',
    'Normal user cannot delete system category'
);

-- Test 13: Normal users cannot create fake system categories
PREPARE insert_sys_cat AS INSERT INTO public.categories (id, user_id, name, is_system) VALUES ('99999999-9999-9999-9999-999999999999', '11111111-1111-1111-1111-111111111111', 'Fake Sys', TRUE);
SELECT throws_ok('insert_sys_cat', 'new row violates row-level security policy for table "categories"', 'Normal user cannot create system category');

SELECT * FROM finish();
ROLLBACK;
