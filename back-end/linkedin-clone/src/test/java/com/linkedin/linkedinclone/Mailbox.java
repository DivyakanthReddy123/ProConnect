package com.linkedin.linkedinclone;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.stream.Collectors;

/** Takes the place of a mail server in the tests and keeps what it gets. */
@Component
public class Mailbox extends JavaMailSenderImpl {

    private final List<SimpleMailMessage> sent = new CopyOnWriteArrayList<>();

    @Override
    public void send(SimpleMailMessage message) {
        sent.add(message);
    }

    /** The first email to this address. It may still be on its way, because nobody waits for it to be sent. */
    public SimpleMailMessage firstTo(String address) throws InterruptedException {
        for (int turn = 0; turn < 100; turn++) {
            List<SimpleMailMessage> mails = allTo(address);
            if (!mails.isEmpty()) {
                return mails.get(0);
            }
            Thread.sleep(50);
        }
        throw new AssertionError("No email arrived");
    }

    public List<SimpleMailMessage> allTo(String address) {
        return sent.stream().filter((mail) -> Arrays.asList(mail.getTo()).contains(address)).collect(Collectors.toList());
    }
}
