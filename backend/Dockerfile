# 운영 서버 이미지. 이 폴더에서 빌드하기 전에 두 가지를 먼저 만든다
# - ./gradlew bootJar → build/libs/bampl.jar
# - mobile 폴더에서 npx expo export --platform web --output-dir ../backend/build/web → 앱의 웹 버전
FROM eclipse-temurin:21-jre

# 서버 증빙 파일의 한글 렌더링에 쓰는 글꼴
RUN apt-get update && apt-get install -y --no-install-recommends fonts-nanum fontconfig && apt-get clean

WORKDIR /app
COPY build/libs/bampl.jar app.jar

# 앱의 웹 버전. 서버가 https://bampl.kr 첫 화면으로 보여 준다 (WebAppConfig)
COPY build/web web
ENV BAMPL_WEB_DIR=/app/web

# 관리자 권한 없이 실행한다
USER 10001:10001

ENV SPRING_PROFILES_ACTIVE=prod
EXPOSE 8187

# 컨테이너 메모리의 75%까지 자바가 쓰게 한다 (Lightsail Micro 1GB 기준 약 750MB)
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
