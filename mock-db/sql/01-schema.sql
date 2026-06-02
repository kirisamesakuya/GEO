-- GEO 投放助手 · Demo MOCK 数据库（三端共用一套关联数据）
-- 仅用于本地演示，非生产 schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE users (
    id              VARCHAR(32) PRIMARY KEY,
    role            VARCHAR(20) NOT NULL CHECK (role IN ('publisher', 'provider', 'platform_admin')),
    phone           VARCHAR(20) UNIQUE,
    display_name    VARCHAR(100) NOT NULL,
    disabled        BOOLEAN NOT NULL DEFAULT FALSE,
    provider_approved BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE brands (
    id                  VARCHAR(32) PRIMARY KEY,
    publisher_id        VARCHAR(32) NOT NULL REFERENCES users(id),
    name                VARCHAR(200) NOT NULL,
    industry            VARCHAR(100) NOT NULL,
    city                VARCHAR(100),
    business_description TEXT NOT NULL,
    competitors         TEXT,
    keywords            TEXT,
    status              VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE compute_accounts (
    user_id     VARCHAR(32) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    balance     INT NOT NULL DEFAULT 0 CHECK (balance >= 0),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE compute_ledger (
    id              VARCHAR(32) PRIMARY KEY,
    user_id         VARCHAR(32) NOT NULL REFERENCES users(id),
    type            VARCHAR(20) NOT NULL CHECK (type IN ('grant', 'consume', 'sync')),
    amount          INT NOT NULL,
    balance_after   INT NOT NULL,
    remark          TEXT NOT NULL,
    analysis_id     VARCHAR(32),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE projects (
    id              VARCHAR(32) PRIMARY KEY,
    brand_id        VARCHAR(32) NOT NULL REFERENCES brands(id),
    publisher_id    VARCHAR(32) NOT NULL REFERENCES users(id),
    name            VARCHAR(200) NOT NULL,
    industry        VARCHAR(100) NOT NULL,
    city            VARCHAR(100) NOT NULL,
    start_date      DATE NOT NULL,
    end_date        DATE,
    total_budget    NUMERIC(12, 2) NOT NULL,
    frozen_budget   NUMERIC(12, 2) NOT NULL DEFAULT 0,
    spent_budget    NUMERIC(12, 2) NOT NULL DEFAULT 0,
    available_budget NUMERIC(12, 2) NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'active',
    goals           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE geo_analyses (
    id                  VARCHAR(32) PRIMARY KEY,
    brand_id            VARCHAR(32) NOT NULL REFERENCES brands(id),
    publisher_id        VARCHAR(32) NOT NULL REFERENCES users(id),
    project_id          VARCHAR(32) REFERENCES projects(id),
    status              VARCHAR(20) NOT NULL,
    mention_rate        INT,
    rank_summary        TEXT,
    competitor_summary  TEXT,
    citation_sources    JSONB NOT NULL DEFAULT '[]',
    content_gaps        JSONB NOT NULL DEFAULT '[]',
    recommendations     JSONB NOT NULL DEFAULT '[]',
    platform_results    JSONB NOT NULL DEFAULT '[]',
    error_message       TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at        TIMESTAMPTZ
);

CREATE TABLE tasks (
    id                  VARCHAR(32) PRIMARY KEY,
    brand_id            VARCHAR(32) REFERENCES brands(id),
    project_id          VARCHAR(32) REFERENCES projects(id),
    publisher_id        VARCHAR(32) NOT NULL REFERENCES users(id),
    assignee_provider_id VARCHAR(32) REFERENCES users(id),
    assignee_name       VARCHAR(100),
    assignee_type       VARCHAR(50),
    type                VARCHAR(30) NOT NULL,
    title               VARCHAR(300) NOT NULL,
    description         TEXT NOT NULL,
    budget              NUMERIC(12, 2) NOT NULL,
    pricing_mode        VARCHAR(10) NOT NULL,
    due_date            DATE NOT NULL,
    scheduled_date      DATE NOT NULL,
    priority            VARCHAR(5) NOT NULL DEFAULT 'P1',
    status              VARCHAR(20) NOT NULL,
    acceptance_criteria JSONB NOT NULL DEFAULT '[]',
    geo_analysis_id     VARCHAR(32) REFERENCES geo_analyses(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE deliverables (
    id              VARCHAR(32) PRIMARY KEY,
    task_id         VARCHAR(32) NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    version         INT NOT NULL,
    links           JSONB NOT NULL DEFAULT '[]',
    note            TEXT NOT NULL DEFAULT '',
    submitted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE quotes (
    id              VARCHAR(32) PRIMARY KEY,
    task_id         VARCHAR(32) NOT NULL REFERENCES tasks(id),
    provider_id     VARCHAR(32) NOT NULL REFERENCES users(id),
    amount          NUMERIC(12, 2) NOT NULL,
    delivery_days   INT NOT NULL,
    message         TEXT,
    status          VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE onboarding_applications (
    id              VARCHAR(32) PRIMARY KEY,
    user_id         VARCHAR(32) REFERENCES users(id),
    role_type       VARCHAR(20) NOT NULL,
    display_name    VARCHAR(100) NOT NULL,
    subject_type    VARCHAR(50) NOT NULL,
    industry_tags   JSONB NOT NULL DEFAULT '[]',
    cities          JSONB NOT NULL DEFAULT '[]',
    contact_name    VARCHAR(50) NOT NULL,
    contact_phone   VARCHAR(20) NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'pending',
    reject_reason   TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ai_plan_drafts (
    id                  VARCHAR(32) PRIMARY KEY,
    project_id          VARCHAR(32) NOT NULL REFERENCES projects(id),
    geo_analysis_id     VARCHAR(32) NOT NULL REFERENCES geo_analyses(id),
    summary             TEXT NOT NULL,
    reasoning           JSONB NOT NULL DEFAULT '[]',
    risk_tips           JSONB NOT NULL DEFAULT '[]',
    editable_items      JSONB NOT NULL DEFAULT '[]',
    next_actions        JSONB NOT NULL DEFAULT '[]',
    budget_allocation   JSONB NOT NULL DEFAULT '[]',
    draft_tasks         JSONB NOT NULL DEFAULT '[]'
);

CREATE TABLE app_config (
    key     VARCHAR(50) PRIMARY KEY,
    value   TEXT NOT NULL
);

CREATE INDEX idx_brands_publisher ON brands(publisher_id);
CREATE INDEX idx_projects_brand ON projects(brand_id);
CREATE INDEX idx_tasks_project ON tasks(project_id);
CREATE INDEX idx_tasks_brand ON tasks(brand_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_geo_brand ON geo_analyses(brand_id);
CREATE INDEX idx_ledger_user ON compute_ledger(user_id);
