package kr.bampl.neighborhood.service;

import java.util.Arrays;
import java.util.List;
import java.util.regex.Pattern;
import kr.bampl.neighborhood.entity.Neighborhood;
import kr.bampl.neighborhood.entity.NeighborhoodDong;
import kr.bampl.neighborhood.repository.NeighborhoodDongRepository;
import kr.bampl.neighborhood.repository.NeighborhoodRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 매장 주소로 동네를 정한다. 주소 → 동네 배정은 이 클래스에서만 한다.
 *
 * <p>주소 안의 법정동(예: 성수동2가)을 찾는다. 지번 주소에는 법정동이 그대로 들어 있고,
 * 도로명 주소도 끝 괄호에 법정동을 붙여 쓴다 — "서울 성동구 연무장길 10 (성수동2가)".
 * 목록에 없는 법정동이면 '그 외 서울'.
 */
@Component
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NeighborhoodResolver {

    /** 한글·숫자가 아닌 글자(공백, 괄호, 쉼표 등)로 주소를 낱말로 나눈다. */
    private static final Pattern SEPARATOR = Pattern.compile("[^가-힣0-9]+");

    private final NeighborhoodDongRepository neighborhoodDongRepository;
    private final NeighborhoodRepository neighborhoodRepository;

    public Neighborhood resolve(String address) {
        List<String> words = Arrays.stream(SEPARATOR.split(address))
                .filter(word -> !word.isEmpty())
                .toList();

        return neighborhoodDongRepository.findByDongNameIn(words).stream()
                .findFirst()
                .map(NeighborhoodDong::getNeighborhood)
                .orElseGet(this::otherSeoul);
    }

    private Neighborhood otherSeoul() {
        return neighborhoodRepository.findByName(Neighborhood.OTHER_SEOUL)
                .orElseThrow(() -> new IllegalStateException("'그 외 서울' 동네가 없습니다. 마이그레이션을 확인하세요."));
    }
}
