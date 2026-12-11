package com.reley.messenger.user.service;

import com.reley.messenger.user.entity.User;

import java.util.UUID;

public interface TokenService {

    String generateAccessToken(User user, UUID sessionId);

}
