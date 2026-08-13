-- Migration: 20260812000000_initial_schema.sql

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: profiles
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    reporting_timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table: categories
CREATE TABLE public.categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    icon TEXT,
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
-- Constraint: System categories must have user_id IS NULL.
ALTER TABLE public.categories ADD CONSTRAINT check_system_category_user_id 
    CHECK ((is_system = TRUE AND user_id IS NULL) OR (is_system = FALSE AND user_id IS NOT NULL));

-- Table: expenses
CREATE TABLE public.expenses (
    id UUID PRIMARY KEY, -- Client generated UUIDv4
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    amount BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    category_id UUID NOT NULL REFERENCES public.categories(id),
    merchant TEXT,
    payment_method TEXT,
    note TEXT,
    transaction_date TIMESTAMPTZ NOT NULL,
    client_created_at TIMESTAMPTZ,
    client_updated_at TIMESTAMPTZ,
    server_created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    version INTEGER NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ
);

-- Constraints on expenses
ALTER TABLE public.expenses ADD CONSTRAINT check_expense_amount_positive CHECK (amount > 0);
ALTER TABLE public.expenses ADD CONSTRAINT check_expense_currency_inr CHECK (currency = 'INR');
ALTER TABLE public.expenses ADD CONSTRAINT check_expense_version_positive CHECK (version > 0);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- RLS Policies: profiles
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can delete own profile" ON public.profiles FOR DELETE USING (auth.uid() = id);

-- RLS Policies: categories
CREATE POLICY "Users can view system and own categories" ON public.categories FOR SELECT USING (
    is_system = TRUE OR auth.uid() = user_id
);
CREATE POLICY "Users can insert own custom categories" ON public.categories FOR INSERT WITH CHECK (
    auth.uid() = user_id AND is_system = FALSE
);
CREATE POLICY "Users can update own custom categories" ON public.categories FOR UPDATE USING (
    auth.uid() = user_id AND is_system = FALSE
) WITH CHECK (
    auth.uid() = user_id AND is_system = FALSE
);
CREATE POLICY "Users can delete own custom categories" ON public.categories FOR DELETE USING (
    auth.uid() = user_id AND is_system = FALSE
);

-- RLS Policies: expenses
CREATE POLICY "Users can view own expenses" ON public.expenses FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own expenses" ON public.expenses FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own expenses" ON public.expenses FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own expenses" ON public.expenses FOR DELETE USING (auth.uid() = user_id);

-- TRIGGERS for Expenses (Server-Authoritative Versioning and Timestamps)

-- Function to handle expense INSERT server fields
CREATE OR REPLACE FUNCTION handle_expense_insert()
RETURNS TRIGGER AS $$
BEGIN
    NEW.version = 1;
    NEW.server_created_at = NOW();
    NEW.server_updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER expense_insert_trigger
BEFORE INSERT ON public.expenses
FOR EACH ROW
EXECUTE FUNCTION handle_expense_insert();

-- Function to handle expense UPDATE server fields
CREATE OR REPLACE FUNCTION handle_expense_update()
RETURNS TRIGGER AS $$
BEGIN
    NEW.version = OLD.version + 1;
    NEW.server_updated_at = NOW();
    NEW.server_created_at = OLD.server_created_at; -- Prevent client rewrite
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER expense_update_trigger
BEFORE UPDATE ON public.expenses
FOR EACH ROW
EXECUTE FUNCTION handle_expense_update();

-- Grant table privileges to authenticated users
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.expenses TO authenticated;
