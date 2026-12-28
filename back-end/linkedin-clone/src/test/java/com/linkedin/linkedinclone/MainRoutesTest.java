package com.linkedin.linkedinclone;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** What people do most. */
class MainRoutesTest extends ApiTest {

    @Test
    void aPostReachesTheFeedOfAConnectionAndGetsAComment() throws Exception {
        Member maya = professional("Maya");
        Member priya = professional("Priya");
        maya.connectWith(priya);
        long post = priya.share("Nine screens became three");

        maya.put("/in/{me}/feed/new-comment/" + post, body("content", "Well done")).body();
        maya.put("/in/{me}/feed/post-interested/" + post, body()).body();

        JsonNode seen = find(maya.get("/in/{me}/feed-posts").body(), "content", "Nine screens became three");
        assertEquals("Priya", seen.get("owner").get("name").asString());
        assertEquals("Well done", seen.get("comments").get(0).get("content").asString());
        assertEquals("Maya", seen.get("comments").get(0).get("userMadeBy").get("name").asString());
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
        assertEquals("Hello", message.get("content").asString());
        assertEquals(maya.id, message.get("userMadeBy").get("id").asLong());
    }

    @Test
    void aRecruiterOffersAJobAndSomeoneApplies() throws Exception {
        Member daniel = recruiter("Daniel");
        Member maya = professional("Maya");
        long job = daniel.offer("Backend engineer");

        maya.put("/in/{me}/jobs/make-application/" + job, body()).body();

        assertEquals("Daniel", find(maya.get("/in/{me}/jobs").body(), "id", String.valueOf(job)).get("userMadeBy").get("name").asString());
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
        assertEquals(1, maya.get("/in/{me}/user-profile/" + omar.id).body().get("connections").asInt());
    }
}
