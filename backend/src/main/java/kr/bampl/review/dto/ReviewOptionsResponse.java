package kr.bampl.review.dto;

import java.util.Arrays;
import java.util.List;
import kr.bampl.review.entity.ReviewQuestion;
import kr.bampl.review.entity.ReviewTag;

/** 리뷰 쓰기 화면에 보여 줄 태그 묶음 · 선택 질문. 글자는 서버 한 곳에서 정한다 */
public record ReviewOptionsResponse(int maxTags, List<TagGroup> tagGroups, List<Question> questions) {

    public record Option(String value, String label) {
    }

    public record TagGroup(String value, String label, List<Option> tags) {
    }

    public record Question(String value, String label, List<Option> answers) {
    }

    public static ReviewOptionsResponse create(int maxTags) {
        List<TagGroup> groups = Arrays.stream(ReviewTag.Group.values())
                .map(group -> new TagGroup(group.name(), group.getLabel(), Arrays.stream(ReviewTag.values())
                        .filter(tag -> tag.getGroup() == group)
                        .map(tag -> new Option(tag.name(), tag.getLabel()))
                        .toList()))
                .toList();
        List<Question> questions = Arrays.stream(ReviewQuestion.values())
                .map(question -> new Question(question.name(), question.getLabel(), question.getAnswerList().stream()
                        .map(answer -> new Option(answer.name(), answer.getLabel()))
                        .toList()))
                .toList();
        return new ReviewOptionsResponse(maxTags, groups, questions);
    }
}
