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
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

/** Conversations between two people who are connected. Nobody else can read or write in them. */
@Service
@RequiredArgsConstructor
public class ChatService {

    /** What each conversation in the list comes with, enough to open it at once. */
    private static final int LATEST = 50;
    /** The most a single conversation is sent with. */
    private static final int MOST = 1000;

    private final ChatRepository chatRepository;
    private final ChatSeenRepository chatSeenRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<ChatView> chatsOf(Long userId) {
        return chatRepository.findByUsersId(userId).stream().map((chat) -> view(chat, userId, LATEST)).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ChatView chat(Long userId, Long chatId) {
        return view(chatWith(userId, chatId), userId, MOST);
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
        message.setUserMadeBy(userRepository.getById(userId));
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

    private ChatView view(Chat chat, Long userId, int howMany) {
        List<Message> messages = messageRepository.findByChatIdOrderByIdDesc(chat.getId(), PageRequest.of(0, howMany));
        Message last = messages.isEmpty() ? null : messages.get(0);
        boolean unread = last != null && !last.getUserMadeBy().getId().equals(userId) && last.getId() > seenBy(userId, chat.getId());
        Collections.reverse(messages);
        return new ChatView(chat.getId(), chat.getTimestamp(),
                chat.getUsers().stream().map(PersonView::of).collect(Collectors.toList()),
                messages.stream().map(MessageView::of).collect(Collectors.toList()), unread);
    }
}
