package com.reley.messenger.user.registration.controller;


import com.reley.messenger.configuration.ReleyProperties;
import com.reley.messenger.user.registration.service.RegistrationRequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

@Controller
@RequiredArgsConstructor
public class RegistrationRequestController {

    private final RegistrationRequestService registrationRequestService;
    private final ReleyProperties releyProperties;

    @PostMapping("/register/request")
    public Mono<String> createRequest(ServerWebExchange exchange) {

        if (releyProperties.getIsOpenedRegistration()) {
            return Mono.just("redirect:/register");
        }

        return exchange.getFormData()
                .map(formData -> formData.getFirst("email"))
                .flatMap(registrationRequestService::createRequest)
                .thenReturn("redirect:/register?requestSent=true");
    }
}
