package com.linkedin.linkedinclone;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

/** What happened while someone was away. */
class NotificationsTest extends ApiTest {

    @Test
    void likesCommentsAndJobsAreNewUntilTheyAreSeen() throws Exception {
        Member maya = professional("Maya");
        Member priya = professional("Priya");
        maya.connectWith(priya);
        long post = maya.share("We shipped it");
        priya.put("/in/{me}/feed/post-interested/" + post, body()).body();
        priya.put("/in/{me}/feed/new-comment/" + post, body("content", "Congratulations!")).body();
        recruiter("Daniel").offer("Backend engineer");

        JsonNode notes = maya.get("/in/{me}/notifications").body();
        assertEquals("[JOB_POST, COMMENT, INTEREST]", all(notes, "type").toString());
        assertEquals("Backend engineer", notes.get(0).get("new_job").get("title").asText());
        assertEquals("Daniel", notes.get(0).get("new_job").get("userMadeBy").get("name").asText());
        assertEquals("Congratulations!", notes.get(1).get("new_comment").get("content").asText());
        assertEquals("Priya", notes.get(2).get("new_interest").get("userMadeBy").get("name").asText());
        assertEquals(post, notes.get(2).get("new_interest").get("post").get("id").asLong());
        assertFalse(notes.get(0).get("isShown").asBoolean());
        assertEquals(3, unread(maya));

        maya.put("/in/{me}/notifications/seen", body("upTo", notes.get(1).get("id").asLong()));

        assertEquals("[false, true, true]", all(maya.get("/in/{me}/notifications").body(), "isShown").toString());
        assertEquals(1, unread(maya));
    }

    @Test
    void aRequestCountsUntilItIsSeenOrAnswered() throws Exception {
        Member maya = professional("Maya");
        Member omar = professional("Omar");
        omar.put("/in/{me}/new-connection/" + maya.id, body()).body();
        assertEquals(1, unread(maya));

        maya.put("/in/{me}/notifications/" + maya.requestFrom(omar) + "/accept-connection", body()).body();
        assertEquals(0, unread(maya));
        assertEquals(0, maya.get("/in/{me}/notifications").body().size());
    }

    private int unread(Member member) throws Exception {
        return member.get("/in/{me}/unread").body().get("notifications").asInt();
    }
}
