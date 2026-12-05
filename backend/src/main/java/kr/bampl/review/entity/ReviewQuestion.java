package kr.bampl.review.entity;

import java.util.Arrays;
import java.util.List;
import lombok.Getter;
import lombok.RequiredArgsConstructor;

/** 리뷰 선택 질문 4개와 답. 안 눌러도 리뷰를 쓸 수 있다. */
@Getter
@RequiredArgsConstructor
public enum ReviewQuestion {

    WAIT_TIME("대기 시간", WaitTime.values()),
    COMPANION("누구와", Companion.values()),
    PURPOSE("방문 목적", Purpose.values()),
    RESERVATION("예약 여부", Reservation.values());

    private final String label;
    private final Answer[] answers;

    public List<Answer> getAnswerList() {
        return Arrays.asList(answers);
    }

    /** 질문의 답 하나 */
    public interface Answer {
        String name();

        String getLabel();
    }

    @Getter
    @RequiredArgsConstructor
    public enum WaitTime implements Answer {
        NONE("바로 입장"), MIN_10("10분 정도"), MIN_30("30분 정도"), HOUR_PLUS("1시간 이상");

        private final String label;
    }

    @Getter
    @RequiredArgsConstructor
    public enum Companion implements Answer {
        PARTNER("연인"), FRIEND("친구"), COWORKER("동료"), ALONE("혼자");

        private final String label;
    }

    @Getter
    @RequiredArgsConstructor
    public enum Purpose implements Answer {
        DATE("데이트"), HANGOUT("친목"), ANNIVERSARY("기념일"), TEAM_DINNER("회식");

        private final String label;
    }

    @Getter
    @RequiredArgsConstructor
    public enum Reservation implements Answer {
        WALK_IN("예약 없이"), RESERVED("예약 후");

        private final String label;
    }
}
