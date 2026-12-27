package com.linkedin.linkedinclone.delivery;

import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionalEventListener;

/** Takes care of every letter that is published, once what it is about has been kept. Nobody has to wait for it. */
@Service
@RequiredArgsConstructor
public class DeliveryService {

    private final EmailSender emails;
    private final TextMessageSender textMessages;

    @Async
    @TransactionalEventListener(fallbackExecution = true)
    public void deliver(Letter letter) {
        emails.send(letter.getTo().getEmail(), letter.getSubject(), letter.getText());
        if (letter.getShortText() != null) {
            textMessages.send(letter.getTo().getPhoneNumber(), letter.getShortText());
        }
    }
}
