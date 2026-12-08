CREATE TABLE categories (
    id BIGINT GENERATED ALWAYS AS IDENTITY (MAXVALUE 9007199254740991) PRIMARY KEY,
    name VARCHAR(255) NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 255),
    slug VARCHAR(255) NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND slug <> 'all'),
    parent_id BIGINT REFERENCES categories(id) ON DELETE RESTRICT,
    sort_order INTEGER NOT NULL DEFAULT 1 CHECK (sort_order >= 1),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (parent_id IS NULL OR parent_id <> id)
);
CREATE INDEX categories_parent_idx ON categories(parent_id);

CREATE TABLE demos (
    id BIGINT GENERATED ALWAYS AS IDENTITY (MAXVALUE 9007199254740991) PRIMARY KEY,
    category_id BIGINT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    name VARCHAR(255) NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 255),
    slug VARCHAR(255) NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 10000),
    thumbnail_url TEXT CHECK (thumbnail_url IS NULL OR char_length(thumbnail_url) BETWEEN 1 AND 2048),
    type VARCHAR(10) NOT NULL CHECK (type IN ('web', 'video')),
    source_url TEXT CHECK (source_url IS NULL OR char_length(source_url) BETWEEN 1 AND 2048),
    sort_order INTEGER NOT NULL DEFAULT 1 CHECK (sort_order >= 1),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK ((type = 'web' AND source_url IS NULL) OR (type = 'video' AND source_url IS NOT NULL))
);
CREATE INDEX demos_category_idx ON demos(category_id);
CREATE INDEX demos_display_idx ON demos(sort_order, id) WHERE is_active;

CREATE TABLE demo_configs (
    id BIGINT GENERATED ALWAYS AS IDENTITY (MAXVALUE 9007199254740991) PRIMARY KEY,
    demo_id BIGINT NOT NULL UNIQUE REFERENCES demos(id) ON DELETE CASCADE,
    target_url TEXT NOT NULL CHECK (char_length(target_url) BETWEEN 1 AND 2048),
    health_check_path VARCHAR(255) NOT NULL DEFAULT '/health' CHECK (health_check_path LIKE '/%' AND health_check_path NOT LIKE '//%'),
    proxy_timeout INTEGER NOT NULL DEFAULT 30 CHECK (proxy_timeout BETWEEN 5 AND 300),
    last_checked_at TIMESTAMPTZ,
    connection_status VARCHAR(20) NOT NULL DEFAULT 'unknown' CHECK (connection_status IN ('online', 'offline', 'unknown'))
);

CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY (MAXVALUE 9007199254740991) PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE CHECK (char_length(username) BETWEEN 3 AND 100 AND username ~ '^[a-z0-9._-]+$'),
    password_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
