CREATE TABLE vulnerability_patterns (
    id BIGSERIAL PRIMARY KEY,
    slug VARCHAR(120) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    cve_id VARCHAR(32) NOT NULL,
    cwe_id VARCHAR(32) NOT NULL,
    severity VARCHAR(16) NOT NULL CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
    language VARCHAR(50) NOT NULL,
    category VARCHAR(80) NOT NULL,
    protocol VARCHAR(50),
    target_port INTEGER CHECK (target_port BETWEEN 1 AND 65535),
    attack_vector TEXT,
    tags TEXT[] NOT NULL DEFAULT '{}',
    updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    summary_cause TEXT NOT NULL,
    summary_effect TEXT NOT NULL,
    summary_defense TEXT NOT NULL,
    attack_example TEXT NOT NULL,
    defense_point TEXT NOT NULL
);

CREATE INDEX idx_vuln_patterns_category ON vulnerability_patterns (category);
CREATE INDEX idx_vuln_patterns_severity ON vulnerability_patterns (severity);
CREATE INDEX idx_vuln_patterns_tags_gin ON vulnerability_patterns USING GIN (tags);

CREATE TABLE code_lines (
    id BIGSERIAL PRIMARY KEY,
    pattern_id BIGINT NOT NULL REFERENCES vulnerability_patterns(id) ON DELETE CASCADE,
    variant VARCHAR(16) NOT NULL CHECK (variant IN ('VULNERABLE', 'PATCHED')),
    line_number INTEGER NOT NULL,
    code_text TEXT NOT NULL,
    highlight VARCHAR(16) CHECK (highlight IN ('vuln', 'patch')),
    note TEXT,
    UNIQUE (pattern_id, variant, line_number)
);

CREATE TABLE vulnerability_labs (
    id BIGSERIAL PRIMARY KEY,
    pattern_id BIGINT NOT NULL UNIQUE REFERENCES vulnerability_patterns(id) ON DELETE CASCADE,
    prerequisites TEXT NOT NULL,
    patch_verification TEXT NOT NULL
);

CREATE TABLE lab_files (
    id BIGSERIAL PRIMARY KEY,
    lab_id BIGINT NOT NULL REFERENCES vulnerability_labs(id) ON DELETE CASCADE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    filename VARCHAR(160) NOT NULL,
    content TEXT NOT NULL
);

CREATE TABLE lab_steps (
    id BIGSERIAL PRIMARY KEY,
    lab_id BIGINT NOT NULL REFERENCES vulnerability_labs(id) ON DELETE CASCADE,
    step_number INTEGER NOT NULL,
    title VARCHAR(160) NOT NULL,
    command_or_action TEXT NOT NULL,
    expected_output TEXT NOT NULL,
    check_point TEXT NOT NULL,
    UNIQUE (lab_id, step_number)
);
