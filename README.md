# 밤플

서울의 클럽·라운지바·칵테일바·혼술바를 사진, 분위기, 가격, 영업시간으로 비교하고
친구에게 링크 하나로 공유하는 서비스입니다.

## 기술 스택

| 구분 | 사용 기술 |
|---|---|
| Backend | Java 21, Spring Boot 3.5, Spring Data JPA, PostgreSQL 17, Flyway |
| Frontend | Expo (React Native) |
| Infra | Docker, AWS Lightsail |

## 로컬 실행 (백엔드)

1. DB를 실행합니다.

   ```bash
   cd backend
   docker compose up -d --wait
   ```

2. 서버를 실행합니다.

   ```bash
   ./gradlew bootRun
   ```

   - API: http://localhost:8187
   - Swagger: http://localhost:8187/swagger-ui.html

3. 테스트를 실행합니다. (Docker가 켜져 있어야 합니다)

   ```bash
   ./gradlew test
   ```

> 로컬은 `application-local.yml`, 운영은 `application-prod.yml`을 씁니다.
> 운영 서버에는 `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` 환경 변수가 필요합니다.

## 문서

- [코드 규칙](docs/CONVENTION.md)
