package kr.bampl.user.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.endsWith;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import kr.bampl.auth.service.TokenService;
import kr.bampl.support.IntegrationTest;
import kr.bampl.user.entity.User;
import kr.bampl.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class ProfileImageApiTest {

    /** 테스트 저장소 폴더 (application-test.yml) */
    static final Path FILES = Path.of("build/test-files");

    static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 0x10, 'J', 'F', 'I', 'F'};
    static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0x0D};

    @Autowired
    MockMvc mockMvc;

    @Autowired
    UserRepository userRepository;

    @Autowired
    TokenService tokenService;

    @Test
    void 사진을_올리면_주소가_생기고_바꾸면_예전_파일은_지운다() throws Exception {
        User user = userRepository.save(User.withPassword("photo@bampl.kr", "hash"));
        String token = token(user);

        upload(token, JPEG, "me.jpg")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profileImageUrl").value(
                        matchesPattern("http://127\\.0\\.0\\.1:8187/files/profiles/" + user.getId() + "/[0-9a-f-]{36}\\.jpg")));
        String firstKey = user.getProfileImageKey();
        assertThat(FILES.resolve(firstKey)).exists();

        upload(token, PNG, "me.png")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profileImageUrl").value(endsWith(".png")));
        assertThat(FILES.resolve(firstKey)).doesNotExist();
        assertThat(FILES.resolve(user.getProfileImageKey())).exists();
    }

    @Test
    void 사진을_지우면_기본_이미지로_돌아가고_파일도_지운다() throws Exception {
        User user = userRepository.save(User.withPassword("remove@bampl.kr", "hash"));
        String token = token(user);
        upload(token, JPEG, "me.jpg");
        String key = user.getProfileImageKey();

        mockMvc.perform(delete("/api/me/profile-image").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profileImageUrl").doesNotExist());
        assertThat(FILES.resolve(key)).doesNotExist();
    }

    @Test
    void 탈퇴하면_프로필_사진도_지운다() throws Exception {
        User user = userRepository.save(User.withPassword("leave@bampl.kr", "hash"));
        String token = token(user);
        upload(token, JPEG, "me.jpg");
        String key = user.getProfileImageKey();

        mockMvc.perform(delete("/api/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
        assertThat(user.getProfileImageKey()).isNull();
        assertThat(Files.exists(FILES.resolve(key))).isFalse();
    }

    @Test
    void 사진이_아니면_이름이_jpg여도_거절한다() throws Exception {
        String token = token(userRepository.save(User.withPassword("text@bampl.kr", "hash")));

        upload(token, "<script>".getBytes(), "fake.jpg")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("IMAGE_INVALID"));
    }

    @Test
    void 사진이_5MB를_넘으면_거절한다() throws Exception {
        String token = token(userRepository.save(User.withPassword("big@bampl.kr", "hash")));
        byte[] big = Arrays.copyOf(JPEG, 5 * 1024 * 1024 + 1);

        upload(token, big, "big.jpg")
                .andExpect(status().isPayloadTooLarge())
                .andExpect(jsonPath("$.code").value("IMAGE_TOO_LARGE"));
    }

    @Test
    void 로그인하지_않으면_올릴_수_없다() throws Exception {
        mockMvc.perform(multipart(HttpMethod.PUT, "/api/me/profile-image")
                        .file(new MockMultipartFile("image", "me.jpg", "image/jpeg", JPEG)))
                .andExpect(status().isUnauthorized());
    }

    private ResultActions upload(String token, byte[] bytes, String filename) throws Exception {
        return mockMvc.perform(multipart(HttpMethod.PUT, "/api/me/profile-image")
                .file(new MockMultipartFile("image", filename, "image/jpeg", bytes))
                .header("Authorization", "Bearer " + token));
    }

    private String token(User user) {
        return tokenService.issue(user).accessToken();
    }
}
