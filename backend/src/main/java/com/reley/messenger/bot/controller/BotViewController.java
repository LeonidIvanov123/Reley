package com.reley.messenger.bot.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class BotViewController {

    @GetMapping("/bots")
    public String bots() {
        return "bots";
    }
}