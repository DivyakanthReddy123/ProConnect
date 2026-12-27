package com.linkedin.linkedinclone;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** What people do most, from signing up to getting an answer. */
class MainRoutesTest extends ApiTest {

    @Test
    void someoneSignsUpAndSignsInAgain() throws Exception {
        Member maya = professional("Maya");

        Reply reply = signIn(maya.email, PASSWORD);

        assertEquals(maya.id, reply.body().get("id").asLong());
        assertNotNull(reply.header(HttpHeaders.AUTHORIZATION));
        assertEquals("PROFESSIONAL", reply.body().get("roles").get(0).get("name").asText());
    }

    @Test
    void theWrongPasswordIsTurnedAway() throws Exception {
        Member maya = professional("Maya");

        Reply reply = signIn(maya.email, "not the password");

        assertEquals(401, reply.status);
        assertEquals("Bad credentials", reply.message());
    }

    @Test
    void aPostReachesTheFeedOfAConnectionAndGetsAComment() throws Exception {
        Member maya = professional("Maya");
        Member priya = professional("Priya");
        maya.connectWith(priya);
        long post = priya.share("Nine screens became three");

        maya.put("/in/{me}/feed/new-comment/" + post, body("content", "Well done")).body();
        maya.put("/in/{me}/feed/post-interested/" + post, body()).body();

        JsonNode seen = find(maya.get("/in/{me}/feed-posts").body(), "content", "Nine screens became three");
        assertEquals("Priya", seen.get("owner").get("name").asText());
        assertEquals("Well done", seen.get("comments").get(0).get("content").asText());
        assertEquals("Maya", seen.get("comments").get(0).get("userMadeBy").get("name").asText());
        assertEquals(2, priya.get("/in/{me}/notifications").body().size());
    }

    @Test
    void connectedPeopleCanWriteToEachOther() throws Exception {
        Member maya = professional("Maya");
        Member omar = professional("Omar");
        maya.connectWith(omar);
        long chat = maya.chatWith(omar).get("id").asLong();

        maya.post("/in/{me}/chat/" + chat + "/new-message", body("content", "Hello", "timestamp", "2026-01-05T09:00:00Z")).body();

        JsonNode message = omar.chatWith(maya).get("messages").get(0);
        assertEquals("Hello", message.get("content").asText());
        assertEquals(maya.id, message.get("userMadeBy").get("id").asLong());
    }

    @Test
    void aRecruiterOffersAJobAndSomeoneApplies() throws Exception {
        Member daniel = recruiter("Daniel");
        Member maya = professional("Maya");
        long job = daniel.offer("Backend engineer");

        maya.put("/in/{me}/jobs/make-application/" + job, body()).body();

        assertEquals("Daniel", find(maya.get("/in/{me}/jobs").body(), "id", String.valueOf(job)).get("userMadeBy").get("name").asText());
        assertEquals("[Maya]", all(daniel.get("/in/{me}/jobs/" + job + "/applicants").body(), "name").toString());
        assertEquals(403, maya.post("/in/{me}/new-job", body("title", "Mine", "description", "Not allowed")).status);
    }

    @Test
    void strangersAreNotInTheNetwork() throws Exception {
        Member maya = professional("Maya");
        Member omar = professional("Omar");
        professional("Stranger");
        maya.connectWith(omar);

        assertEquals("[Omar]", all(maya.get("/in/{me}/network").body(), "name").toString());
        assertTrue(maya.get("/in/{me}/user-profile/" + omar.id).body().get("userFollowedBy").size() == 1);
    }
}
