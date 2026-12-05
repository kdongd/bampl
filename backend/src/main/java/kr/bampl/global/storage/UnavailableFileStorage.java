package kr.bampl.global.storage;

import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;

/** 저장소 설정이 없을 때: 서버는 뜨고, 사진을 올리려 할 때만 안내한다 */
class UnavailableFileStorage implements FileStorage {

    @Override
    public void put(String key, byte[] bytes, String contentType) {
        throw new BusinessException(ErrorCode.STORAGE_UNAVAILABLE);
    }

    @Override
    public void delete(String key) {
        // 올린 적이 없으니 지울 것도 없다
    }
}
