package com.reley.messenger.user.controller.rest;

import com.reley.messenger.configuration.AppVersion;
import com.reley.messenger.configuration.ReleyProperties;
import com.reley.messenger.dialog.dto.DialogListItem;
import com.reley.messenger.dialog.service.DialogService;
import com.reley.messenger.exception.RestApiController;
import com.reley.messenger.tg.service.TgAuthService;
import com.reley.messenger.user.dto.CurrentUserInfo;
import com.reley.messenger.user.registration.service.RegistrationRequestService;
import com.reley.messenger.user.service.HydrateUserInfoApi;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Optional;

@RestApiController
@RequestMapping("/rest-api/home")
@RequiredArgsConstructor
public class HomeRestController {

    private final HydrateUserInfoApi userServiceInfo;
    private final DialogService dialogService;
    private final AppVersion appVersion;
    private final Optional<TgAuthService> tgAuthService;
    private final ReleyProperties releyProperties;
    private final RegistrationRequestService registrationRequestService;

    @GetMapping
    public Mono<HomeResponse> getHome() {

        return userServiceInfo.getCurrentUser()
                .flatMap(user -> {

                    Mono<Boolean> telegramConnected =
                            tgAuthService
                                    .map(TgAuthService::isAuthCurrentUser)
                                    .orElseGet(() -> Mono.just(false))
                                    .defaultIfEmpty(false);

                    Mono<Long> pendingRegistrationRequestsCount =
                            releyProperties.currentUserIsSuperAdmin()
                                    .defaultIfEmpty(false)
                                    .flatMap(isSuperAdmin -> {

                                        if (!Boolean.TRUE.equals(isSuperAdmin)) {
                                            return Mono.just(0L);
                                        }

                                        return registrationRequestService
                                                .countPendingRequests()
                                                .defaultIfEmpty(0L);
                                    });

                    Mono<List<DialogListItem>> dialogs =
                            dialogService.getMyDialogs()
                                    .collectList();

                    return Mono.zip(
                                    telegramConnected,
                                    pendingRegistrationRequestsCount,
                                    dialogs
                            )
                            .map(tuple -> new HomeResponse(
                                    user,
                                    appVersion.getVersion(),
                                    tuple.getT1(),
                                    tuple.getT2(),
                                    tuple.getT3()
                            ));
                });
    }

    public record HomeResponse(
            CurrentUserInfo user,
            String appVersion,
            Boolean telegramConnected,
            Long pendingRegistrationRequestsCount,
            List<DialogListItem> dialogs
    ) {
    }
}