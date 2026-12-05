package kr.bampl.review.entity;

import java.util.Arrays;
import java.util.List;
import kr.bampl.global.i18n.Language;
import lombok.Getter;
import lombok.RequiredArgsConstructor;

/** 리뷰 선택 질문 4개와 답. 안 눌러도 리뷰를 쓸 수 있다. */
@Getter
@RequiredArgsConstructor
public enum ReviewQuestion {

    WAIT_TIME("대기 시간", "Wait time", WaitTime.values()),
    COMPANION("누구와", "Who with", Companion.values()),
    PURPOSE("방문 목적", "Purpose of visit", Purpose.values()),
    RESERVATION("예약 여부", "Reservation", Reservation.values());

    private final String korean;
    private final String english;
    private final Answer[] answers;

    /** 요청 언어(Accept-Language)에 맞춘 질문 */
    public String getLabel() {
        return Language.pick(korean, english);
    }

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
        NONE("바로 입장", "No wait"),
        MIN_10("10분 정도", "About 10 min"),
        MIN_30("30분 정도", "About 30 min"),
        HOUR_PLUS("1시간 이상", "1 hour or more");

        private final String korean;
        private final String english;

        @Override
        public String getLabel() {
            return Language.pick(korean, english);
        }
    }

    @Getter
    @RequiredArgsConstructor
    public enum Companion implements Answer {
        PARTNER("연인", "Partner"),
        FRIEND("친구", "Friends"),
        COWORKER("동료", "Coworkers"),
        ALONE("혼자", "Alone");

        private final String korean;
        private final String english;

        @Override
        public String getLabel() {
            return Language.pick(korean, english);
        }
    }

    @Getter
    @RequiredArgsConstructor
    public enum Purpose implements Answer {
        DATE("데이트", "Date"),
        HANGOUT("친목", "Hanging out"),
        ANNIVERSARY("기념일", "Anniversary"),
        TEAM_DINNER("회식", "Work dinner");

        private final String korean;
        private final String english;

        @Override
        public String getLabel() {
            return Language.pick(korean, english);
        }
    }

    @Getter
    @RequiredArgsConstructor
    public enum Reservation implements Answer {
        WALK_IN("예약 없이", "Walk-in"),
        RESERVED("예약 후", "Reserved");

        private final String korean;
        private final String english;

        @Override
        public String getLabel() {
            return Language.pick(korean, english);
        }
    }
}
