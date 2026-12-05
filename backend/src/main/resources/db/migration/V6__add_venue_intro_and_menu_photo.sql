-- 매장 상세에 보여 줄 소개 · 전화번호, 대표 메뉴(가격) 사진

ALTER TABLE venues
    ADD COLUMN description VARCHAR(1000),
    ADD COLUMN phone       VARCHAR(20);

-- 사진은 저장소 안 위치만 둔다 (venue_photos.storage_key와 같은 방식)
ALTER TABLE venue_prices
    ADD COLUMN photo_key VARCHAR(300);
