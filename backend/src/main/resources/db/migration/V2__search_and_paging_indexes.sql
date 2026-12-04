-- Indexes for paged lists (ORDER BY ... LIMIT) and range filters.
CREATE INDEX IF NOT EXISTS items_received_idx ON items (received_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS items_status_received_idx ON items (status, received_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS items_boutique_received_idx ON items (boutique_id, received_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS sales_voided_at_idx ON sales (voided_at) WHERE voided = TRUE;
CREATE INDEX IF NOT EXISTS payments_paid_at_idx ON payments (paid_at);
CREATE INDEX IF NOT EXISTS payments_boutique_paid_idx ON payments (boutique_id, paid_at DESC);
CREATE INDEX IF NOT EXISTS expenses_spent_at_idx ON expenses (spent_at);

CREATE INDEX IF NOT EXISTS users_role_name_idx ON users (role, name);
CREATE INDEX IF NOT EXISTS boutiques_name_idx ON boutiques (lower(name));

-- Trigram indexes make `lower(col) LIKE '%text%'` searches index-backed instead of full scans.
-- pg_trgm ships with Postgres, but creating an extension may need extra privileges on managed
-- hosting; if it is unavailable, search still works, just without these indexes.
DO $$
BEGIN
    CREATE EXTENSION IF NOT EXISTS pg_trgm;
EXCEPTION
    WHEN insufficient_privilege OR undefined_file THEN
        RAISE NOTICE 'pg_trgm unavailable; text search will not use trigram indexes';
END
$$;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') THEN
        CREATE INDEX IF NOT EXISTS items_name_trgm_idx ON items USING gin (lower(name) gin_trgm_ops);
        CREATE INDEX IF NOT EXISTS boutiques_name_trgm_idx ON boutiques USING gin (lower(name) gin_trgm_ops);
        CREATE INDEX IF NOT EXISTS users_name_trgm_idx ON users USING gin (lower(name) gin_trgm_ops);
        CREATE INDEX IF NOT EXISTS users_username_trgm_idx ON users USING gin (lower(username) gin_trgm_ops);
    END IF;
END
$$;
