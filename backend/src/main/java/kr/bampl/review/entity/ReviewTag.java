package kr.bampl.review.entity;

import kr.bampl.global.i18n.Language;
import kr.bampl.global.i18n.Language;
import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 리뷰 태그 31개. 화면 글자와 묶음을 여기 한 곳에 둔다 — 태그를 더해도 DB는 바꾸지 않는다.
 * 영어 이름은 매장 상세 이름 옆에 다 보이도록 14자 이내로 짓는다.
 * 그 매장을 리뷰한 사람의 30% 이상 + 3명 이상이 누르면 매장 특징이 된다.
 */
@Getter
@RequiredArgsConstructor
public enum ReviewTag {

    // 술 · 음식 · 가격
    DRINKS_VARIED(Group.FOOD, "술이 다양해요", "Many drinks"),
    DRINKS_TASTY(Group.FOOD, "음료가 맛있어요", "Great drinks"),
    FOOD_TASTY(Group.FOOD, "음식이 맛있어요", "Tasty food"),
    GOOD_BASIC_SNACKS(Group.FOOD, "기본 안주가 좋아요", "Free snacks"),
    SPECIAL_MENU(Group.FOOD, "특별한 메뉴가 있어요", "Unique menu"),
    RICH_MENU(Group.FOOD, "메뉴 구성이 알차요", "Solid menu"),
    GOOD_VALUE(Group.FOOD, "가성비가 좋아요", "Good value"),
    WORTH_THE_PRICE(Group.FOOD, "비싼 만큼 가치있어요", "Worth it"),

    // 분위기
    GOOD_ALONE(Group.MOOD, "혼술하기 좋아요", "Solo-friendly"),
    GOOD_TO_TALK(Group.MOOD, "대화하기 좋아요", "Easy to talk"),
    MUSIC_GOOD(Group.MOOD, "음악이 좋아요", "Great music"),
    GOOD_TO_DANCE(Group.MOOD, "춤추기 좋아요", "Danceable"),
    DJ_GOOD(Group.MOOD, "DJ가 좋아요", "Great DJ"),
    EXCITING(Group.MOOD, "분위기가 신나요", "Lively vibe"),
    CALM(Group.MOOD, "차분한 분위기예요", "Calm vibe"),
    COZY(Group.MOOD, "아늑해요", "Cozy"),
    STYLISH_INTERIOR(Group.MOOD, "인테리어가 멋져요", "Stylish decor"),
    UNIQUE_CONCEPT(Group.MOOD, "컨셉이 독특해요", "Fun concept"),
    PHOTOGENIC(Group.MOOD, "사진이 잘 나와요", "Photogenic"),
    GOOD_VIEW(Group.MOOD, "뷰가 좋아요", "Great view"),
    NICE_OUTDOOR(Group.MOOD, "야외공간이 멋져요", "Nice outdoors"),
    SPACIOUS(Group.MOOD, "매장이 넓어요", "Spacious"),
    GOOD_FOR_GROUPS(Group.MOOD, "단체모임 하기 좋아요", "Group-friendly"),

    // 기타
    KIND(Group.ETC, "친절해요", "Friendly staff"),
    CLEAN(Group.ETC, "매장이 청결해요", "Clean"),
    CLEAN_RESTROOM(Group.ETC, "화장실이 깨끗해요", "Clean toilets"),
    COMFORTABLE_SEATS(Group.ETC, "좌석이 편해요", "Comfy seats"),
    WELL_VENTILATED(Group.ETC, "환기가 잘 돼요", "Good airflow"),
    GOOD_PRIVATE_ROOMS(Group.ETC, "룸이 잘 되어있어요", "Private rooms"),
    SPECIAL_DAY(Group.ETC, "특별한 날 가기 좋아요", "Special days"),
    GOOD_TO_STAY_LONG(Group.ETC, "오래 머무르기 좋아요", "Stay a while");

    private final Group group;
    private final String korean;
    private final String english;

    /** 요청 언어(Accept-Language)에 맞춘 이름 */
    public String getLabel() {
        return Language.pick(korean, english);
    }

    @Getter
    @RequiredArgsConstructor
    public enum Group {
        FOOD("술 · 음식 · 가격", "Drinks · Food · Price"),
        MOOD("분위기", "Vibe"),
        ETC("기타", "Other");

        private final String korean;
        private final String english;

        public String getLabel() {
            return Language.pick(korean, english);
        }
    }
}
