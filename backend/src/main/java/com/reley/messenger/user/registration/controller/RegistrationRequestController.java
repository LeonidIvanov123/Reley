package com.reley.messenger.user.registration.controller;


import com.reley.messenger.configuration.ReleyProperties;
import com.reley.messenger.user.registration.service.RegistrationRequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.nio.file.AccessDeniedException;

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

    @GetMapping("/admin/registration-requests")
    public Mono<String> registrationRequests(Model model) {

        return releyProperties.currentUserIsSuperAdmin()
                .switchIfEmpty(Mono.error(new AccessDeniedException("Access denied")))
                .flatMap(isSuperAdmin -> {

                    if (!Boolean.TRUE.equals(isSuperAdmin)) {
                        return Mono.error(new AccessDeniedException("Access denied"));
                    }

                    return registrationRequestService.getPendingRequests()
                            .collectList()
                            .doOnNext(requests ->
                                    model.addAttribute("registrationRequests", requests)
                            )
                            .thenReturn("admin/registration-requests");
                });
    }

    @PostMapping("/admin/registration-requests/{id}/approve")
    public Mono<String> approveRegistrationRequest(@PathVariable Long id) {
        return releyProperties.currentUserIsSuperAdmin()
                .switchIfEmpty(Mono.error(new AccessDeniedException("Access denied")))
                .flatMap(isSuperAdmin -> {

                    if (!Boolean.TRUE.equals(isSuperAdmin)) {
                        return Mono.error(new AccessDeniedException("Access denied"));
                    }

                    return registrationRequestService.approveRequest(id);
                })
                .thenReturn("redirect:/admin/registration-requests");
    }

    @PostMapping("/admin/registration-requests/{id}/reject")
    public Mono<String> rejectRegistrationRequest(
            @PathVariable Long id
    ) {
        return releyProperties.currentUserIsSuperAdmin()
                .switchIfEmpty(Mono.error(new AccessDeniedException("Access denied")))
                .flatMap(isSuperAdmin -> {

                    if (!Boolean.TRUE.equals(isSuperAdmin)) {
                        return Mono.error(new AccessDeniedException("Access denied"));
                    }

                    return registrationRequestService.rejectRequest(id);
                })
                .thenReturn("redirect:/admin/registration-requests");
    }

}
