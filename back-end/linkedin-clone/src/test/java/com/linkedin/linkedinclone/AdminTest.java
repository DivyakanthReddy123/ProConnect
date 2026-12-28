package com.linkedin.linkedinclone;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

import java.util.Arrays;
import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** What administrators see, and nobody else. */
class AdminTest extends ApiTest {

    @Test
    void onlyAdministratorsSeeTheMembers() throws Exception {
        Member maya = professional("Maya");
        assertEquals(403, maya.get("/admin/users").status);
        assertEquals(403, maya.post("/admin/users/export", body("ids", Collections.singletonList(maya.id))).status);

        Reply everyone = admin("Ada").get("/admin/users");
        assertEquals(maya.id, find(everyone.body(), "username", maya.email).get("id").asLong());
        assertFalse(everyone.text.contains("password"));
        assertFalse(everyone.text.contains("555-0100"));
    }

    @Test
    void aRecordHasWhatSomeonePutOnTheSiteButNothingSecret() throws Exception {
        Member maya = professional("Maya");
        Member omar = professional("Omar");
        Member daniel = recruiter("Daniel");
        maya.connectWith(omar);
        maya.put("/in/{me}/profile/new-info", body("type", "SKILL", "description", "Java", "isPublic", 0)).body();
        maya.share("My first post");
        long post = omar.share("Written by Omar");
        maya.put("/in/{me}/feed/new-comment/" + post, body("content", "Well done")).body();
        maya.put("/in/{me}/feed/post-interested/" + post, body()).body();
        maya.put("/in/{me}/jobs/make-application/" + daniel.offer("Nurse"), body()).body();
        maya.post("/in/{me}/chat/" + maya.chatWith(omar).get("id") + "/new-message", body("content", "Between us")).body();

        Member ada = admin("Ada");
        Reply reply = ada.post("/admin/users/export", body("ids", Arrays.asList(daniel.id, maya.id, 999999, maya.id)));
        assertEquals("[Daniel, Maya]", all(reply.body(), "name").toString());
        assertEquals("[Nurse]", all(reply.body().get(0).get("jobsCreated"), "title").toString());
        JsonNode record = reply.body().get(1);
        assertEquals(maya.email + " 555-0100", record.get("username").asString() + " " + record.get("phoneNumber").asString());
        assertEquals("[Java]", all(record.get("skills"), "description").toString());
        assertEquals("[Omar]", all(record.get("network"), "name").toString());
        assertEquals("[My first post]", all(record.get("posts"), "content").toString());
        assertEquals("Well done, Written by Omar", record.get("comments").get(0).get("content").asString() + ", " + record.get("comments").get(0).get("post").asString());
        assertEquals("[Written by Omar]", all(record.get("likes"), "post").toString());
        assertEquals("[Nurse]", all(record.get("jobsApplied"), "title").toString());
        assertFalse(reply.text.contains("password"));
        assertFalse(reply.text.contains("Between us"));
        assertTrue(ada.post("/admin/users/export", body("ids", Collections.emptyList())).message().contains("Select at least one person"));
    }

    /** People read the file this makes, so the name comes first and the rest stays where it was. */
    @Test
    void aRecordIsWrittenInItsOwnOrder() throws Exception {
        Member maya = professional("Maya");
        maya.share("Good morning");
        String record = admin("Ada").post("/admin/users/export", body("ids", Collections.singletonList(maya.id))).text;
        assertTrue(record.startsWith("[{\"id\":" + maya.id + ",\"name\":\"Maya\",\"surname\":"), record);
        assertTrue(record.matches(".*\\{\"timestamp\":\"[-0-9]+T[.:0-9]+\\+00:00\",\"content\":\"Good morning\"}.*"), record);
    }
}
