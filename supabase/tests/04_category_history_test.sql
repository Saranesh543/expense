BEGIN;
SELECT plan(4);

-- Setup test user
INSERT INTO auth.users (id, email) VALUES
    ('11111111-1111-1111-1111-111111111111', 'user_a@test.com');

INSERT INTO public.profiles (id, reporting_timezone) VALUES
    ('11111111-1111-1111-1111-111111111111', 'UTC');

SET local role authenticated;
SET local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

-- 1. Create a custom category
INSERT INTO public.categories (id, user_id, name, is_system) VALUES
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'My Custom Cat', FALSE);

-- 2. Create an expense referencing it
INSERT INTO public.expenses (id, user_id, amount, currency, category_id, transaction_date) VALUES
    ('eeeeeeee-1111-eeee-1111-eeeeeeeeeeee', '11111111-1111-1111-1111-111111111111', 500, 'INR', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', NOW());

-- 3. Archive the category
UPDATE public.categories SET deleted_at = NOW() WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- 4. Confirm the historical expense remains valid
SELECT results_eq(
    'SELECT amount FROM public.expenses WHERE id = ''eeeeeeee-1111-eeee-1111-eeeeeeeeeeee''',
    ARRAY[500::BIGINT],
    'historical expense remains valid after category archive'
);

SELECT results_eq(
    'SELECT category_id FROM public.expenses WHERE id = ''eeeeeeee-1111-eeee-1111-eeeeeeeeeeee''',
    ARRAY['aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::UUID],
    'historical expense still references the archived category'
);

-- 5. Confirm hard deletion is rejected while referenced (Wait, does the DB restrict this?)
-- Since there is a foreign key constraint, trying to delete the category will fail.
PREPARE delete_cat AS DELETE FROM public.categories WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
SELECT throws_ok('delete_cat', 'update or delete on table "categories" violates foreign key constraint "expenses_category_id_fkey" on table "expenses"', 'hard deletion is rejected while referenced');

-- What if we create a custom category, don't reference it, and delete it?
INSERT INTO public.categories (id, user_id, name, is_system) VALUES
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'Unused Cat', FALSE);

SELECT lives_ok(
    'DELETE FROM public.categories WHERE id = ''bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb''',
    'hard deletion allowed if not referenced'
);

SELECT * FROM finish();
ROLLBACK;
