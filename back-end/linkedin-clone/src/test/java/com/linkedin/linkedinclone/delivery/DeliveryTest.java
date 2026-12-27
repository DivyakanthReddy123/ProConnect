package com.linkedin.linkedinclone.delivery;

import com.linkedin.linkedinclone.ApiTest;
import com.linkedin.linkedinclone.Mailbox;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** What people hear by email about what happens on the site. */
class DeliveryTest extends ApiTest {

    @Autowired
    private Mailbox mailbox;

    @Test
    void aRequestAndANewJobAreAnnouncedByEmail() throws Exception {
        Member maya = professional("Maya");
        professional("Omar").put("/in/{me}/new-connection/" + maya.id, body()).body();

        SimpleMailMessage request = mailbox.firstTo(maya.email);
        assertEquals("Omar Tester sent you a connection request", request.getSubject());
        assertTrue(request.getText().startsWith("Hi Maya,\n\nOmar Tester wants to connect"), request.getText());

        Member priya = professional("Priya");
        recruiter("Daniel").offer("Backend engineer");

        SimpleMailMessage job = mailbox.firstTo(priya.email);
        assertEquals("New job posted: Backend engineer", job.getSubject());
        assertTrue(job.getText().contains("Company: the company\nLocation: Location not specified"), job.getText());
    }

    @Test
    void nothingBreaksWithoutAMailServer() {
        JavaMailSenderImpl broken = new JavaMailSenderImpl() {
            @Override
            public void send(SimpleMailMessage message) {
                throw new MailSendException("The mail server is down");
            }
        };
        assertDoesNotThrow(() -> new EmailSender(broken, true, "site@example.com").send("maya@example.com", "Hello", "Hi"));
        assertDoesNotThrow(() -> new EmailSender(broken, false, "site@example.com").send("maya@example.com", "Hello", "Hi"));
        assertDoesNotThrow(() -> new EmailSender(null, true, "site@example.com").send("maya@example.com", "Hello", "Hi"));
        // Without an account there is nothing to send text messages with
        assertDoesNotThrow(() -> new TextMessageSender(new RestTemplateBuilder(), true, "", "", "").send("555-0100", "Hi"));
    }
}
