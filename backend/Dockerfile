# 운영 서버 이미지. 먼저 ./gradlew bootJar로 build/libs/bampl.jar를 만든 뒤 이 폴더에서 빌드한다
FROM eclipse-temurin:21-jre

WORKDIR /app
COPY build/libs/bampl.jar app.jar

# 관리자 권한 없이 실행한다
USER 10001:10001

ENV SPRING_PROFILES_ACTIVE=prod
EXPOSE 8187

# 컨테이너 메모리의 75%까지 자바가 쓰게 한다 (Lightsail Micro 1GB 기준 약 750MB)
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
