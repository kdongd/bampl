# <img src="https://api.iconify.design/lucide/book-marked.svg?color=%239B795F" width="28" height="28" alt="" /> 코드 규칙

밤플 백엔드를 짤 때 지키는 규칙입니다. 새 기능은 `venue` 패키지를 본보기로 삼습니다.

## <img src="https://api.iconify.design/lucide/folder-tree.svg?color=%23688B85" width="20" height="20" alt="" /> 패키지 구조

기능별로 폴더를 나누고, 그 안을 계층별로 나눕니다.

```
kr.bampl
├── global          여러 기능이 같이 쓰는 것
│   ├── config      설정 (JPA Auditing, Clock)
│   ├── entity      공통 엔티티 (BaseTimeEntity, 변환기)
│   └── exception   에러 코드·응답·전역 처리
└── venue           매장 기능
    ├── controller  요청을 받고 응답을 돌려준다
    ├── service     규칙을 처리하고 트랜잭션을 연다
    ├── repository  DB 조회
    ├── entity      테이블과 짝이 되는 객체
    └── dto         요청·응답 모양
```

- **요청 흐름**　`Controller` → `Service` → `Repository` (거꾸로 부르지 않는다)
- **엔티티는 밖으로 내보내지 않는다**　컨트롤러는 항상 DTO를 돌려준다

## <img src="https://api.iconify.design/lucide/tag.svg?color=%23688B85" width="20" height="20" alt="" /> 이름 짓기

| 대상 | 규칙 | 예시 |
|---|---|---|
| 엔티티 | 단수 | `Venue`, `VenuePrice` |
| 테이블 | 복수, 스네이크 | `venues`, `venue_prices` |
| 요청 DTO | `~Request`, 검색 조건은 `~Condition` | `VenueSearchCondition` |
| 응답 DTO | `~Response` | `VenueDetailResponse` |
| 서비스 조회 | `get~` (없으면 예외) | `getVenue()` |
| 리포지토리 필드 | 타입 이름 그대로 | `venueRepository` |
| 테스트 | 한글로 무엇을 확인하는지 | `작성_중인_매장은_없는_매장처럼_404()` |

## <img src="https://api.iconify.design/lucide/box.svg?color=%23688B85" width="20" height="20" alt="" /> 엔티티

- **setter를 만들지 않는다**　값은 `publish()`, `addPrice()`처럼 의미 있는 메서드로만 바꾼다
- **생성은 정적 메서드로**　`Venue.create(...)`, `VenuePrice.fixed(...)` — 처음 상태를 엔티티가 정한다
- **기본 생성자는 `PROTECTED`**　JPA만 쓰고, 코드에서는 위 메서드를 쓴다
- **연관관계는 `LAZY`**　필요한 것만 그때 읽는다
- **시간은 `Instant`, 날짜는 `LocalDate`**　"오늘"은 주입받은 `Clock`으로 계산한다 (테스트에서 날짜 고정)

## <img src="https://api.iconify.design/lucide/database.svg?color=%23688B85" width="20" height="20" alt="" /> DB와 조회

- **테이블은 Flyway가 만든다**　`db/migration/V{번호}__{설명}.sql`, JPA는 검사만 (`ddl-auto: validate`)
- **한 번 적용된 마이그레이션은 고치지 않는다**　바꿀 게 있으면 다음 번호로 새 파일을 만든다
- **간단한 조회**　메서드 이름 (`findByIdAndStatus`)
- **조건이 정해진 조회**　`@Query` JPQL
- **조건이 붙었다 빠졌다 하는 검색**　`Specification` (`VenueSpecifications`)
- **목록에서 연관 데이터**　`default_batch_fetch_size`로 묶어서 읽는다 (N+1 방지)

## <img src="https://api.iconify.design/lucide/shield-alert.svg?color=%23B75478" width="20" height="20" alt="" /> 예외 처리

- **에러 종류는 `ErrorCode` 한 곳에 모은다**　HTTP 상태와 메시지를 같이 적는다
- **규칙 위반은 `BusinessException(ErrorCode)`을 던진다**
- **응답 모양은 하나**　`GlobalExceptionHandler`가 모두 `ErrorResponse`로 바꾼다

```json
{
  "code": "VENUE_NOT_FOUND",
  "message": "매장을 찾을 수 없습니다.",
  "errors": []
}
```

## <img src="https://api.iconify.design/lucide/flask-conical.svg?color=%23B75478" width="20" height="20" alt="" /> 테스트

- **`@IntegrationTest`**　서버 전체를 띄우고 Testcontainers의 PostgreSQL 17에 연결, 끝나면 롤백
- **API는 MockMvc로 확인**　상태 코드와 응답 값을 함께 본다
- **실행**　`cd backend && ./gradlew test` (Docker 실행 중이어야 함)
- **PR을 올리면 GitHub Actions가 전부 다시 돌린다**

## <img src="https://api.iconify.design/lucide/git-branch.svg?color=%239B795F" width="20" height="20" alt="" /> Git

- **이슈 1개 = PR 1개**　너무 크면 PR만 `1/2`, `2/2`로 나눈다
- **브랜치**　`종류/이슈번호-영어-단어` (소문자) — `feat/1-backend-foundation`
- **커밋·PR 제목**　`[종류] 한글` — `[Feat] 매장 목록 검색 API`
- **종류**　`Feat` · `Fix` · `Refactor` · `Test` · `Docs` · `Chore`
- **머지**　Create a merge commit (커밋 기록을 그대로 남긴다)
