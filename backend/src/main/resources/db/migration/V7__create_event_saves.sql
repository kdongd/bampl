-- 행사 저장. 회원 · 행사 한 쌍에 하나 (반복 행사도 회차가 아니라 행사 하나를 저장한다)
CREATE TABLE event_saves (
    user_id    BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    event_id   BIGINT      NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, event_id)
);

CREATE INDEX event_saves_event_id_idx ON event_saves (event_id);
