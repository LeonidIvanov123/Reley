package com.reley.messenger.dialog.controller;

import com.reley.messenger.dialog.dto.DialogListItem;
import com.reley.messenger.dialog.service.DialogService;
import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;

@RestController
@AllArgsConstructor
public class DialogApiController {

    private final DialogService dialogService;

    @GetMapping("api/my-dialogs")
    public Flux<DialogListItem> getMyDialogs() {
        return dialogService.getMyDialogs();
    }
}
