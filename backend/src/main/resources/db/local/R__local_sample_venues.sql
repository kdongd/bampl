-- 로컬 개발용 예시 매장 — local 프로필에서만 실행된다 (테스트 · 운영 DB에는 들어가지 않음)
-- 내용을 고치면 다음 실행 때 다시 적용되므로, 매번 지우고 새로 넣는다.
-- 영업시간을 매장마다 다르게 두어 영업 중 · 오픈 전 · 영업 종료 · 휴무가 골고루 보이게 한다.

DELETE FROM venues WHERE name IN ('스틸룸', '룸 에이트', '사운드 플로어', '오후 열한시', '잔과 밤');

WITH sample (name, category, neighborhood, address, latitude, longitude, item, unit, min_won) AS (
    VALUES ('스틸룸',        'BAR',        '성수',        '서울 성동구 성수동2가 300-1',  37.5445, 127.0557, '칵테일', '한 잔', 15000),
           ('룸 에이트',     'BAR',        '연남',        '서울 마포구 연남동 240-3',     37.5620, 126.9240, '칵테일', '한 잔', 16000),
           ('사운드 플로어', 'CLUB',       '이태원',      '서울 용산구 이태원동 130-7',   37.5340, 126.9940, '입장료', '1인',   20000),
           ('오후 열한시',   'LOUNGE_BAR', '한남',        '서울 용산구 한남동 683-2',     37.5350, 127.0010, '와인',   '한 잔', 14000),
           ('잔과 밤',       'SOLO_BAR',   '합정 · 망원', '서울 마포구 망원동 412-9',     37.5560, 126.9100, '하이볼', '한 잔', 12000)
),
-- 영업시간: 영업을 시작한 날 0시부터 센 분 (1440이 넘으면 다음 날)
hours (name, weekdays, opens, closes, last_order, last_entry) AS (
    VALUES ('스틸룸',        ARRAY[1, 2, 3, 4, 5, 6, 7], 1140, 1560, 1530, NULL),  -- 매일 19:00 ~ 02:00, 01:30 주문 마감
           ('룸 에이트',     ARRAY[1, 2, 3, 4, 5, 6, 7], 1080, 1440, NULL, NULL),  -- 매일 18:00 ~ 24:00
           ('사운드 플로어', ARRAY[4, 5, 6],             1320, 1740, NULL, 1620),  -- 목 · 금 · 토 22:00 ~ 05:00, 03:00 입장 마감
           ('오후 열한시',   ARRAY[1, 2, 3, 4, 5, 6, 7], 1200, 1620, NULL, NULL),  -- 매일 20:00 ~ 03:00
           ('잔과 밤',       ARRAY[2, 3, 4, 5, 6, 7],    1200, 1500, NULL, NULL)   -- 월요일 휴무, 20:00 ~ 01:00
),
inserted AS (
    INSERT INTO venues (name, category, neighborhood_id, address, latitude, longitude, status)
    SELECT s.name, s.category, n.id, s.address, s.latitude, s.longitude, 'PUBLISHED'
    FROM sample s
    JOIN neighborhoods n ON n.name = s.neighborhood
    RETURNING id, name
),
prices AS (
    INSERT INTO venue_prices (venue_id, item, unit, min_won)
    SELECT inserted.id, sample.item, sample.unit, sample.min_won
    FROM inserted JOIN sample ON sample.name = inserted.name
)
INSERT INTO venue_hours (venue_id, weekday, opens_minute, closes_minute, last_order_minute, last_entry_minute)
SELECT inserted.id, weekday, hours.opens, hours.closes, hours.last_order, hours.last_entry
FROM inserted
JOIN hours ON hours.name = inserted.name
CROSS JOIN LATERAL unnest(hours.weekdays) AS weekday;
