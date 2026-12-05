package kr.bampl.global.storage;

/**
 * 사진 파일을 저장소에 올리고 지운다. 위치(key)는 StorageUrls로 주소가 된다.
 * 로컬은 폴더, 운영은 R2에 둔다 (StorageConfig).
 */
public interface FileStorage {

    void put(String key, byte[] bytes, String contentType);

    /** 없는 파일이어도 오류를 내지 않는다 */
    void delete(String key);
}
