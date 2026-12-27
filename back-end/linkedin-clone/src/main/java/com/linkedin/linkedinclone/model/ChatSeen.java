package com.linkedin.linkedinclone.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.Id;
import javax.persistence.IdClass;
import javax.persistence.Table;
import java.io.Serializable;

/** How far someone has read in a conversation. */
@Entity
@Table(name = "chat_seen")
@IdClass(ChatSeen.Key.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ChatSeen {

    @Id
    @Column(name = "chat_id")
    private Long chatId;

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "message_id", nullable = false)
    private Long messageId;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Key implements Serializable {
        private Long chatId;
        private Long userId;
    }
}
