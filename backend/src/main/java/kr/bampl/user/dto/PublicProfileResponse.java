package kr.bampl.user.dto;

/**
 * 공개 프로필: 공유 링크로 누구나 볼 수 있는 정보만 담는다.
 * 이메일 · 로그인 수단 · 저장 목록 · 리뷰 내용은 넣지 않는다 (리뷰는 익명 집계라 사람과 묶지 않는다).
 *
 * @param nickname        닉네임 (정하지 않았으면 null)
 * @param profileImageUrl 프로필 사진 주소 (없으면 null)
 * @param joinedMonth     가입한 달 (예: "2026-12")
 * @param reviewCount     작성한 리뷰 수
 * @param saveCount       저장한 매장 수
 */
public record PublicProfileResponse(Long id, String nickname, String profileImageUrl, String joinedMonth,
                                    long reviewCount, long saveCount) {
}
