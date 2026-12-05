-- 닉네임. 가입할 때는 비어 있고 MY > 프로필 관리에서 정한다 (다른 회원과 같아도 된다)
ALTER TABLE users ADD COLUMN nickname VARCHAR(12);
