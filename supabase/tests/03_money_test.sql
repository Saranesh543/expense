BEGIN;
SELECT plan(4);

-- Setup test user
INSERT INTO auth.users (id, email) VALUES
    ('11111111-1111-1111-1111-111111111111', 'user_a@test.com');

INSERT INTO public.profiles (id, reporting_timezone) VALUES
    ('11111111-1111-1111-1111-111111111111', 'UTC');

SET local role authenticated;
SET local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

-- Test 1: positive INR accepted
SELECT lives_ok(
    'INSERT INTO public.expenses (id, user_id, amount, currency, category_id, transaction_date) VALUES (''aaaaaaaa-1111-aaaa-1111-aaaaaaaaaaaa'', ''11111111-1111-1111-1111-111111111111'', 100, ''INR'', ''00000000-0000-0000-0000-000000000001'', NOW())',
    'positive INR accepted'
);

-- Test 2: zero rejected
PREPARE insert_zero AS INSERT INTO public.expenses (id, user_id, amount, currency, category_id, transaction_date) VALUES ('bbbbbbbb-1111-bbbb-1111-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 0, 'INR', '00000000-0000-0000-0000-000000000001', NOW());
SELECT throws_ok('insert_zero', 'new row for relation "expenses" violates check constraint "check_expense_amount_positive"', 'zero amount rejected');

-- Test 3: negative rejected
PREPARE insert_negative AS INSERT INTO public.expenses (id, user_id, amount, currency, category_id, transaction_date) VALUES ('cccccccc-1111-cccc-1111-cccccccccccc', '11111111-1111-1111-1111-111111111111', -100, 'INR', '00000000-0000-0000-0000-000000000001', NOW());
SELECT throws_ok('insert_negative', 'new row for relation "expenses" violates check constraint "check_expense_amount_positive"', 'negative amount rejected');

-- Test 4: non-INR rejected
PREPARE insert_usd AS INSERT INTO public.expenses (id, user_id, amount, currency, category_id, transaction_date) VALUES ('dddddddd-1111-dddd-1111-dddddddddddd', '11111111-1111-1111-1111-111111111111', 100, 'USD', '00000000-0000-0000-0000-000000000001', NOW());
SELECT throws_ok('insert_usd', 'new row for relation "expenses" violates check constraint "check_expense_currency_inr"', 'non-INR rejected');

SELECT * FROM finish();
ROLLBACK;
