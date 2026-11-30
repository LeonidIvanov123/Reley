package com.reley.messenger.attachment.controller;

import com.reley.messenger.attachment.dto.AttachmentResponse;
import com.reley.messenger.attachment.service.AttachmentService;
import com.reley.messenger.attachment.service.ImagePreviewService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

@Controller
@RequiredArgsConstructor
public class AttachmentController {

    private final AttachmentService attachmentService;
    private final ImagePreviewService imagePreviewService;

    @PostMapping(
            value = "/api/attachments",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @ResponseBody
    public Mono<AttachmentResponse> upload(@RequestPart("file") FilePart file) {
        return attachmentService.upload(file);
    }

    @GetMapping("/api/attachments/{id}/download")
    @ResponseBody
    public Mono<ResponseEntity<Resource>> download(@PathVariable UUID id) {
        return attachmentService.findById(id)
                .flatMap(attachment ->
                        attachmentService.load(id)
                                .map(resource -> {

                                    ResponseEntity.BodyBuilder builder =
                                            ResponseEntity.ok()
                                                    .contentType(MediaType.parseMediaType(attachment.contentType()))
                                                    .header(
                                                            HttpHeaders.CONTENT_DISPOSITION,
                                                            ContentDisposition.attachment()
                                                                    .filename(attachment.fileName(), StandardCharsets.UTF_8)
                                                                    .build().toString());

                                    if (attachment.size() >= 0) {
                                        builder.contentLength(
                                                attachment.size()
                                        );
                                    }

                                    return builder.body(resource);
                                })
                );
    }

    @PostMapping("/api/attachments/{id}/copy")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> copyToMyFiles(@PathVariable UUID id
    ) {
        return attachmentService
                .saveToMyFiles(id)
                .then();
    }

    @DeleteMapping("/api/attachments/{id}")
    @ResponseBody
    public Mono<Void> delete(@PathVariable UUID id) {
        return attachmentService.delete(id);
    }

    @GetMapping("/api/attachments")
    @ResponseBody
    public Flux<AttachmentResponse> getMyAttachments() {
        return attachmentService.findMyAttachments();
    }

    @GetMapping("/attachments")
    public Mono<String> attachmentsPage(Model model) {

        return attachmentService.findMyAttachments()
                .collectList()
                .map(attachments -> {
                    model.addAttribute("attachments", attachments);
                    return "attachments";
                });
    }

    @GetMapping(
            value = "/api/attachments/{id}/preview",
            produces = MediaType.IMAGE_JPEG_VALUE
    )
    public Mono<ResponseEntity<Resource>> preview(@PathVariable UUID id) {
        return imagePreviewService
                .getPreview(id)
                .map(bytes ->
                        ResponseEntity.ok().contentType(MediaType.IMAGE_JPEG).body(bytes)
                );
    }
}
