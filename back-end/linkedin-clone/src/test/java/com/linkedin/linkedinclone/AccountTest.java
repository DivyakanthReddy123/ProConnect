package com.linkedin.linkedinclone;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Becoming a member, signing in and the settings. */
class AccountTest extends ApiTest {

    private static final String BETTER = "an even better password";

    @Autowired
    private Mailbox mailbox;

    @Test
    void aNewMemberIsSignedInRightAway() throws Exception {
        Map<String, Object> details = details("Daniel", "RECRUITER");
        details.put("currentCompany", " Northwind ");
        details.put("city", "Boston");

        Reply reply = signUp(details);

        assertEquals("[RECRUITER]", all(reply.body().get("roles"), "name").toString());
        assertEquals("Northwind", reply.body().get("currentCompany").asText());
        assertNotNull(reply.header(HttpHeaders.AUTHORIZATION));
        assertFalse(reply.text.contains("assword"), reply.text);
    }

    @Test
    void signingUpNeverChangesSomeoneElse() throws Exception {
        Member maya = professional("Maya");
        Map<String, Object> details = details("Impostor", "PROFESSIONAL");
        details.put("id", maya.id);

        long id = signUp(details).body().get("id").asLong();

        assertTrue(id != maya.id);
        assertEquals("Maya", maya.get("/in/{me}").body().get("name").asText());
        assertEquals(200, signIn(maya.email, PASSWORD).status);
    }

    @Test
    void nobodySignsUpAsAnAdministrator() throws Exception {
        Map<String, Object> details = details("Sam", "ADMIN");
        details.put("roles", new Object[]{body("id", 1, "name", "ADMIN")});

        assertEquals("[PROFESSIONAL]", all(signUp(details).body().get("roles"), "name").toString());
    }

    @Test
    void signingUpSaysWhatIsWrong() throws Exception {
        Member maya = professional("Maya");

        assertEquals("Email exists already!", refusal("username", maya.email.toUpperCase()));
        assertEquals("Please enter an email like name@example.com", refusal("username", "maya at home"));
        assertEquals("Please enter your first name", refusal("name", " "));
        assertEquals("Passwords do not match!", refusal("passwordConfirm", "another one"));
        assertEquals("Use 8 characters or more for your password", refusal("password", "1", "passwordConfirm", "1"));
        String tooLong = new String(new char[37]).replace("\0", "é");
        assertEquals("This password is too long. Please choose a shorter one.", refusal("password", tooLong, "passwordConfirm", tooLong));
    }

    private String refusal(Object... changes) throws Exception {
        Map<String, Object> details = details("Sam", "PROFESSIONAL");
        details.putAll(body(changes));
        Reply reply = signUp(details);
        assertEquals(400, reply.status, reply.text);
        return reply.message();
    }

    @Test
    void signingInTakesTheRightEmailAndPassword() throws Exception {
        Member maya = professional("Maya");

        assertEquals(maya.id, signIn(" " + maya.email.toUpperCase(), PASSWORD).body().get("id").asLong());
        for (Reply wrong : new Reply[]{signIn(maya.email, "a guess"), signIn("nobody@example.com", PASSWORD)}) {
            assertEquals(401, wrong.status);
            assertEquals("Bad credentials", wrong.message());
        }
        assertEquals(400, signIn(null, null).status);
    }

    @Test
    void aNewEmailWorksRightAwayAndNobodyIsSignedOut() throws Exception {
        Member maya = professional("Maya");

        assertEquals("Wrong password!", changeEmail(maya, "a guess", "new." + maya.email).message());
        assertEquals(200, changeEmail(maya, PASSWORD, "new." + maya.email).status);

        assertEquals("new." + maya.email, maya.get("/in/{me}").body().get("username").asText());
        assertEquals(200, signIn("new." + maya.email, PASSWORD).status);
        assertEquals(401, signIn(maya.email, PASSWORD).status);
    }

    @Test
    void anEmailBelongsToOnePerson() throws Exception {
        Member maya = professional("Maya");
        Member ben = professional("Ben");

        assertEquals("Email exists already!", changeEmail(ben, PASSWORD, maya.email.toUpperCase()).message());

        assertEquals(maya.id, signIn(maya.email, PASSWORD).body().get("id").asLong());
        assertEquals(200, changeEmail(ben, PASSWORD, ben.email.toUpperCase()).status, "Their own, in capitals");
    }

    private Reply changeEmail(Member member, String password, String email) throws Exception {
        return member.put("/in/{me}/settings/change-username", body("currentPassword", password, "newUsername", email));
    }

    @Test
    void aNewPasswordSignsOutEveryoneElse() throws Exception {
        Member maya = professional("Maya");
        String onAnotherComputer = signIn(maya.email, PASSWORD).header(HttpHeaders.AUTHORIZATION);

        Reply changed = changePassword(maya, PASSWORD, BETTER, BETTER);

        assertEquals(200, changed.status, changed.text);
        maya.token = onAnotherComputer;
        assertEquals(401, maya.get("/in/{me}").status);
        maya.token = changed.header(HttpHeaders.AUTHORIZATION);
        JsonNode me = maya.get("/in/{me}").body();
        assertEquals(maya.id, me.get("id").asLong());
        assertEquals(401, signIn(maya.email, PASSWORD).status);
        assertEquals(200, signIn(maya.email, BETTER).status);
    }

    @Test
    void aNewPasswordNeedsTheOldOneAndTheSameRules() throws Exception {
        Member maya = professional("Maya");

        assertEquals("Wrong password!", changePassword(maya, "a guess", BETTER, BETTER).message());
        assertEquals("Passwords do not match!", changePassword(maya, PASSWORD, BETTER, "another one").message());
        assertEquals("Use 8 characters or more for your password", changePassword(maya, PASSWORD, "short", "short").message());
        assertEquals(200, signIn(maya.email, PASSWORD).status);
    }

    private Reply changePassword(Member member, String current, String next, String again) throws Exception {
        return member.put("/in/{me}/settings/change-password", body("currentPassword", current, "newPassword", next, "passwordConfirm", again));
    }

    @Test
    void aForgottenPasswordIsReplacedThroughALink() throws Exception {
        Member maya = professional("Maya");
        String token = linkFor(maya);

        assertEquals("Use 8 characters or more for your password", reset(token, "short", "short").message());
        assertEquals("Passwords do not match!", reset(token, BETTER, "another one").message());
        Reply done = reset(token, BETTER, BETTER);

        assertEquals(200, done.status, done.text);
        assertEquals(401, maya.get("/in/{me}").status, "Whoever was signed in with the old password no longer is");
        assertEquals(401, signIn(maya.email, PASSWORD).status);
        assertEquals(200, signIn(maya.email, BETTER).status);
        Reply again = reset(token, PASSWORD, PASSWORD);
        assertEquals(400, again.status);
        assertEquals("This link doesn’t work anymore.", again.message());
    }

    @Test
    void aLinkForAPasswordOpensNothingElse() throws Exception {
        Member maya = professional("Maya");
        String signedIn = maya.token.substring("Bearer ".length());

        assertEquals(400, reset(signedIn, BETTER, BETTER).status);
        maya.token = "Bearer " + linkFor(maya);
        assertEquals(401, maya.get("/in/{me}").status);
    }

    @Test
    void nobodyLearnsWhoHasAnAccount() throws Exception {
        Member maya = professional("Maya");
        Reply known = forget(maya.email);
        Reply unknown = forget("nobody@example.com");

        assertEquals(known.status + known.text, unknown.status + unknown.text);
        mailbox.firstTo(maya.email);
        assertTrue(mailbox.allTo("nobody@example.com").isEmpty());
    }

    private Reply forget(String email) throws Exception {
        return visitor(HttpMethod.POST, "/forgot-password", body("username", email));
    }

    private Reply reset(String token, String password, String again) throws Exception {
        return visitor(HttpMethod.POST, "/reset-password", body("token", token, "newPassword", password, "passwordConfirm", again));
    }

    /** Asks for a link and takes the token out of the email. */
    private String linkFor(Member member) throws Exception {
        assertEquals(200, forget(" " + member.email.toUpperCase()).status);
        String text = mailbox.firstTo(member.email).getText();
        String start = "http://localhost:4200/reset-password?token=";
        assertTrue(text.contains(start) && text.contains("within 30 minutes"), text);
        return text.substring(text.indexOf(start) + start.length()).split("\\s")[0];
    }
}
