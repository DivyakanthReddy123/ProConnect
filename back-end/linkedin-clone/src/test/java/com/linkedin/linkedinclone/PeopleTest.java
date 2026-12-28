package com.linkedin.linkedinclone;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** What people see of each other, and how they get to know each other. */
class PeopleTest extends ApiTest {

    @Test
    void everyoneSeesOnlyWhatIsMeantForThem() throws Exception {
        Member priya = professional("Priya");
        Member maya = professional("Maya");
        Member stranger = professional("Stranger");
        maya.connectWith(priya);
        add(priya, "EXPERIENCE", "Design lead at Fable Studio", 1);
        add(priya, "EXPERIENCE", "Looking for something new", 0);
        add(priya, "SKILL", "Prototyping", 1);
        add(priya, "SKILL", "Negotiation", 0);

        JsonNode toStranger = stranger.get("/in/{me}/user-profile/" + priya.id).body();
        assertEquals("[Design lead at Fable Studio]", all(toStranger.get("workExperience"), "description").toString());
        assertEquals("[Prototyping]", all(toStranger.get("skills"), "description").toString());

        JsonNode toConnection = maya.get("/in/{me}/user-profile/" + priya.id).body();
        assertEquals("[Design lead at Fable Studio]", all(toConnection.get("workExperience"), "description").toString());
        assertEquals("[Prototyping, Negotiation]", all(toConnection.get("skills"), "description").toString());

        JsonNode toHerself = priya.get("/in/{me}").body();
        assertEquals(2, toHerself.get("workExperience").size());
        assertEquals(2, toHerself.get("skills").size());
    }

    @Test
    void repliesKeepSecretsToThemselves() throws Exception {
        Member priya = professional("Priya");
        Member maya = professional("Maya");
        maya.connectWith(priya);
        long chat = priya.chatWith(maya).get("id").asLong();
        priya.post("/in/{me}/chat/" + chat + "/new-message", body("content", "Between the two of us")).body();

        for (String path : new String[]{"/in/{me}/user-profile/" + priya.id, "/in/{me}/profile/" + priya.id, "/in/{me}/network", "/in/{me}/search/priya", "/in/{me}"}) {
            String reply = maya.get(path).text;
            for (String secret : new String[]{"password", "$2a$", "phoneNumber", "555-0100", "Between the two of us"}) {
                assertFalse(reply.contains(secret), path + " tells “" + secret + "”");
            }
        }
    }

    @Test
    void aProfileCountsTheConnectionsTwoPeopleShare() throws Exception {
        Member maya = professional("Maya");
        Member priya = professional("Priya");
        Member omar = professional("Omar");
        maya.connectWith(priya);
        maya.connectWith(omar);
        priya.connectWith(omar);
        priya.connectWith(professional("Grace"));

        JsonNode seen = maya.get("/in/{me}/user-profile/" + priya.id).body();

        assertEquals(3, seen.get("connections").asInt());
        assertEquals(1, seen.get("shared").asInt());
        assertFalse(seen.has("usersFollowing"));
    }

    @Test
    void suggestsPeopleMyConnectionsKnowTheBestKnownFirst() throws Exception {
        Member maya = professional("Maya");
        Member priya = professional("Priya");
        Member ana = professional("Ana");
        maya.connectWith(priya);
        maya.connectWith(ana);
        priya.connectWith(ana);
        Member ben = professional("Ben");
        Member sofia = professional("Sofia");
        Member tomas = professional("Tomas");
        Member leo = professional("Leo");
        priya.connectWith(ben);
        priya.connectWith(sofia);
        ana.connectWith(sofia);
        ana.connectWith(tomas);
        // Tomas was asked already, and Leo has not answered Ana
        maya.put("/in/{me}/new-connection/" + tomas.id, body()).body();
        ana.put("/in/{me}/new-connection/" + leo.id, body()).body();

        JsonNode suggestions = maya.get("/in/{me}/network/suggestions").body();

        assertEquals(2, suggestions.size());
        assertEquals("Sofia", suggestions.get(0).get("user").get("name").asString());
        assertEquals(2, suggestions.get(0).get("shared").asInt());
        assertEquals("Ben", suggestions.get(1).get("user").get("name").asString());
        assertEquals(1, suggestions.get(1).get("shared").asInt());
        assertEquals(0, leo.get("/in/{me}/network/suggestions").body().size());
    }

    @Test
    void searchFindsMembersButNotMeOrTheAdministrators() throws Exception {
        Member quentin = professional("Quentin");
        Member quenby = professional("Quenby");
        Member maya = professional("Maya");

        assertEquals("[Quenby, Quentin]", all(maya.get("/in/{me}/search/quen").body(), "name").toString());
        assertEquals("[Quenby]", all(quentin.get("/in/{me}/search/quen tester").body(), "name").toString());
        assertEquals("[Quentin]", all(quenby.get("/in/{me}/search/Quentni").body(), "name").toString());
        assertEquals(0, maya.get("/in/{me}/search/admin").body().size());
    }

    @Test
    void askingTwiceMakesOneRequest() throws Exception {
        Member maya = professional("Maya");
        Member omar = professional("Omar");

        maya.put("/in/{me}/new-connection/" + omar.id, body()).body();
        maya.put("/in/{me}/new-connection/" + omar.id, body()).body();

        assertEquals(1, omar.get("/in/{me}").body().get("userFollowedBy").size());
        assertEquals(1, omar.get("/in/{me}/notifications").body().size());
        assertEquals("true", maya.get("/in/{me}/request/" + omar.id).text);
        assertEquals(400, maya.put("/in/{me}/new-connection/" + maya.id, body()).status);
        assertEquals(404, maya.put("/in/{me}/new-connection/999999", body()).status);
    }

    @Test
    void askingSomeoneWhoAskedFirstIsAYes() throws Exception {
        Member maya = professional("Maya");
        Member omar = professional("Omar");
        maya.put("/in/{me}/new-connection/" + omar.id, body()).body();

        assertTrue(omar.put("/in/{me}/new-connection/" + maya.id, body()).body().get("isAccepted").asBoolean());

        assertEquals("[Omar]", all(maya.get("/in/{me}/network").body(), "name").toString());
        assertEquals("[Maya]", all(omar.get("/in/{me}/network").body(), "name").toString());
        assertEquals("false", maya.get("/in/{me}/request/" + omar.id).text);
        assertEquals(0, omar.get("/in/{me}/notifications").body().size());
    }

    @Test
    void onlyThePersonWhoWasAskedCanSayYes() throws Exception {
        Member maya = professional("Maya");
        Member omar = professional("Omar");
        maya.put("/in/{me}/new-connection/" + omar.id, body()).body();
        long request = omar.requestFrom(maya);

        assertEquals(404, maya.put("/in/{me}/notifications/" + request + "/accept-connection", body()).status);
        assertEquals(404, professional("Stranger").put("/in/{me}/notifications/" + request + "/accept-connection", body()).status);
        assertEquals(0, maya.get("/in/{me}/network").body().size());

        omar.put("/in/{me}/notifications/" + request + "/accept-connection", body()).body();
        omar.put("/in/{me}/notifications/" + request + "/accept-connection", body()).body();
        assertEquals("[Omar]", all(maya.get("/in/{me}/network").body(), "name").toString());
        assertEquals(1, maya.get("/in/{me}/chats").body().size());
    }

    @Test
    void sayingYesTwiceAtOnceStartsOneConversation() throws Exception {
        for (int turn = 0; turn < 5; turn++) {
            Member maya = professional("Maya");
            Member omar = professional("Omar");
            maya.put("/in/{me}/new-connection/" + omar.id, body()).body();
            String yes = "/in/{me}/notifications/" + omar.requestFrom(maya) + "/accept-connection";

            for (Reply reply : atOnce(() -> omar.put(yes, body()), () -> omar.put(yes, body()))) {
                assertTrue(reply.body().get("isAccepted").asBoolean());
            }
            assertEquals(1, omar.get("/in/{me}/chats").body().size());
        }
    }

    @Test
    void someoneChangesTheirProfile() throws Exception {
        Member maya = professional("Maya");
        maya.put("/in/{me}/editJob", body("currentJob", " Designer ", "city", "Boston", "website", "maya.example")).body();
        maya.put("/in/{me}/editJob", body("website", "")).body();

        JsonNode me = maya.get("/in/{me}").body();
        assertEquals("Designer", me.get("currentJob").asString());
        assertEquals("Boston", me.get("city").asString());
        assertEquals("", me.get("website").asString());
        assertTrue(me.get("currentCompany").isNull());

        Reply tooLong = maya.put("/in/{me}/editJob", body("city", String.join("", java.util.Collections.nCopies(256, "a"))));
        assertEquals(400, tooLong.status);
        assertEquals("Use 255 characters or fewer", tooLong.message());
    }

    @Test
    void aNewEntryGetsAnIdOfItsOwn() throws Exception {
        Member maya = professional("Maya");
        long first = add(maya, "SKILL", " Research ", 1);

        // Sending the id of an entry that exists must not replace it
        long second = professional("Omar").put("/in/{me}/profile/new-info",
                body("id", first, "type", "SKILL", "description", "Mine now", "isPublic", 1)).body().get("id").asLong();

        assertTrue(second != first);
        assertEquals("[Research]", all(maya.get("/in/{me}").body().get("skills"), "description").toString());
        assertEquals(400, maya.put("/in/{me}/profile/new-info", body("type", "SKILL", "description", " ", "isPublic", 1)).status);
        assertEquals(400, maya.put("/in/{me}/profile/new-info", body("description", "Research", "isPublic", 1)).status);
    }

    @Test
    void entriesAreChangedAndRemovedByTheirOwner() throws Exception {
        Member maya = professional("Maya");
        long research = add(maya, "SKILL", "Research", 1);
        add(maya, "SKILL", "Prototyping", 1);
        String path = "/in/{me}/profile/entries/" + research;

        Reply changed = maya.put(path, body("type", "EDUCATION", "description", " User research ", "isPublic", 0));
        assertEquals("{\"id\":" + research + ",\"type\":\"SKILL\",\"description\":\"User research\",\"isPublic\":0}", changed.body().toString());
        assertEquals(400, maya.put(path, body("type", "SKILL", "description", " ", "isPublic", 1)).status);

        Member omar = professional("Omar");
        assertEquals(404, omar.put(path, body("type", "SKILL", "description", "Mine now", "isPublic", 1)).status);
        assertEquals(404, omar.delete(path).status);
        assertEquals("[User research, Prototyping]", all(maya.get("/in/{me}").body().get("skills"), "description").toString());

        assertEquals(200, maya.delete(path).status);
        assertEquals("[Prototyping]", all(maya.get("/in/{me}").body().get("skills"), "description").toString());
        assertEquals("This entry was not found", maya.delete(path).message());
    }

    @Test
    void myRecordTellsWhichJobIsTheNewest() throws Exception {
        Member daniel = recruiter("Daniel");
        Member maya = professional("Maya");
        daniel.offer("Data analyst");
        long newest = daniel.offer("Platform engineer");

        assertEquals(newest, maya.get("/in/{me}").body().get("newestJob").get("id").asLong());
        assertEquals("[Platform engineer, Data analyst]", all(daniel.get("/in/{me}").body().get("jobsCreated"), "title").toString());
    }

    private static long add(Member member, String type, String description, int isPublic) throws Exception {
        return member.put("/in/{me}/profile/new-info", body("type", type, "description", description, "isPublic", isPublic)).body().get("id").asLong();
    }
}
