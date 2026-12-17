package com.reley.messenger.configuration;

import reactor.core.publisher.Mono;

public interface HydrateAuthorityInfoApi {

    Mono<Long> getCurrentUserId();

    Mono<String> getCurrentName();

    Mono<String> getCurrentEmail();
}
