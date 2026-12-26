package com.reley.messenger.user.registration.service;

import com.reley.messenger.exception.EmailAlreadyRegisteredException;
import com.reley.messenger.exception.EmailNotVerifiedException;
import com.reley.messenger.user.registration.entity.RegistrationRequest;
import com.reley.messenger.user.registration.repository.RegistrationRequestRepository;
import com.reley.messenger.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class RegistrationRequestServiceImpl implements RegistrationRequestService {

    private final RegistrationRequestRepository registrationRequestRepository;
    private final EmailRegistrationService emailRegistrationService;
    private final UserRepository userRepository;

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    @Override
    public Mono<Void> createRequest(String email) {

        return Mono.defer(() -> {

            String normalizedEmail = normalizeEmail(email);

            if (!EMAIL_PATTERN.matcher(normalizedEmail).matches()) {
                return Mono.error(
                        new EmailNotVerifiedException(email)
                );
            }

            return userRepository
                    .findByEmail(normalizedEmail)
                    .flatMap(user ->
                            Mono.<Void>error(
                                    new EmailAlreadyRegisteredException(
                                            normalizedEmail,
                                            "Пользователь с таким email уже зарегистрирован."
                                    )
                            )
                    )
                    .switchIfEmpty(
                            registrationRequestRepository
                                    .existsByEmailIgnoreCaseAndStatus(
                                            normalizedEmail,
                                            RegistrationRequest.STATUS_PENDING
                                    )
                                    .flatMap(exists -> {

                                        if (exists) {
                                            return Mono.error(
                                                    new EmailAlreadyRegisteredException(
                                                            normalizedEmail,
                                                            "Запрос на регистрацию уже был отправлен. Ожидайте одобрения администратором."
                                                    )
                                            );
                                        }

                                        RegistrationRequest request =
                                                RegistrationRequest.builder()
                                                        .email(normalizedEmail)
                                                        .status(RegistrationRequest.STATUS_PENDING)
                                                        .createdAt(OffsetDateTime.now())
                                                        .build();

                                        return registrationRequestRepository
                                                .save(request)
                                                .then()
                                                .onErrorMap(
                                                        DataIntegrityViolationException.class,
                                                        error ->
                                                                new EmailAlreadyRegisteredException(
                                                                        normalizedEmail,
                                                                        "Запрос на регистрацию уже был отправлен. Ожидайте одобрения администратора."
                                                                )
                                                );
                                    })
                    );
        });
    }

    @Override
    public Mono<Void> approveRequest(Long id) {

        return registrationRequestRepository.findById(id)
                .switchIfEmpty(Mono.error(
                        new IllegalArgumentException(
                                "Registration request not found"
                        )
                ))
                .flatMap(request -> {

                    if (!RegistrationRequest.STATUS_PENDING.equals(request.getStatus())) {
                        return Mono.error(
                                new IllegalStateException("Registration request is not pending")
                        );
                    }

                    return emailRegistrationService
                            .sendVerificationCode(request.getEmail())
                            .then(registrationRequestRepository.delete(request));
                });
    }

    @Override
    public Mono<Void> rejectRequest(Long id) {
        return registrationRequestRepository.findById(id)
                .switchIfEmpty(Mono.error(
                        new IllegalArgumentException("Registration request not found")
                ))
                .flatMap(request -> {

                    if (!RegistrationRequest.STATUS_PENDING.equals(request.getStatus())) {
                        return Mono.error(
                                new IllegalStateException("Registration request is not pending")
                        );
                    }

                    return registrationRequestRepository.deleteById(request.getId());
                })
                .then();
    }

    @Override
    public Flux<RegistrationRequest> getPendingRequests() {
        return registrationRequestRepository
                .findAllByStatusOrderByCreatedAtDesc(RegistrationRequest.STATUS_PENDING);
    }

    @Override
    public Mono<Long> countPendingRequests() {
        return registrationRequestRepository.countByStatus(
                RegistrationRequest.STATUS_PENDING
        );
    }

    private String normalizeEmail(String email) {

        if (email == null) {
            throw new EmailNotVerifiedException(email);
        }

        return email.trim().toLowerCase(Locale.ROOT);
    }
}
