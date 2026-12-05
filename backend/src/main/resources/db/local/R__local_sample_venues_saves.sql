-- 로컬 개발용 예시 세이브 — local 프로필에서만 실행된다 (테스트에는 들어가지 않음 · 운영은 시연 기간에만 저장소 변수 DEMO_DATA=true로 넣는다)
-- 홈 '이달의 밤플'(이번 달 세이브 100개 이상 · 세이브 순 1~5위)을 화면에서 보려고 넣는다.
-- 업종마다 2~3곳은 100개를 넘기고, 나머지는 100개 아래로 둔다.
-- 세이브 시각은 이 파일을 넣은 때라서, 달이 바뀌면 순위가 비어 보인다. 그때는 이 파일에 아무 줄이나 고쳐 다시 넣는다.

-- 세이브한 예시 회원 160명 (로그인할 수 없는 예시 계정)
INSERT INTO users (email, role, status)
SELECT 'sample-saver-' || lpad(n::text, 3, '0') || '@bampl.local', 'USER', 'ACTIVE'
FROM generate_series(1, 160) AS n
ON CONFLICT (email) DO NOTHING;

DELETE FROM saves s
USING users u
WHERE s.user_id = u.id AND u.email LIKE 'sample-saver-%@bampl.local';

-- 업종 안에서 매장 이름으로 고정된 순서를 매겨, 앞의 몇 곳에만 100개 넘는 세이브를 준다
WITH placed AS (
    SELECT v.id,
           v.category,
           row_number() OVER (PARTITION BY v.category ORDER BY abs(hashtext(v.name)::bigint), v.id) AS place
    FROM venues v
    WHERE v.status = 'PUBLISHED' AND v.address LIKE '서울 %'
), counted AS (
    SELECT id,
           CASE
               WHEN category = 'CLUB' AND place = 1 THEN 148
               WHEN category = 'BAR' AND place = 1 THEN 139
               WHEN category = 'LOUNGE_BAR' AND place = 1 THEN 131
               WHEN category = 'CLUB' AND place = 2 THEN 126
               WHEN category = 'SOLO_BAR' AND place = 1 THEN 121
               WHEN category = 'LOUNGE_BAR' AND place = 2 THEN 118
               WHEN category = 'BAR' AND place = 2 THEN 112
               WHEN category = 'SOLO_BAR' AND place = 2 THEN 105
               WHEN category = 'CLUB' AND place = 3 THEN 103
               ELSE abs(hashtext(id::text)::bigint) % 80
           END AS saves
    FROM placed
), savers AS (
    SELECT id, row_number() OVER (ORDER BY id) AS n
    FROM users
    WHERE email LIKE 'sample-saver-%@bampl.local'
)
INSERT INTO saves (user_id, venue_id, created_at)
SELECT s.id, c.id, now()
FROM counted c
JOIN savers s ON s.n <= c.saves;
