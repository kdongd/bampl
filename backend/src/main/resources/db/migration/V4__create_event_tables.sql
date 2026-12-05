-- 행사 · 반복 요일 · 쉬는 날 · 매장 밖 주최자

-- 매장 밖 주최자. 운영자가 처음 한 번 확인하면 행사를 열 수 있다
CREATE TABLE organizers (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id       BIGINT       NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    name          VARCHAR(50)  NOT NULL,
    instagram_url VARCHAR(500),
    status        VARCHAR(20)  NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- 행사. 장소는 밤플 매장(venue_id) 또는 밤플에 없는 곳(place_*) 중 하나
-- 반복 행사는 규칙(첫 회 시각 + 요일 + 끝나는 날)만 두고, 회차는 조회할 때 펼친다
CREATE TABLE events (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    host_user_id    BIGINT        NOT NULL REFERENCES users (id),
    venue_id        BIGINT        REFERENCES venues (id) ON DELETE CASCADE,
    place_name      VARCHAR(100),
    place_address   VARCHAR(200),
    place_latitude  DOUBLE PRECISION,
    place_longitude DOUBLE PRECISION,
    -- 동네 조건으로 찾기 위해 둔다 (매장의 동네, 또는 밤플에 없는 곳의 주소로 정한 동네)
    neighborhood_id BIGINT        NOT NULL REFERENCES neighborhoods (id),
    category        VARCHAR(20)   NOT NULL CHECK (category IN ('PARTY_DJ', 'ROTATION_DATING', 'TASTING_CLASS', 'LIVE_POPUP')),
    title           VARCHAR(100)  NOT NULL,
    poster_key      VARCHAR(300),
    booking_url     VARCHAR(500),
    starts_at       TIMESTAMPTZ   NOT NULL,
    ends_at         TIMESTAMPTZ   NOT NULL,
    repeat_until    DATE,
    status          VARCHAR(20)   NOT NULL CHECK (status IN ('WAITING_VENUE', 'PUBLISHED', 'REJECTED', 'CANCELED')),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    -- 끝은 시작 뒤 24시간 안 (밤샘 파티 포함)
    CHECK (ends_at > starts_at AND ends_at <= starts_at + INTERVAL '24 hours'),
    CHECK ((venue_id IS NULL) <> (place_name IS NULL))
);

CREATE INDEX events_status_starts_at_idx ON events (status, starts_at);
CREATE INDEX events_venue_id_idx ON events (venue_id);
CREATE INDEX events_host_user_id_idx ON events (host_user_id);

-- 반복 요일 (월 1 ~ 일 7). 없으면 한 번만 열리는 행사
CREATE TABLE event_weekdays (
    event_id BIGINT  NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    weekday  INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
    PRIMARY KEY (event_id, weekday)
);

-- 반복 중 한 번만 쉬는 날
CREATE TABLE event_skips (
    event_id  BIGINT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    skip_date DATE   NOT NULL,
    PRIMARY KEY (event_id, skip_date)
);
