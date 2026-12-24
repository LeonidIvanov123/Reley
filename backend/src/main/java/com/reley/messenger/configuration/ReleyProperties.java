package com.reley.messenger.configuration;

import com.reley.messenger.user.dto.CurrentUserInfo;
import com.reley.messenger.user.service.HydrateUserInfoApi;
import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

@Data
@Component
@ConfigurationProperties(prefix = "reley")
public class ReleyProperties {

    private final HydrateUserInfoApi userInfoApi;

    private String superAdminEmail;

    private Boolean isOpenedRegistration;

    public Mono<Boolean> currentUserIsSuperAdmin() {
        return userInfoApi.getCurrentUser()
                .map(CurrentUserInfo::email)
                .map(email -> email.equalsIgnoreCase(superAdminEmail))
                .defaultIfEmpty(false);
    }

}