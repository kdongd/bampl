package kr.bampl.global;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import kr.bampl.support.TestcontainersConfig;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

/**
 * 웹 빌드의 화면 파일 이름에는 대괄호가 들어간다 (예: [venueId]-….js).
 * 브라우저는 대괄호를 그대로 보내므로, 실제 Tomcat이 이 주소를 받아 주는지 본다 (MockMvc는 Tomcat을 거치지 않는다).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Import(TestcontainersConfig.class)
@TestPropertySource(properties = "bampl.web.dir=src/test/resources/web-sample")
class WebAppBracketPathTest {

    @LocalServerPort
    int port;

    @Test
    void 대괄호가_들어간_화면_파일도_받아온다() throws IOException {
        String response = rawGet("/[venueId]-sample.js");

        assertThat(response).startsWith("HTTP/1.1 200");
        assertThat(response).contains("venue page");
    }

    /** 자바 HTTP 클라이언트는 대괄호를 바꿔 보내므로, 브라우저처럼 주소를 그대로 보낸다 */
    private String rawGet(String path) throws IOException {
        try (Socket socket = new Socket("localhost", port)) {
            OutputStream out = socket.getOutputStream();
            out.write(("GET " + path + " HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n")
                    .getBytes(StandardCharsets.US_ASCII));
            out.flush();
            InputStream in = socket.getInputStream();
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
