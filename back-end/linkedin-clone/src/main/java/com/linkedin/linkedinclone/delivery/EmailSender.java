package com.linkedin.linkedinclone.delivery;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.lang.Nullable;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

/** Sends emails when they are switched on in the settings. A mail server that is down never stops anything else. */
@Slf4j
@Component
public class EmailSender {

    private final JavaMailSender server;
    private final boolean on;
    private final String from;

    /** There is only a mail server when the settings name one. */
    public EmailSender(@Nullable JavaMailSender server,
                       @Value("${app.notifications.email.enabled:false}") boolean on,
                       @Value("${app.notifications.email.from:no-reply@proconnect.local}") String from) {
        this.server = server;
        this.on = on && server != null;
        this.from = from;
        if (on && server == null) {
            log.warn("Emails are switched on, but spring.mail.host is not set");
        }
    }

    /** Whether an email gets anywhere. While you work on the site, the log will do. */
    public boolean isReady() {
        return on || log.isDebugEnabled();
    }

    public void send(String to, String subject, String text) {
        if (to == null || to.trim().isEmpty()) {
            return;
        }
        if (!on) {
            log.debug("Emails are switched off, so this one did not go to {}: {}\n\n{}\n", to, subject, text);
            return;
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(text);
        try {
            server.send(message);
        } catch (MailException problem) {
            log.warn("An email was not sent: {}", problem.getMessage());
        }
    }
}
