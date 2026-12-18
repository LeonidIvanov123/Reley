package com.reley.messenger.configuration;

import com.reley.messenger.bot.security.BotPrincipal;
import com.reley.messenger.bot.security.HydrateBotInfoApi;
import com.reley.messenger.user.service.HydrateUserInfoApi;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
@RequiredArgsConstructor
public class HydrateAuthorityInfo implements HydrateAuthorityInfoApi {

    private final HydrateUserInfoApi hydrateUserInfo;
    private final HydrateBotInfoApi hydrateBotInfo;

    @Override
    public Mono<Long> getCurrentUserId() {

        return ReactiveSecurityContextHolder
                .getContext()
                .flatMap(context -> {

                    Object principal =
                            context.getAuthentication()
                                    .getPrincipal();

                    if (principal instanceof BotPrincipal) {
                        return hydrateBotInfo.getCurrentUserId();
                    }

                    return hydrateUserInfo.getCurrentUserId();
                });
    }

    @Override
    public Mono<String> getCurrentName() {

        return ReactiveSecurityContextHolder
                .getContext()
                .flatMap(context -> {

                    Object principal =
                            context.getAuthentication()
                                    .getPrincipal();

                    if (principal instanceof BotPrincipal) {
                        return hydrateBotInfo.getCurrentName();
                    }

                    return hydrateUserInfo.getCurrentName();
                });
    }
}
