-- 프로필 사진의 저장 위치 (예: profiles/12/3f2a….jpg). 올리지 않았으면 NULL
ALTER TABLE users ADD COLUMN profile_image_key VARCHAR(300);
