package kr.bampl.auth.social;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.global.security.AuthProperties;
import kr.bampl.user.entity.SocialProvider;
import org.springframework.stereotype.Component;

/** 제공자별 SocialClient 모음. 키가 설정되지 않은 제공자는 쓸 수 없다 (503). */
@Component
public class SocialClients {

    private final Map<SocialProvider, SocialClient> clients = new EnumMap<>(SocialProvider.class);
    private final AuthProperties authProperties;

    public SocialClients(List<SocialClient> clients, AuthProperties authProperties) {
        clients.forEach(client -> this.clients.put(client.provider(), client));
        this.authProperties = authProperties;
    }

    public SocialClient get(SocialProvider provider) {
        AuthProperties.Client keys = authProperties.client(provider);
        SocialClient client = clients.get(provider);
        if (client == null || keys == null || !keys.isConfigured()) {
            throw new BusinessException(ErrorCode.SOCIAL_LOGIN_UNAVAILABLE);
        }
        return client;
    }
}
