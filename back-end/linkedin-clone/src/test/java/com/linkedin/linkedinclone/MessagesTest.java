package com.linkedin.linkedinclone;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** A conversation belongs to the two people in it. */
class MessagesTest extends ApiTest {

    private Member maya;
    private Member omar;
    private long chat;

    @BeforeEach
    void connect() throws Exception {
        maya = professional("Maya");
        omar = professional("Omar");
        maya.connectWith(omar);
        chat = maya.chatWith(omar).get("id").asLong();
    }

    @Test
    void theOtherPersonSeesThatSomethingIsNewUntilTheyLook() throws Exception {
        long hello = write(maya, "Hello").get("id").asLong();

        assertTrue(omar.chatWith(maya).get("unread").asBoolean());
        assertFalse(maya.chatWith(omar).get("unread").asBoolean());
        assertEquals(1, unread(omar));
        assertEquals(0, unread(maya));

        omar.put("/in/{me}/chat/" + chat + "/seen", body("upTo", hello));
        assertFalse(omar.chatWith(maya).get("unread").asBoolean());
        assertEquals(0, unread(omar));

        write(maya, "Are you there?");
        omar.put("/in/{me}/chat/" + chat + "/seen", body("upTo", hello));
        assertEquals(1, unread(omar));
        write(omar, "I am");
        assertEquals(0, unread(omar));
        assertEquals(1, unread(maya));
    }

    @Test
    void newMessagesArriveOnTheirOwn() throws Exception {
        long first = write(maya, "Hello").get("id").asLong();
        write(omar, "Hi");
        write(maya, "How are you?");

        JsonNode news = maya.get("/in/{me}/messages?after=" + first).body();

        assertEquals("[Hi, How are you?]", all(news, "content").toString());
        assertEquals(chat, news.get(0).get("chatId").asLong());
        assertEquals(omar.id, news.get(0).get("userMadeBy").get("id").asLong());
        assertEquals(0, professional("Sam").get("/in/{me}/messages?after=" + first).body().size());
    }

    @Test
    void theListHasTheLastMessageAndTheConversationHasThemAll() throws Exception {
        assertEquals(0, maya.chatWith(omar).get("messages").size());
        for (int i = 1; i <= 5; i++) {
            write(maya, "Message " + i);
        }

        JsonNode opened = omar.get("/in/{me}/chat/" + chat).body();

        assertEquals("[Message 5]", all(omar.chatWith(maya).get("messages"), "content").toString());
        assertEquals("[Message 1, Message 2, Message 3, Message 4, Message 5]", all(opened.get("messages"), "content").toString());
        assertTrue(opened.get("unread").asBoolean());
    }

    @Test
    void nobodyElseReadsOrWritesInIt() throws Exception {
        write(maya, "Between us");
        Member stranger = professional("Sam");
        String path = "/in/{me}/chat/" + chat;

        assertEquals(404, stranger.get(path).status);
        assertEquals(404, stranger.post(path + "/new-message", body("content", "Hello")).status);
        assertEquals(404, stranger.put(path + "/seen", body("upTo", 1)).status);
        assertEquals(1, maya.get(path).body().get("messages").size());
    }

    @Test
    void theServerSaysWhoWroteAndWhen() throws Exception {
        long first = write(maya, "Hello").get("id").asLong();

        JsonNode second = omar.post("/in/{me}/chat/" + chat + "/new-message",
                body("id", first, "content", "  Hi  ", "timestamp", "2001-01-01T00:00:00Z", "userMadeBy", body("id", maya.id))).body();

        assertEquals("Hi", second.get("content").asText());
        assertEquals(omar.id, second.get("userMadeBy").get("id").asLong());
        assertTrue(second.get("timestamp").asText().startsWith("20") && !second.get("timestamp").asText().startsWith("2001"));
        assertEquals("[Hello, Hi]", all(maya.get("/in/{me}/chat/" + chat).body().get("messages"), "content").toString());
    }

    @Test
    void emptyAndLongMessagesAreTurnedDownInWords() throws Exception {
        String path = "/in/{me}/chat/" + chat + "/new-message";
        assertEquals("Please write something first", maya.post(path, body("content", "  ")).message());

        Reply tooLong = maya.post(path, body("content", new String(new char[256]).replace('\0', 'a')));
        assertEquals(400, tooLong.status);
        assertEquals("Please keep it to 255 characters", tooLong.message());
    }

    private JsonNode write(Member from, String content) throws Exception {
        return from.post("/in/{me}/chat/" + chat + "/new-message", body("content", content)).body();
    }

    private int unread(Member member) throws Exception {
        return member.get("/in/{me}/unread").body().get("messages").asInt();
    }
}
