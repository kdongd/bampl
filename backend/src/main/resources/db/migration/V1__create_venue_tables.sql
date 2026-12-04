-- 매장 조회에 필요한 테이블: 매장, 분위기, 가격, 영업시간, 휴무일

-- 매장
CREATE TABLE venues (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    category    VARCHAR(20)  NOT NULL CHECK (category IN ('BAR', 'LOUNGE_BAR', 'CLUB', 'SOLO_BAR')),
    region      VARCHAR(30)  NOT NULL,
    address     VARCHAR(200) NOT NULL,
    latitude    DOUBLE PRECISION CHECK (latitude BETWEEN -90 AND 90),
    longitude   DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180),
    booking_url VARCHAR(500),
    contact_url VARCHAR(500),
    status      VARCHAR(20)  NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED')),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    -- 위도·경도는 둘 다 있거나 둘 다 없어야 지도에 올릴 수 있다
    CHECK ((latitude IS NULL) = (longitude IS NULL))
);

-- 목록은 공개된 매장만 보여 주므로 상태로 자주 거른다
CREATE INDEX venues_status_idx ON venues (status);

-- 분위기 태그 (매장 하나에 여러 개)
CREATE TABLE venue_moods (
    venue_id BIGINT      NOT NULL REFERENCES venues (id) ON DELETE CASCADE,
    mood     VARCHAR(20) NOT NULL,
    PRIMARY KEY (venue_id, mood)
);

-- 분위기로 매장을 찾을 때 쓴다
CREATE INDEX venue_moods_mood_idx ON venue_moods (mood);

-- 가격
-- 미등록: 행 없음 / 변동 가격: min_won 비어 있음 / 무료: min_won = 0 / 범위: min_won ~ max_won
CREATE TABLE venue_prices (
    id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    venue_id BIGINT      NOT NULL REFERENCES venues (id) ON DELETE CASCADE,
    item     VARCHAR(50) NOT NULL,
    unit     VARCHAR(20) NOT NULL,
    min_won  INTEGER CHECK (min_won >= 0),
    max_won  INTEGER,
    CHECK (max_won IS NULL OR (min_won IS NOT NULL AND max_won >= min_won))
);

CREATE INDEX venue_prices_venue_id_idx ON venue_prices (venue_id);

-- 영업시간
-- weekday: 월요일 1 ~ 일요일 7
-- 시간은 영업을 시작한 날 0시부터 센 분으로 저장한다
-- 예) 금 20:00 ~ 토 03:00 → weekday = 5, opens_minute = 1200, closes_minute = 1620
CREATE TABLE venue_hours (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    venue_id          BIGINT  NOT NULL REFERENCES venues (id) ON DELETE CASCADE,
    weekday           INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
    opens_minute      INTEGER NOT NULL CHECK (opens_minute BETWEEN 0 AND 1439),
    closes_minute     INTEGER NOT NULL,
    last_order_minute INTEGER,
    last_entry_minute INTEGER,
    -- 문 닫는 시각은 여는 시각 뒤, 최대 24시간 안
    CHECK (closes_minute > opens_minute AND closes_minute <= opens_minute + 1440),
    -- 라스트오더·마지막 입장은 영업시간 안
    CHECK (last_order_minute BETWEEN opens_minute AND closes_minute),
    CHECK (last_entry_minute BETWEEN opens_minute AND closes_minute),
    UNIQUE (venue_id, weekday, opens_minute)
);

-- 휴무일 (business_date는 영업을 시작하는 날짜 기준)
CREATE TABLE venue_closures (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    venue_id      BIGINT NOT NULL REFERENCES venues (id) ON DELETE CASCADE,
    business_date DATE   NOT NULL,
    UNIQUE (venue_id, business_date)
);
