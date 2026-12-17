package com.reley.messenger.user.service;

import com.reley.messenger.configuration.HydrateAuthorityInfoApi;
import com.reley.messenger.user.dto.CurrentUserInfo;
import reactor.core.publisher.Mono;

public interface HydrateUserInfoApi extends HydrateAuthorityInfoApi {

    Mono<CurrentUserInfo> getCurrentUser();

}
