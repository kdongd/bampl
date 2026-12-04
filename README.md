# 밤플

서울의 클럽·라운지바·칵테일바·혼술바를 사진, 분위기, 가격, 영업시간으로 비교하고
친구에게 링크 하나로 공유하는 서비스입니다.

## 기술 스택

| 구분 | 사용 기술 |
|---|---|
| Backend | Java 21, Spring Boot 3.5, Spring Data JPA, PostgreSQL 17, Flyway |
| Frontend | Expo (React Native), TypeScript, Expo Router, TanStack Query |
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
> 운영 서버에는 `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `STORAGE_PUBLIC_URL`(사진 저장소 주소) 환경 변수가 필요합니다.
> 로컬 DB에는 화면 확인용 예시 매장 5곳이 자동으로 들어갑니다 (`db/local`, 로컬에서만).

## 로컬 실행 (앱)

백엔드(DB + 서버)를 먼저 켠 뒤, 맥과 폰을 **같은 와이파이**에 연결합니다.

1. 개발 서버를 실행합니다.

   ```bash
   cd mobile
   npm install
   npx expo start
   ```

2. 폰에서 엽니다.

   | 폰 | 여는 방법 |
   |---|---|
   | 안드로이드 | Expo Go 앱 설치 → 터미널의 QR 코드 스캔 |
   | 아이폰 | 터미널에서 `w`를 눌러 웹을 켜고, Safari로 `http://<맥 IP>:8081` 접속 |

   맥 IP는 `ipconfig getifaddr en0`으로 확인합니다.

   > 앱은 개발 서버 주소로 `/api` 요청을 보내고, 개발 서버가 이를 백엔드(8187)로 넘깁니다.
   > 그래서 폰에서 서버 주소를 따로 설정할 필요가 없습니다.

3. 지도 탭을 보려면 네이버 지도 키를 넣습니다. (없어도 나머지 화면은 동작합니다)

   ```bash
   cp .env.example .env   # EXPO_PUBLIC_NAVER_MAP_CLIENT_ID 값을 채운다
   ```

   - 네이버 클라우드 플랫폼 > Maps > Application에서 **Dynamic Map**을 켜고 Client ID를 받습니다.
   - Web 서비스 URL에 `http://localhost:8081`과 `http://<맥 IP>:8081`을 등록합니다.
   - `.env`를 고친 뒤에는 개발 서버를 다시 켭니다.

4. 검사를 실행합니다. (PR마다 CI에서도 같은 검사를 돌립니다)

   ```bash
   npm run check   # 타입 검사 · 린트 · 테스트
   ```

## 문서

- [코드 규칙](docs/CONVENTION.md)
