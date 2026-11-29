CREATE TABLE boutiques (
    id UUID PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    phone VARCHAR(40),
    settlement_type VARCHAR(20) NOT NULL,
    share_percent NUMERIC(5, 2),
    notes VARCHAR(500),
    active BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT boutiques_settlement_chk CHECK (
        (settlement_type = 'FIXED_COST' AND share_percent IS NULL)
        OR (
            settlement_type = 'REVENUE_SPLIT'
            AND share_percent IS NOT NULL
            AND share_percent >= 0
            AND share_percent <= 100
        )
    )
);

CREATE TABLE users (
    id UUID PRIMARY KEY,
    username VARCHAR(80) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    name VARCHAR(120) NOT NULL,
    role VARCHAR(20) NOT NULL,
    boutique_id UUID REFERENCES boutiques (id),
    active BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT users_role_boutique_chk CHECK (
        (role = 'BOUTIQUE' AND boutique_id IS NOT NULL)
        OR (role <> 'BOUTIQUE' AND boutique_id IS NULL)
    )
);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id),
    jti VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE photos (
    id UUID PRIMARY KEY,
    storage_name VARCHAR(80) NOT NULL UNIQUE,
    content_type VARCHAR(40) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE items (
    id UUID PRIMARY KEY,
    boutique_id UUID NOT NULL REFERENCES boutiques (id),
    name VARCHAR(160) NOT NULL,
    photo_id UUID REFERENCES photos (id),
    status VARCHAR(20) NOT NULL,
    cost_price NUMERIC(14, 2),
    list_price NUMERIC(14, 2) NOT NULL,
    note VARCHAR(500),
    received_at TIMESTAMPTZ NOT NULL,
    created_by UUID REFERENCES users (id)
);

CREATE INDEX items_boutique_status_idx ON items (boutique_id, status);

CREATE TABLE sales (
    id UUID PRIMARY KEY,
    item_id UUID NOT NULL REFERENCES items (id),
    sold_price NUMERIC(14, 2) NOT NULL,
    boutique_share_amount NUMERIC(14, 2) NOT NULL,
    sold_at TIMESTAMPTZ NOT NULL,
    voided BOOLEAN NOT NULL,
    voided_at TIMESTAMPTZ,
    void_disposition VARCHAR(30),
    created_by UUID REFERENCES users (id)
);

CREATE INDEX sales_sold_at_idx ON sales (sold_at);
CREATE INDEX sales_item_idx ON sales (item_id);
CREATE UNIQUE INDEX sales_one_active_idx ON sales (item_id) WHERE voided = FALSE;

CREATE TABLE payables (
    id UUID PRIMARY KEY,
    boutique_id UUID NOT NULL REFERENCES boutiques (id),
    item_id UUID REFERENCES items (id),
    sale_id UUID REFERENCES sales (id),
    source VARCHAR(20) NOT NULL,
    amount NUMERIC(14, 2) NOT NULL,
    status VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    created_by UUID REFERENCES users (id)
);

CREATE INDEX payables_boutique_status_idx ON payables (boutique_id, status, created_at);

CREATE TABLE payments (
    id UUID PRIMARY KEY,
    boutique_id UUID NOT NULL REFERENCES boutiques (id),
    amount NUMERIC(14, 2) NOT NULL,
    paid_at TIMESTAMPTZ NOT NULL,
    note VARCHAR(500),
    created_by UUID REFERENCES users (id)
);

CREATE TABLE payable_allocations (
    id UUID PRIMARY KEY,
    payable_id UUID NOT NULL REFERENCES payables (id),
    payment_id UUID NOT NULL REFERENCES payments (id),
    amount NUMERIC(14, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX payable_allocations_payable_idx ON payable_allocations (payable_id);
CREATE INDEX payable_allocations_payment_idx ON payable_allocations (payment_id);

CREATE TABLE expenses (
    id UUID PRIMARY KEY,
    amount NUMERIC(14, 2) NOT NULL,
    category VARCHAR(80) NOT NULL,
    note VARCHAR(500),
    photo_id UUID REFERENCES photos (id),
    spent_at TIMESTAMPTZ NOT NULL,
    created_by UUID REFERENCES users (id)
);

CREATE TABLE damage_reports (
    id UUID PRIMARY KEY,
    item_id UUID NOT NULL REFERENCES items (id),
    payable_id UUID NOT NULL REFERENCES payables (id),
    amount NUMERIC(14, 2) NOT NULL,
    note VARCHAR(500),
    photo_id UUID REFERENCES photos (id),
    created_at TIMESTAMPTZ NOT NULL,
    created_by UUID REFERENCES users (id)
);
