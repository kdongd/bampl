package kr.bampl.review.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 리뷰 태그 31개. 화면 글자와 묶음을 여기 한 곳에 둔다 — 태그를 더해도 DB는 바꾸지 않는다.
 * 그 매장을 리뷰한 사람의 30% 이상 + 3명 이상이 누르면 매장 특징이 된다.
 */
@Getter
@RequiredArgsConstructor
public enum ReviewTag {

    // 술 · 음식 · 가격
    DRINKS_VARIED(Group.FOOD, "술이 다양해요"),
    DRINKS_TASTY(Group.FOOD, "음료가 맛있어요"),
    FOOD_TASTY(Group.FOOD, "음식이 맛있어요"),
    GOOD_BASIC_SNACKS(Group.FOOD, "기본 안주가 좋아요"),
    SPECIAL_MENU(Group.FOOD, "특별한 메뉴가 있어요"),
    RICH_MENU(Group.FOOD, "메뉴 구성이 알차요"),
    GOOD_VALUE(Group.FOOD, "가성비가 좋아요"),
    WORTH_THE_PRICE(Group.FOOD, "비싼 만큼 가치있어요"),

    // 분위기
    GOOD_ALONE(Group.MOOD, "혼술하기 좋아요"),
    GOOD_TO_TALK(Group.MOOD, "대화하기 좋아요"),
    MUSIC_GOOD(Group.MOOD, "음악이 좋아요"),
    GOOD_TO_DANCE(Group.MOOD, "춤추기 좋아요"),
    DJ_GOOD(Group.MOOD, "DJ가 좋아요"),
    EXCITING(Group.MOOD, "분위기가 신나요"),
    CALM(Group.MOOD, "차분한 분위기예요"),
    COZY(Group.MOOD, "아늑해요"),
    STYLISH_INTERIOR(Group.MOOD, "인테리어가 멋져요"),
    UNIQUE_CONCEPT(Group.MOOD, "컨셉이 독특해요"),
    PHOTOGENIC(Group.MOOD, "사진이 잘 나와요"),
    GOOD_VIEW(Group.MOOD, "뷰가 좋아요"),
    NICE_OUTDOOR(Group.MOOD, "야외공간이 멋져요"),
    SPACIOUS(Group.MOOD, "매장이 넓어요"),
    GOOD_FOR_GROUPS(Group.MOOD, "단체모임 하기 좋아요"),

    // 기타
    KIND(Group.ETC, "친절해요"),
    CLEAN(Group.ETC, "매장이 청결해요"),
    CLEAN_RESTROOM(Group.ETC, "화장실이 깨끗해요"),
    COMFORTABLE_SEATS(Group.ETC, "좌석이 편해요"),
    WELL_VENTILATED(Group.ETC, "환기가 잘 돼요"),
    GOOD_PRIVATE_ROOMS(Group.ETC, "룸이 잘 되어있어요"),
    SPECIAL_DAY(Group.ETC, "특별한 날 가기 좋아요"),
    GOOD_TO_STAY_LONG(Group.ETC, "오래 머무르기 좋아요");

    private final Group group;
    private final String label;

    @Getter
    @RequiredArgsConstructor
    public enum Group {
        FOOD("술 · 음식 · 가격"),
        MOOD("분위기"),
        ETC("기타");

        private final String label;
    }
}
