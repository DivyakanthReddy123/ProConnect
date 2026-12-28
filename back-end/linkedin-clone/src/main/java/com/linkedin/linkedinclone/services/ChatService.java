package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.dto.ChatView;
import com.linkedin.linkedinclone.dto.MessageView;
import com.linkedin.linkedinclone.dto.PersonView;
import com.linkedin.linkedinclone.exceptions.ApiException;
import com.linkedin.linkedinclone.model.Chat;
import com.linkedin.linkedinclone.model.ChatSeen;
import com.linkedin.linkedinclone.model.Message;
import com.linkedin.linkedinclone.repositories.ChatRepository;
import com.linkedin.linkedinclone.repositories.ChatSeenRepository;
import com.linkedin.linkedinclone.repositories.MessageRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Conversations between two people who are connected. Nobody else can read or write in them. */
@Service
@RequiredArgsConstructor
public class ChatService {

    /** The most a conversation is sent with. */
    private static final int MOST = 1000;

    private final ChatRepository chatRepository;
    private final ChatSeenRepository chatSeenRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;

    /** All conversations, each with its last message. The others come along when someone opens it. */
    @Transactional(readOnly = true)
    public List<ChatView> chatsOf(Long userId) {
        Map<Long, List<Message>> last = messageRepository.findLastOfEach(userId).stream().collect(Collectors.groupingBy((message) -> message.getChat().getId()));
        Map<Long, Long> seen = chatSeenRepository.findByUserId(userId).stream().collect(Collectors.toMap(ChatSeen::getChatId, ChatSeen::getMessageId));
        return chatRepository.findByUsersId(userId).stream()
                .map((chat) -> view(chat, userId, last.getOrDefault(chat.getId(), Collections.emptyList()), seen.getOrDefault(chat.getId(), 0L)))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ChatView chat(Long userId, Long chatId) {
        Chat chat = chatWith(userId, chatId);
        List<Message> messages = new ArrayList<>(messageRepository.findByChatIdOrderByIdDesc(chatId, PageRequest.of(0, MOST)));
        Collections.reverse(messages);
        return view(chat, userId, messages, seenBy(userId, chatId));
    }

    /** What is new since the last message someone has, whoever wrote it. */
    @Transactional(readOnly = true)
    public List<MessageView> after(Long userId, Long messageId) {
        return messageRepository.findAfter(userId, messageId, PageRequest.of(0, MOST)).stream().map(MessageView::of).collect(Collectors.toList());
    }

    @Transactional
    public MessageView write(Long userId, Long chatId, String content) {
        Message message = new Message(content.trim(), new Timestamp(System.currentTimeMillis()));
        message.setChat(chatWith(userId, chatId));
        message.setUserMadeBy(userRepository.getReferenceById(userId));
        messageRepository.save(message);
        markSeen(userId, chatId, message.getId());
        return MessageView.of(message);
    }

    @Transactional
    public void saw(Long userId, Long chatId, Long messageId) {
        markSeen(userId, chatWith(userId, chatId).getId(), messageId);
    }

    /** Never goes back to an earlier message, such as when an older window is still open. */
    private void markSeen(Long userId, Long chatId, Long messageId) {
        if (seenBy(userId, chatId) < messageId) {
            chatSeenRepository.save(new ChatSeen(chatId, userId, messageId));
        }
    }

    private long seenBy(Long userId, Long chatId) {
        return chatSeenRepository.findById(new ChatSeen.Key(chatId, userId)).map(ChatSeen::getMessageId).orElse(0L);
    }

    private Chat chatWith(Long userId, Long chatId) {
        return chatRepository.findByIdAndUsersId(chatId, userId).orElseThrow(() -> ApiException.notFound("This conversation"));
    }

    private static ChatView view(Chat chat, Long userId, List<Message> messages, long seen) {
        Message last = messages.isEmpty() ? null : messages.get(messages.size() - 1);
        boolean unread = last != null && !last.getUserMadeBy().getId().equals(userId) && last.getId() > seen;
        return new ChatView(chat.getId(), chat.getTimestamp(),
                chat.getUsers().stream().map(PersonView::of).collect(Collectors.toList()),
                messages.stream().map(MessageView::of).collect(Collectors.toList()), unread);
    }
}
