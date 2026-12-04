-- 로컬 개발용 예시 매장 — local 프로필에서만 실행된다 (테스트 · 운영 DB에는 들어가지 않음)
-- 내용을 고치면 다음 실행 때 다시 적용되므로, 매번 지우고 새로 넣는다.

DELETE FROM venues WHERE name IN ('스틸룸', '룸 에이트', '사운드 플로어', '오후 열한시', '잔과 밤');

WITH sample (name, category, region, address, latitude, longitude, item, unit, min_won, closes_minute) AS (
    VALUES ('스틸룸',      'BAR',        '성수',   '서울 성동구 성수동2가',  37.5445, 127.0557, '칵테일', '한 잔', 15000, 1560),
           ('룸 에이트',   'BAR',        '연남',   '서울 마포구 연남동',     37.5620, 126.9240, '칵테일', '한 잔', 16000, 1560),
           ('사운드 플로어', 'CLUB',     '이태원', '서울 용산구 이태원동',   37.5340, 126.9940, '입장료', '1인',   20000, 1740),
           ('오후 열한시', 'LOUNGE_BAR', '한남',   '서울 용산구 한남동',     37.5350, 127.0010, '와인',   '한 잔', 14000, 1620),
           ('잔과 밤',     'SOLO_BAR',   '망원',   '서울 마포구 망원동',     37.5560, 126.9100, '하이볼', '한 잔', 12000, 1500)
),
inserted AS (
    INSERT INTO venues (name, category, region, address, latitude, longitude, status)
    SELECT name, category, region, address, latitude, longitude, 'PUBLISHED' FROM sample
    RETURNING id, name
),
prices AS (
    INSERT INTO venue_prices (venue_id, item, unit, min_won)
    SELECT inserted.id, sample.item, sample.unit, sample.min_won
    FROM inserted JOIN sample ON sample.name = inserted.name
)
-- 매일 20:00에 열어 다음 날 새벽에 닫는다
INSERT INTO venue_hours (venue_id, weekday, opens_minute, closes_minute)
SELECT inserted.id, weekday, 1200, sample.closes_minute
FROM inserted
JOIN sample ON sample.name = inserted.name
CROSS JOIN generate_series(1, 7) AS weekday;
