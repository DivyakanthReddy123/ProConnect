package com.linkedin.linkedinclone.dto;

import com.linkedin.linkedinclone.model.Message;
import lombok.Value;

import java.util.Date;

@Value
public class MessageView {
    Long id;
    Long chatId;
    String content;
    Date timestamp;
    /** The conversation itself says who this is. */
    Ref userMadeBy;

    public static MessageView of(Message message) {
        return new MessageView(message.getId(), message.getChat().getId(), message.getContent(), message.getTimestamp(),
                new Ref(message.getUserMadeBy().getId()));
    }
}
