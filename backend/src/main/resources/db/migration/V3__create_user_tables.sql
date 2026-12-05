-- 회원 · 소셜 연결 · 로그인 유지 토큰 · 메일 확인 코드

-- 회원. 손님 · 사장님을 나누지 않는다 (사장님은 매장에 붙는 권한)
-- 이메일이 비는 경우: 탈퇴(이메일 · 비밀번호를 지움), 소셜 제공자가 확인된 이메일을 주지 않음
-- 비밀번호가 비는 경우: 소셜로만 가입
CREATE TABLE users (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email         VARCHAR(255) UNIQUE,
    password_hash VARCHAR(100),
    role          VARCHAR(20)  NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
    status        VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'WITHDRAWN')),
    withdrawn_at  TIMESTAMPTZ,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- 회원에 연결된 소셜 계정. 같은 제공자의 같은 회원은 한 번만 연결된다
CREATE TABLE user_social_accounts (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id          BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    provider         VARCHAR(20)  NOT NULL CHECK (provider IN ('GOOGLE', 'KAKAO', 'NAVER')),
    provider_user_id VARCHAR(100) NOT NULL,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (provider, provider_user_id)
);

CREATE INDEX user_social_accounts_user_id_idx ON user_social_accounts (user_id);

-- 로그인 유지 토큰. 토큰 자체가 아니라 해시만 저장한다 (DB가 새도 토큰을 쓸 수 없게)
CREATE TABLE refresh_tokens (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX refresh_tokens_user_id_idx ON refresh_tokens (user_id);

-- 메일 확인 코드. 가입 전에도 쓰므로 회원이 아니라 이메일로 찾는다
CREATE TABLE email_codes (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email        VARCHAR(255) NOT NULL,
    purpose      VARCHAR(20)  NOT NULL CHECK (purpose IN ('SIGNUP', 'PASSWORD_RESET')),
    code_hash    VARCHAR(64)  NOT NULL,
    expires_at   TIMESTAMPTZ  NOT NULL,
    failed_count INTEGER      NOT NULL DEFAULT 0,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- 확인할 때 이메일 · 용도로 가장 최근 코드를 찾는다
CREATE INDEX email_codes_email_purpose_idx ON email_codes (email, purpose, created_at DESC);
