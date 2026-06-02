-- 平台配置、变更日志、接单方资源（演示库增量，API 启动时也会 CREATE IF NOT EXISTS）

CREATE TABLE IF NOT EXISTS platform_config_items (
    id              VARCHAR(32) PRIMARY KEY,
    category        VARCHAR(30) NOT NULL,
    name            VARCHAR(200) NOT NULL,
    payload         JSONB NOT NULL DEFAULT '{}',
    status          VARCHAR(20) NOT NULL DEFAULT 'active',
    ref_count       INT NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS config_change_logs (
    id              VARCHAR(32) PRIMARY KEY,
    config_id       VARCHAR(32) REFERENCES platform_config_items(id),
    action          VARCHAR(20) NOT NULL,
    operator_id     VARCHAR(32) REFERENCES users(id),
    detail          TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS provider_resources (
    id              VARCHAR(32) PRIMARY KEY,
    provider_id     VARCHAR(32) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    resource_type   VARCHAR(20) NOT NULL DEFAULT 'media',
    media_platform  VARCHAR(50),
    name            VARCHAR(200) NOT NULL,
    logo_url        TEXT,
    url             TEXT,
    price_range     VARCHAR(100),
    note            TEXT,
    status          VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO app_config (key, value) VALUES ('demo_password', '123456')
ON CONFLICT (key) DO NOTHING;
