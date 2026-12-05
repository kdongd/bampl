-- 로컬 개발용 예시 행사 10개 — local 프로필에서만 실행된다 (테스트에는 들어가지 않음 · 운영은 시연 기간에만 저장소 변수 DEMO_DATA=true로 넣는다)
-- 예시 매장(R__local_sample_venues.sql) 다음에 실행되도록 파일 이름을 그 뒤로 둔다.
-- 8개는 매주 반복이라 언제 열어도 이번 주 행사가 보이고, 2개는 넣은 날부터 며칠 뒤 한 번만 열린다.
-- 예시 매장을 다시 넣으면(매장 삭제) 행사도 함께 지워진다. 그때는 이 파일에 아무 줄이나 고쳐 다시 넣는다.

-- 예시 행사를 연 회원 (로그인할 수 없는 예시 계정)
INSERT INTO users (email, role, status)
VALUES ('sample-host@bampl.local', 'USER', 'ACTIVE')
ON CONFLICT (email) DO NOTHING;

DELETE FROM events WHERE host_user_id = (SELECT id FROM users WHERE email = 'sample-host@bampl.local');

-- 이번 주 월요일 0시 (서울)
WITH monday AS (
    SELECT date_trunc('week', now() AT TIME ZONE 'Asia/Seoul') AS day
),
-- day: 반복 행사는 이번 주 월요일부터 며칠째(0 = 월)를 첫 회로, 한 번만 열리는 행사는 오늘부터 며칠 뒤
sample (venue, category, title, repeat_weekdays, day, starts, hours, booking_url) AS (
    VALUES ('클럽 베이스먼트', 'PARTY_DJ', '금요일 하우스 나잇', ARRAY[5], 4, TIME '22:00', 6, 'https://booking.example.com/house-night'),
           ('클럽 오비트', 'PARTY_DJ', '토요일 테크노 올나잇', ARRAY[6], 5, TIME '23:00', 6, NULL),
           ('클럽 네온', 'PARTY_DJ', '힙합 위켄드', ARRAY[5, 6], 4, TIME '22:30', 5, NULL),
           ('벨벳 라운지', 'ROTATION_DATING', '직장인 로테이션 소개팅', ARRAY[3], 2, TIME '19:30', 3, 'https://booking.example.com/rotation-seongsu'),
           ('라운지 소파', 'ROTATION_DATING', '와인 한 잔 로테이션 소개팅', ARRAY[6], 5, TIME '18:00', 3, NULL),
           ('스틸룸', 'TASTING_CLASS', '목요일 위스키 시음회', ARRAY[4], 3, TIME '20:00', 2, 'https://booking.example.com/whisky'),
           ('바 라임', 'TASTING_CLASS', '칵테일 원데이 클래스', ARRAY[7], 6, TIME '16:00', 2, NULL),
           ('라운지 블루', 'LIVE_POPUP', '화요일 재즈 라이브', ARRAY[2], 1, TIME '20:30', 2, NULL),
           ('룸 에이트', 'LIVE_POPUP', '내추럴 와인 팝업', NULL, 2, TIME '18:00', 5, NULL),
           ('클럽 하이프', 'PARTY_DJ', '연말 카운트다운 파티', NULL, 5, TIME '22:00', 6, 'https://booking.example.com/countdown')
),
inserted AS (
    INSERT INTO events (host_user_id, venue_id, neighborhood_id, category, title, booking_url, starts_at, ends_at, status)
    SELECT (SELECT id FROM users WHERE email = 'sample-host@bampl.local'),
           v.id,
           v.neighborhood_id,
           s.category,
           s.title,
           s.booking_url,
           first_start AT TIME ZONE 'Asia/Seoul',
           (first_start + make_interval(hours => s.hours)) AT TIME ZONE 'Asia/Seoul',
           'PUBLISHED'
    FROM sample s
    JOIN venues v ON v.name = s.venue
    CROSS JOIN monday
    CROSS JOIN LATERAL (
        SELECT CASE
                   WHEN s.repeat_weekdays IS NULL
                       THEN date_trunc('day', now() AT TIME ZONE 'Asia/Seoul') + make_interval(days => s.day) + s.starts
                   ELSE monday.day + make_interval(days => s.day) + s.starts
               END AS first_start
    ) AS t
    RETURNING id, title
)
INSERT INTO event_weekdays (event_id, weekday)
SELECT inserted.id, weekday
FROM inserted
JOIN sample ON sample.title = inserted.title
CROSS JOIN LATERAL unnest(sample.repeat_weekdays) AS weekday;

-- 포스터: 열리는 매장의 예시 사진 하나 (samples/venues/업종-번호.jpg). 매장 사진은 R__local_sample_venues_reviews.sql에서 넣는다
UPDATE events e
SET poster_key = 'samples/venues/' || replace(lower(v.category), '_', '-') || '-' || (e.id % 6 + 1) || '.jpg'
FROM venues v
WHERE e.venue_id = v.id
  AND e.host_user_id = (SELECT id FROM users WHERE email = 'sample-host@bampl.local');
