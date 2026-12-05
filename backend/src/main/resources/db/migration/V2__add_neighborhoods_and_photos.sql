-- 동네와 매장 사진 추가, 매장의 지역 글자(region)를 동네 번호로 바꾼다

-- 밤플 동네 (필터 칩에 보이는 이름과 순서)
CREATE TABLE neighborhoods (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name          VARCHAR(30) NOT NULL UNIQUE,
    display_order INTEGER     NOT NULL
);

-- 동네에 속한 법정동. 법정동 하나는 동네 하나에만 속한다.
CREATE TABLE neighborhood_dongs (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    neighborhood_id BIGINT      NOT NULL REFERENCES neighborhoods (id) ON DELETE CASCADE,
    dong_name       VARCHAR(30) NOT NULL UNIQUE
);

INSERT INTO neighborhoods (name, display_order)
VALUES ('성수', 1), ('홍대', 2), ('연남', 3), ('합정 · 망원', 4), ('신촌', 5), ('이태원', 6),
       ('한남', 7), ('해방촌 · 경리단', 8), ('을지로', 9), ('종로 · 익선', 10), ('서촌', 11),
       ('강남역', 12), ('신사 · 가로수길', 13), ('압구정 · 청담', 14), ('건대', 15),
       ('잠실 · 송리단길', 16), ('여의도', 17), ('문래', 18),
       -- 목록에 없는 법정동은 모두 여기로
       ('그 외 서울', 99);

INSERT INTO neighborhood_dongs (neighborhood_id, dong_name)
SELECT n.id, d.dong_name
FROM (VALUES ('성수', '성수동1가'), ('성수', '성수동2가'),
             ('홍대', '서교동'), ('홍대', '동교동'),
             ('연남', '연남동'),
             ('합정 · 망원', '합정동'), ('합정 · 망원', '망원동'),
             ('신촌', '창천동'), ('신촌', '노고산동'), ('신촌', '대현동'),
             ('이태원', '이태원동'),
             ('한남', '한남동'),
             ('해방촌 · 경리단', '용산동2가'),
             ('을지로', '을지로2가'), ('을지로', '을지로3가'), ('을지로', '을지로4가'),
             ('을지로', '입정동'), ('을지로', '산림동'),
             ('종로 · 익선', '익선동'), ('종로 · 익선', '관수동'), ('종로 · 익선', '낙원동'),
             ('종로 · 익선', '와룡동'), ('종로 · 익선', '돈의동'),
             ('서촌', '체부동'), ('서촌', '통인동'), ('서촌', '누하동'), ('서촌', '필운동'),
             ('강남역', '역삼동'), ('강남역', '서초동'),
             ('신사 · 가로수길', '신사동'),
             ('압구정 · 청담', '압구정동'), ('압구정 · 청담', '청담동'),
             ('건대', '화양동'), ('건대', '자양동'),
             ('잠실 · 송리단길', '송파동'), ('잠실 · 송리단길', '방이동'), ('잠실 · 송리단길', '잠실동'),
             ('여의도', '여의도동'),
             ('문래', '문래동1가'), ('문래', '문래동2가'), ('문래', '문래동3가')
     ) AS d (neighborhood, dong_name)
JOIN neighborhoods n ON n.name = d.neighborhood;

-- 매장: 지역 글자 → 동네 번호
-- 이미 있는 매장은 지역 글자와 이름이 같은 동네로, 없으면 '그 외 서울'로 옮긴다
ALTER TABLE venues ADD COLUMN neighborhood_id BIGINT REFERENCES neighborhoods (id);

UPDATE venues v
SET neighborhood_id = COALESCE(
        (SELECT n.id FROM neighborhoods n WHERE n.name = v.region),
        (SELECT n.id FROM neighborhoods n WHERE n.name = '그 외 서울'));

ALTER TABLE venues ALTER COLUMN neighborhood_id SET NOT NULL;
ALTER TABLE venues DROP COLUMN region;

-- 동네로 매장을 거를 때 쓴다
CREATE INDEX venues_neighborhood_id_idx ON venues (neighborhood_id);

-- 매장 사진. 파일은 저장소에 두고 여기에는 저장 위치(storage_key)만 둔다.
-- display_order가 가장 작은 사진이 목록 카드의 대표 사진
CREATE TABLE venue_photos (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    venue_id      BIGINT       NOT NULL REFERENCES venues (id) ON DELETE CASCADE,
    storage_key   VARCHAR(300) NOT NULL,
    display_order INTEGER      NOT NULL CHECK (display_order >= 0),
    UNIQUE (venue_id, display_order)
);

-- 영업 중 필터: 요일로 영업시간을, 날짜로 휴무일을 자주 찾는다
CREATE INDEX venue_hours_venue_id_weekday_idx ON venue_hours (venue_id, weekday);
