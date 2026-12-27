package com.linkedin.linkedinclone.controllers;

import com.linkedin.linkedinclone.dto.ChatView;
import com.linkedin.linkedinclone.dto.MessageView;
import com.linkedin.linkedinclone.dto.NewText;
import com.linkedin.linkedinclone.dto.Seen;
import com.linkedin.linkedinclone.services.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import javax.validation.Valid;
import java.util.List;

@RestController
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ChatController {

    private final ChatService chatService;

    @GetMapping("/in/{id}/chats")
    public List<ChatView> getAllChats(@PathVariable Long id) {
        return chatService.chatsOf(id);
    }

    @GetMapping("/in/{id}/chat/{chatId}")
    public ChatView getChat(@PathVariable Long id, @PathVariable Long chatId) {
        return chatService.chat(id, chatId);
    }

    @GetMapping("/in/{id}/messages")
    public List<MessageView> getNewMessages(@PathVariable Long id, @RequestParam Long after) {
        return chatService.after(id, after);
    }

    @PostMapping("/in/{id}/chat/{chatId}/new-message")
    public MessageView newMessage(@PathVariable Long id, @PathVariable Long chatId, @Valid @RequestBody NewText message) {
        return chatService.write(id, chatId, message.getContent());
    }

    @PutMapping("/in/{id}/chat/{chatId}/seen")
    public void saw(@PathVariable Long id, @PathVariable Long chatId, @Valid @RequestBody Seen seen) {
        chatService.saw(id, chatId, seen.getUpTo());
    }
}
