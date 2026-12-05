-- 세이브 · 별점과 태그 리뷰 · 매장별 리뷰 집계

-- 세이브. 회원 · 매장 한 쌍에 하나
CREATE TABLE saves (
    user_id    BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    venue_id   BIGINT      NOT NULL REFERENCES venues (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, venue_id)
);

-- 월간 핫플(이번 달 세이브 수)을 셀 때 쓴다
CREATE INDEX saves_venue_id_created_at_idx ON saves (venue_id, created_at);

-- 리뷰. 글 · 사진 없이 별점 + 태그 + 선택 질문 4개 (안 누르면 NULL). 회원 · 매장 한 쌍에 하나
CREATE TABLE reviews (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users (id),
    venue_id    BIGINT      NOT NULL REFERENCES venues (id) ON DELETE CASCADE,
    rating      INTEGER     NOT NULL CHECK (rating BETWEEN 1 AND 5),
    wait_time   VARCHAR(20),
    companion   VARCHAR(20),
    purpose     VARCHAR(20),
    reservation VARCHAR(20),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, venue_id)
);

CREATE INDEX reviews_venue_id_idx ON reviews (venue_id);

-- 리뷰에 누른 태그 1~5개. 태그 이름은 코드(ReviewTag)에서 관리한다
CREATE TABLE review_tags (
    review_id BIGINT      NOT NULL REFERENCES reviews (id) ON DELETE CASCADE,
    tag       VARCHAR(30) NOT NULL,
    PRIMARY KEY (review_id, tag)
);

-- 매장별 리뷰 수 · 별점 합. 리뷰를 쓰고 · 고치고 · 지울 때 같이 바꾼다 (목록마다 리뷰를 세지 않게)
CREATE TABLE venue_review_stats (
    venue_id     BIGINT  PRIMARY KEY REFERENCES venues (id) ON DELETE CASCADE,
    review_count INTEGER NOT NULL DEFAULT 0,
    rating_sum   INTEGER NOT NULL DEFAULT 0
);

-- 매장별 태그를 누른 사람 수
CREATE TABLE venue_tag_counts (
    venue_id BIGINT      NOT NULL REFERENCES venues (id) ON DELETE CASCADE,
    tag      VARCHAR(30) NOT NULL,
    count    INTEGER     NOT NULL DEFAULT 0,
    PRIMARY KEY (venue_id, tag)
);

-- 매장별 선택 질문 답을 고른 사람 수
CREATE TABLE venue_answer_counts (
    venue_id BIGINT      NOT NULL REFERENCES venues (id) ON DELETE CASCADE,
    question VARCHAR(20) NOT NULL,
    answer   VARCHAR(20) NOT NULL,
    count    INTEGER     NOT NULL DEFAULT 0,
    PRIMARY KEY (venue_id, question, answer)
);
