package com.reley.messenger.attachment.service;

import com.reley.messenger.attachment.entity.Attachment;
import com.reley.messenger.attachment.repository.AttachmentRepository;
import com.reley.messenger.file.FileService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import javax.imageio.ImageIO;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class ImagePreviewServiceImpl implements ImagePreviewService {

    private static final int MAX_WIDTH = 250;
    private static final int MAX_HEIGHT = 250;

    private final AttachmentRepository attachmentRepository;
    private final AttachmentService attachmentService;
    private final FileService fileService;

    @Override
    public Mono<Resource> getPreview(UUID attachmentId) {

        return attachmentRepository
                .findById(attachmentId)
                .switchIfEmpty(
                        Mono.error(new ResponseStatusException(HttpStatus.NOT_FOUND, "Attachment not found"))
                )
                .flatMap(attachment -> {

                    if (attachment.getPreviewStorageKey() != null) {
                        return fileService.load(UUID.fromString(attachment.getPreviewStorageKey()));
                    }

                    return attachmentService
                            .load(attachmentId)
                            .flatMap(resource ->
                                    Mono.fromCallable(
                                                    () -> createPreview(resource, attachmentId)
                                            )
                                            .subscribeOn(Schedulers.boundedElastic())
                            )
                            .flatMap(preview -> {

                                UUID previewFileId = UUID.randomUUID();

                                return fileService
                                        .save(previewFileId, preview)
                                        .then(
                                                attachmentRepository
                                                        .updatePreviewStorageKey(attachmentId, previewFileId.toString())
                                        )
                                        .then(
                                                fileService.load(previewFileId)
                                        );
                            });
                });
    }

    private byte[] createPreview(Resource resource, UUID attachmentId) {

        try (InputStream inputStream = resource.getInputStream()) {

            BufferedImage original = ImageIO.read(inputStream);

            if (original == null) {
                throw new ResponseStatusException(
                        HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                        "File is not a supported image"
                );
            }

            int originalWidth = original.getWidth();

            int originalHeight = original.getHeight();

            double scale = Math.min(
                    (double) MAX_WIDTH / originalWidth,
                    (double) MAX_HEIGHT / originalHeight
            );

            scale = Math.min(scale, 1.0);

            int width = Math.max(
                    1,
                    (int) Math.round(
                            originalWidth * scale
                    )
            );

            int height = Math.max(
                    1,
                    (int) Math.round(
                            originalHeight * scale
                    )
            );

            BufferedImage preview =
                    new BufferedImage(
                            width,
                            height,
                            BufferedImage.TYPE_INT_RGB
                    );

            Graphics2D graphics =
                    preview.createGraphics();

            try {
                graphics.setRenderingHint(
                        RenderingHints.KEY_INTERPOLATION,
                        RenderingHints.VALUE_INTERPOLATION_BILINEAR
                );

                graphics.setRenderingHint(
                        RenderingHints.KEY_RENDERING,
                        RenderingHints.VALUE_RENDER_QUALITY
                );

                graphics.setRenderingHint(
                        RenderingHints.KEY_ANTIALIASING,
                        RenderingHints.VALUE_ANTIALIAS_ON
                );

                graphics.drawImage(
                        original,
                        0,
                        0,
                        width,
                        height,
                        null
                );

            } finally {
                graphics.dispose();
            }

            try (ByteArrayOutputStream output =
                         new ByteArrayOutputStream()) {

                if (!ImageIO.write(
                        preview,
                        "jpg",
                        output
                )) {
                    throw new IllegalStateException(
                            "Failed to encode image preview"
                    );
                }

                return output.toByteArray();
            }

        } catch (ResponseStatusException e) {
            throw e;

        } catch (Exception e) {

            log.error(
                    "Failed to generate image preview: attachmentId={}",
                    attachmentId,
                    e
            );

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to generate image preview",
                    e
            );
        }
    }
}