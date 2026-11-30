package com.reley.messenger.attachment.service;

import org.springframework.core.io.Resource;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface ImagePreviewService {

    Mono<Resource> getPreview(UUID attachmentId);

}
