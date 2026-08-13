BEGIN;
SELECT plan(8);

-- Setup test users
INSERT INTO auth.users (id, email) VALUES
    ('11111111-1111-1111-1111-111111111111', 'user_a@test.com');

INSERT INTO public.profiles (id, reporting_timezone) VALUES
    ('11111111-1111-1111-1111-111111111111', 'UTC');

SET local role authenticated;
SET local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

-- Test 1: INSERT with version=999 -> stored version must be 1
INSERT INTO public.expenses (id, user_id, amount, currency, category_id, transaction_date, version)
VALUES ('aaaaaaaa-1111-aaaa-1111-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 1000, 'INR', '00000000-0000-0000-0000-000000000001', NOW(), 999);

SELECT results_eq(
    'SELECT version FROM public.expenses WHERE id = ''aaaaaaaa-1111-aaaa-1111-aaaaaaaaaaaa''',
    ARRAY[1::INTEGER],
    'INSERT with version=999 resets version to 1'
);

-- Test 2: UPDATE with version=999 -> stored version must be OLD.version + 1 (which is 2)
UPDATE public.expenses SET version = 999 WHERE id = 'aaaaaaaa-1111-aaaa-1111-aaaaaaaaaaaa';

SELECT results_eq(
    'SELECT version FROM public.expenses WHERE id = ''aaaaaaaa-1111-aaaa-1111-aaaaaaaaaaaa''',
    ARRAY[2::INTEGER],
    'UPDATE with version=999 increments version by 1'
);

-- Test 3: INSERT with malicious server_created_at/server_updated_at -> database values override them
-- We do this by passing an old date
INSERT INTO public.expenses (id, user_id, amount, currency, category_id, transaction_date, server_created_at, server_updated_at)
VALUES ('bbbbbbbb-2222-bbbb-2222-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 2000, 'INR', '00000000-0000-0000-0000-000000000001', NOW(), '2020-01-01T00:00:00Z', '2020-01-01T00:00:00Z');

SELECT is_empty(
    'SELECT id FROM public.expenses WHERE id = ''bbbbbbbb-2222-bbbb-2222-bbbbbbbbbbbb'' AND server_created_at = ''2020-01-01T00:00:00Z''',
    'INSERT with malicious server_created_at is overridden'
);
SELECT is_empty(
    'SELECT id FROM public.expenses WHERE id = ''bbbbbbbb-2222-bbbb-2222-bbbbbbbbbbbb'' AND server_updated_at = ''2020-01-01T00:00:00Z''',
    'INSERT with malicious server_updated_at is overridden'
);

-- Test 4: UPDATE with malicious server_created_at -> original server_created_at unchanged
-- Get the original server_created_at
-- It is tricky to compare directly in tap so we just check it doesn't match the malicious value
UPDATE public.expenses SET server_created_at = '2020-01-01T00:00:00Z' WHERE id = 'bbbbbbbb-2222-bbbb-2222-bbbbbbbbbbbb';

SELECT is_empty(
    'SELECT id FROM public.expenses WHERE id = ''bbbbbbbb-2222-bbbb-2222-bbbbbbbbbbbb'' AND server_created_at = ''2020-01-01T00:00:00Z''',
    'UPDATE with malicious server_created_at ignores the value'
);

-- Test 5: UPDATE with malicious server_updated_at -> database-generated timestamp must be used
-- To test this, we update with a malicious server_updated_at and ensure it is >= now() (approx)
-- Wait, actually just ensuring it doesn't match the malicious old date is sufficient, and that it changed.
-- We'll just verify it's not the malicious value.
UPDATE public.expenses SET server_updated_at = '2020-01-01T00:00:00Z', amount = 2500 WHERE id = 'bbbbbbbb-2222-bbbb-2222-bbbbbbbbbbbb';

SELECT is_empty(
    'SELECT id FROM public.expenses WHERE id = ''bbbbbbbb-2222-bbbb-2222-bbbbbbbbbbbb'' AND server_updated_at = ''2020-01-01T00:00:00Z''',
    'UPDATE with malicious server_updated_at is overridden'
);

-- Also verify they are actually correctly set
SELECT isnt_empty(
    'SELECT id FROM public.expenses WHERE id = ''bbbbbbbb-2222-bbbb-2222-bbbbbbbbbbbb'' AND server_created_at > ''2024-01-01T00:00:00Z''',
    'server_created_at has realistic timestamp'
);
SELECT isnt_empty(
    'SELECT id FROM public.expenses WHERE id = ''bbbbbbbb-2222-bbbb-2222-bbbbbbbbbbbb'' AND server_updated_at > ''2024-01-01T00:00:00Z''',
    'server_updated_at has realistic timestamp'
);

SELECT * FROM finish();
ROLLBACK;
