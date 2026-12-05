-- 로컬 개발용 예시 매장 소개 · 전화 · 메뉴 · 사진 · 리뷰 — local 프로필에서만 실행된다 (테스트에는 들어가지 않음 · 운영은 시연 기간에만 저장소 변수 DEMO_DATA=true로 넣는다)
-- 예시 매장(R__local_sample_venues.sql) 다음에 실행되도록 파일 이름을 그 뒤로 둔다.
-- 예시 매장을 다시 넣으면(매장 삭제) 여기 넣은 것도 함께 지워진다. 그때는 이 파일에 아무 줄이나 고쳐 다시 넣는다.
-- 사진 파일은 Git에 올리지 않고 backend/local-files/samples 아래에 둔다 (없으면 사진 칸만 비어 보인다).
-- 전화번호는 실제로 걸리지 않는 02-0000-xxxx 모양의 예시 번호다.

-- 예시 매장: 서울 주소의 공개 매장 (로컬 DB에는 예시 매장만 있다)
CREATE TEMP TABLE sample_venues ON COMMIT DROP AS
SELECT v.id, v.name, v.category, n.name AS neighborhood
FROM venues v
JOIN neighborhoods n ON n.id = v.neighborhood_id
WHERE v.status = 'PUBLISHED' AND v.address LIKE '서울 %';

-- 소개 · 전화번호
UPDATE venues v
SET description = CASE s.category
        WHEN 'CLUB' THEN s.neighborhood || '에서 주말마다 밤새 달리는 클럽이에요. 하우스 · 테크노 위주로 매주 다른 DJ가 올라오고, '
            || '메인 플로어 옆에 쉬어 갈 수 있는 바 자리가 따로 있어요. 자정 전에 오면 입장이 가장 여유로워요.'
        WHEN 'LOUNGE_BAR' THEN s.neighborhood || '에서 소파에 기대 천천히 마시기 좋은 라운지바예요. 은은한 조명과 낮은 음악 덕분에 '
            || '대화가 잘 들리고, 와인과 칵테일을 고루 갖췄어요. 여럿이 올 때는 미리 예약하면 편해요.'
        WHEN 'BAR' THEN '바텐더와 이야기하며 취향에 맞는 한 잔을 찾기 좋은 ' || s.neighborhood || ' 칵테일바예요. '
            || '제철 과일로 만드는 시그니처 칵테일이 대표 메뉴이고, 위스키도 꽤 다양해요. 바 자리와 테이블 자리가 함께 있어요.'
        ELSE '혼자 와도 어색하지 않은 ' || s.neighborhood || ' 혼술바예요. 바 자리 위주라 조용히 한 잔 하기 좋고, '
            || '하이볼과 간단한 안주를 부담 없는 가격에 즐길 수 있어요.'
    END,
    phone = '02-0000-' || lpad((s.id % 10000)::text, 4, '0')
FROM sample_venues s
WHERE v.id = s.id;

-- 메뉴: 예시 매장의 가격 하나(입장료 · 칵테일 · 와인 · 하이볼)에 업종별 메뉴 3개를 더한다. 사진은 samples/menu 아래
DELETE FROM venue_prices p
USING sample_venues s
WHERE p.venue_id = s.id
  AND p.item IN ('보드카 1병', '데킬라 샷', '병맥주', '와인 1병', '치즈 플래터', '시그니처 칵테일', '위스키',
                 '감자튀김', '생맥주', '오뎅탕', '마른안주');

UPDATE venue_prices p
SET photo_key = 'samples/menu/' || CASE p.item
        WHEN '칵테일' THEN 'cocktail' WHEN '와인' THEN 'wine-glass' WHEN '하이볼' THEN 'highball' END || '.jpg'
FROM sample_venues s
WHERE p.venue_id = s.id AND p.item IN ('칵테일', '와인', '하이볼');

WITH menu (category, item, unit, min_won, max_won, photo) AS (
    VALUES ('CLUB', '보드카 1병', '1병', 250000, NULL, 'vodka-bottle'),
           ('CLUB', '데킬라 샷', '한 잔', 8000, NULL, 'tequila-shot'),
           ('CLUB', '병맥주', '한 병', 9000, NULL, 'beer'),
           ('LOUNGE_BAR', '와인 1병', '1병', 75000, 150000, 'wine-bottle'),
           ('LOUNGE_BAR', '치즈 플래터', '한 접시', 32000, NULL, 'cheese-platter'),
           ('LOUNGE_BAR', '시그니처 칵테일', '한 잔', 20000, NULL, 'signature-cocktail'),
           ('BAR', '시그니처 칵테일', '한 잔', 19000, NULL, 'signature-cocktail'),
           ('BAR', '위스키', '한 잔', 18000, 45000, 'whisky'),
           ('BAR', '감자튀김', '한 접시', 15000, NULL, 'fries'),
           ('SOLO_BAR', '생맥주', '한 잔', 7000, NULL, 'draft-beer'),
           ('SOLO_BAR', '오뎅탕', '한 그릇', 15000, NULL, 'oden'),
           ('SOLO_BAR', '마른안주', '한 접시', 12000, NULL, 'dried-snacks')
)
INSERT INTO venue_prices (venue_id, item, unit, min_won, max_won, photo_key)
SELECT s.id, m.item, m.unit, m.min_won, m.max_won, 'samples/menu/' || m.photo || '.jpg'
FROM sample_venues s
JOIN (SELECT *, row_number() OVER () AS ord FROM menu) m ON m.category = s.category
ORDER BY s.id, m.ord;

-- 매장 사진: 업종별 사진 6장 중 매장마다 시작을 달리해 4~6장. 사진은 samples/venues 아래 (예: club-3.jpg)
DELETE FROM venue_photos p
USING sample_venues s
WHERE p.venue_id = s.id AND p.storage_key LIKE 'samples/%';

INSERT INTO venue_photos (venue_id, storage_key, display_order)
SELECT s.id,
       'samples/venues/' || replace(lower(s.category), '_', '-') || '-' || ((s.id + k) % 6 + 1) || '.jpg',
       k
FROM sample_venues s
CROSS JOIN LATERAL generate_series(0, 3 + (s.id % 3)) AS k;

-- 리뷰를 쓴 예시 회원 30명 (로그인할 수 없는 예시 계정)
INSERT INTO users (email, role, status)
SELECT 'sample-reviewer-' || lpad(n::text, 2, '0') || '@bampl.local', 'USER', 'ACTIVE'
FROM generate_series(1, 30) AS n
ON CONFLICT (email) DO NOTHING;

DELETE FROM reviews WHERE user_id IN (SELECT id FROM users WHERE email LIKE 'sample-reviewer-%@bampl.local');

-- 매장마다 6~15명. 값은 매장 · 회원 번호로 정해서 다시 넣어도 같은 결과가 나온다
CREATE TEMP TABLE sample_reviewers ON COMMIT DROP AS
SELECT id, row_number() OVER (ORDER BY email) - 1 AS n
FROM users
WHERE email LIKE 'sample-reviewer-%@bampl.local';

CREATE TEMP TABLE sample_reviews ON COMMIT DROP AS
SELECT s.id AS venue_id,
       s.category,
       r.id AS user_id,
       abs(hashtext(s.id || ':' || r.id)::bigint) AS h
FROM sample_venues s
CROSS JOIN LATERAL generate_series(1, 6 + (s.id * 7) % 10) AS i
JOIN sample_reviewers r ON r.n = (s.id * 7 + i * 11) % 30;

INSERT INTO reviews (user_id, venue_id, rating, wait_time, companion, purpose, reservation, created_at, updated_at)
SELECT user_id,
       venue_id,
       -- 매장마다 조금씩 다른 점수대: 대부분 4~5점, 가끔 3점 이하
       CASE
           WHEN (h % 100) + (venue_id % 4) * 6 < 45 THEN 5
           WHEN (h % 100) + (venue_id % 4) * 6 < 82 THEN 4
           WHEN (h % 100) + (venue_id % 4) * 6 < 100 THEN 3
           WHEN (h % 100) + (venue_id % 4) * 6 < 112 THEN 2
           ELSE 1
       END,
       CASE WHEN h / 7 % 10 < 7 THEN (CASE category
           WHEN 'CLUB' THEN ARRAY['MIN_10', 'MIN_30', 'NONE', 'HOUR_PLUS']
           ELSE ARRAY['NONE', 'NONE', 'MIN_10', 'MIN_30'] END)[h / 11 % 4 + 1] END,
       CASE WHEN h / 13 % 10 < 8 THEN (CASE category
           WHEN 'CLUB' THEN ARRAY['FRIEND', 'FRIEND', 'PARTNER', 'COWORKER']
           WHEN 'LOUNGE_BAR' THEN ARRAY['PARTNER', 'FRIEND', 'COWORKER', 'PARTNER']
           WHEN 'BAR' THEN ARRAY['PARTNER', 'FRIEND', 'ALONE', 'FRIEND']
           ELSE ARRAY['ALONE', 'ALONE', 'FRIEND', 'PARTNER'] END)[h / 17 % 4 + 1] END,
       CASE WHEN h / 19 % 10 < 6 THEN (CASE category
           WHEN 'CLUB' THEN ARRAY['HANGOUT', 'HANGOUT', 'DATE', 'ANNIVERSARY']
           WHEN 'LOUNGE_BAR' THEN ARRAY['DATE', 'ANNIVERSARY', 'HANGOUT', 'TEAM_DINNER']
           WHEN 'BAR' THEN ARRAY['DATE', 'HANGOUT', 'DATE', 'ANNIVERSARY']
           ELSE ARRAY['HANGOUT', 'DATE', 'HANGOUT', 'HANGOUT'] END)[h / 23 % 4 + 1] END,
       CASE WHEN h / 29 % 10 < 5 THEN (ARRAY['WALK_IN', 'WALK_IN', 'RESERVED'])[h / 31 % 3 + 1] END,
       now() - make_interval(days => (h % 90)::int, hours => (h / 3 % 24)::int),
       now() - make_interval(days => (h % 90)::int, hours => (h / 3 % 24)::int)
FROM sample_reviews;

-- 태그 1~4개. 업종에 어울리는 태그 10개 중 앞쪽을 더 자주 고르고, 매장마다 시작을 달리해 특징이 다르게 나온다
INSERT INTO review_tags (review_id, tag)
SELECT DISTINCT rv.id,
       pool.tags[((floor(10 * power((abs(hashtext(rv.id || ':' || j)::bigint) % 1000) / 1000.0, 2))::int + rv.venue_id) % 10 + 1)::int]
FROM reviews rv
JOIN sample_reviews sr ON sr.venue_id = rv.venue_id AND sr.user_id = rv.user_id
JOIN (VALUES
    ('CLUB', ARRAY['MUSIC_GOOD', 'GOOD_TO_DANCE', 'DJ_GOOD', 'EXCITING', 'SPACIOUS', 'GOOD_FOR_GROUPS',
                   'STYLISH_INTERIOR', 'DRINKS_VARIED', 'KIND', 'WELL_VENTILATED']),
    ('LOUNGE_BAR', ARRAY['COZY', 'GOOD_TO_TALK', 'STYLISH_INTERIOR', 'DRINKS_TASTY', 'PHOTOGENIC', 'GOOD_VIEW',
                         'SPECIAL_DAY', 'COMFORTABLE_SEATS', 'GOOD_TO_STAY_LONG', 'GOOD_PRIVATE_ROOMS']),
    ('BAR', ARRAY['DRINKS_TASTY', 'SPECIAL_MENU', 'GOOD_TO_TALK', 'KIND', 'COZY', 'DRINKS_VARIED',
                  'WORTH_THE_PRICE', 'UNIQUE_CONCEPT', 'MUSIC_GOOD', 'CLEAN']),
    ('SOLO_BAR', ARRAY['GOOD_ALONE', 'CALM', 'GOOD_VALUE', 'KIND', 'GOOD_BASIC_SNACKS', 'COZY',
                       'GOOD_TO_STAY_LONG', 'CLEAN', 'DRINKS_TASTY', 'FOOD_TASTY'])
) AS pool (category, tags) ON pool.category = sr.category
CROSS JOIN LATERAL generate_series(1, 1 + sr.h / 37 % 4) AS j;

-- 집계를 리뷰에서 다시 계산한다 (로컬 DB라 직접 쓴 리뷰도 함께)
DELETE FROM venue_review_stats;
DELETE FROM venue_tag_counts;
DELETE FROM venue_answer_counts;

INSERT INTO venue_review_stats (venue_id, review_count, rating_sum)
SELECT venue_id, count(*), sum(rating)
FROM reviews
GROUP BY venue_id;

INSERT INTO venue_tag_counts (venue_id, tag, count)
SELECT r.venue_id, t.tag, count(*)
FROM review_tags t
JOIN reviews r ON r.id = t.review_id
GROUP BY r.venue_id, t.tag;

INSERT INTO venue_answer_counts (venue_id, question, answer, count)
SELECT venue_id, question, answer, count(*)
FROM reviews
CROSS JOIN LATERAL (VALUES ('WAIT_TIME', wait_time), ('COMPANION', companion),
                           ('PURPOSE', purpose), ('RESERVATION', reservation)) AS a (question, answer)
WHERE answer IS NOT NULL
GROUP BY venue_id, question, answer;
