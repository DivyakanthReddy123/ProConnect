package com.linkedin.linkedinclone;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Who reads which posts, and what they can do with them. */
class FeedTest extends ApiTest {

    @Test
    void theFeedHasWhatIAndMyConnectionsWroteAndLiked() throws Exception {
        Member maya = professional("Maya");
        Member priya = professional("Priya");
        Member omar = professional("Omar");
        maya.connectWith(priya);
        priya.connectWith(omar);
        long mine = maya.share("Mine");
        long hers = priya.share("Hers");
        long unknown = omar.share("From someone Maya does not know");
        omar.share("Nobody told Maya about this one");
        priya.put("/in/{me}/feed/post-interested/" + unknown, body()).body();

        JsonNode feed = maya.get("/in/{me}/feed-posts").body();

        assertEquals("[" + unknown + ", " + hers + ", " + mine + "]", all(feed, "id").toString());
        assertEquals("Priya", feed.get(0).get("likedBy").get("name").asString());
        assertTrue(feed.get(1).get("likedBy").isNull());
        assertEquals(3, maya.get("/in/{me}/recommended-posts").body().size());
        assertEquals("[]", professional("Newcomer").get("/in/{me}/feed-posts").text);
    }

    @Test
    void aLikeCountsOnceAndCanBeTakenBack() throws Exception {
        Member maya = professional("Maya");
        Member priya = professional("Priya");
        maya.connectWith(priya);
        long post = priya.share("Nine screens became three");
        priya.put("/in/{me}/feed/post-interested/" + post, body()).body();
        assertEquals(0, priya.get("/in/{me}/unread").body().get("notifications").asInt());

        JsonNode likes = maya.put("/in/{me}/feed/post-interested/" + post, body()).body();
        assertEquals("2 true", likes.get("likes") + " " + likes.get("liked"));
        assertEquals("INTEREST", priya.get("/in/{me}/notifications").body().get(0).get("type").asString());
        assertTrue(maya.get("/in/{me}/feed/is-interested/" + post).body().get("liked").asBoolean());
        JsonNode seen = maya.get("/in/{me}/feed-posts").body().get(0);
        assertEquals("2 true", seen.get("likes") + " " + seen.get("liked"));

        likes = maya.put("/in/{me}/feed/post-interested/" + post, body()).body();
        assertEquals("1 false", likes.get("likes") + " " + likes.get("liked"));
        assertEquals(0, priya.get("/in/{me}/notifications").body().size());
    }

    @Test
    void aCommentComesBackAsItWasKept() throws Exception {
        Member maya = professional("Maya");
        long post = maya.share("Mine");

        JsonNode comment = maya.put("/in/{me}/feed/new-comment/" + post, body("content", " First! ", "timestamp", "1999-01-01T00:00:00Z")).body();

        assertEquals("First!", comment.get("content").asString());
        assertEquals("Maya", comment.get("userMadeBy").get("name").asString());
        assertFalse(comment.get("timestamp").asString().startsWith("1999"));
        assertEquals(comment, maya.get("/in/{me}/feed-posts").body().get(0).get("comments").get(0));
        assertEquals(0, maya.get("/in/{me}/notifications").body().size());
    }

    @Test
    void aPostComesWithItsLastCommentsAndTheRestOnRequest() throws Exception {
        Member maya = professional("Maya");
        long post = maya.share("What do you think?");
        maya.share("Nobody says anything about this one");
        for (int number = 1; number <= 23; number++) {
            maya.put("/in/{me}/feed/new-comment/" + post, body("content", "Comment " + number)).body();
        }

        JsonNode shown = find(maya.get("/in/{me}/feed-posts").body(), "content", "What do you think?");
        assertEquals(23, shown.get("commentCount").asInt());
        assertEquals(20, shown.get("comments").size());
        assertEquals("Comment 4", shown.get("comments").get(0).get("content").asString());
        assertEquals("Comment 23", shown.get("comments").get(19).get("content").asString());

        JsonNode all = maya.get("/in/{me}/feed/comments/" + post).body();
        assertEquals(23, all.size());
        assertEquals("Comment 1", all.get(0).get("content").asString());
        assertEquals(shown.get("comments").get(19), all.get(22));
        assertEquals(404, professional("Stranger").get("/in/{me}/feed/comments/" + post).status);
    }

    @Test
    void strangersCannotTouchAPost() throws Exception {
        Member priya = professional("Priya");
        Member stranger = professional("Stranger");
        long post = priya.share("For people I know");

        assertEquals("[]", stranger.get("/in/{me}/feed-posts?with=" + post).text);
        assertEquals(404, stranger.put("/in/{me}/feed/post-interested/" + post, body()).status);
        assertEquals(404, stranger.get("/in/{me}/feed/is-interested/" + post).status);
        assertEquals(404, stranger.put("/in/{me}/feed/new-comment/" + post, body("content", "Hi")).status);
        assertEquals(0, priya.get("/in/{me}/notifications").body().size());
    }

    @Test
    void aPostNeedsWordsButNotTooMany() throws Exception {
        Member maya = professional("Maya");
        assertEquals("Please write something first", maya.upload("/in/{me}/feed/new-post", body("content", "  ")).message());
        String longText = String.join("", Collections.nCopies(256, "a"));
        assertEquals("Please keep it to 255 characters", maya.upload("/in/{me}/feed/new-post", body("content", longText)).message());

        // Who wrote it and when is not up to the person who sends it
        long someoneElse = professional("Priya").id;
        JsonNode post = maya.upload("/in/{me}/feed/new-post", body("content", "Mine", "owner", body("id", someoneElse), "timestamp", "1999-01-01T00:00:00Z")).body();
        assertEquals("Maya", post.get("owner").get("name").asString());
        assertFalse(post.get("timestamp").asString().startsWith("1999"));
    }

    @Test
    void olderPostsComeInTheNextPage() throws Exception {
        Member maya = professional("Maya");
        for (int number = 1; number <= 32; number++) {
            maya.upload("/in/{me}/feed/new-post", body("content", "Post " + number)).body();
        }
        JsonNode first = maya.get("/in/{me}/feed-posts").body();
        assertEquals(30, first.size());
        assertEquals("Post 32", first.get(0).get("content").asString());
        JsonNode second = maya.get("/in/{me}/feed-posts?page=1").body();
        assertEquals("[Post 2, Post 1]", all(second, "content").toString());

        JsonNode fromAnAlert = maya.get("/in/{me}/feed-posts?with=" + second.get(1).get("id")).body();
        assertEquals(31, fromAnAlert.size());
        assertEquals("Post 1", fromAnAlert.get(0).get("content").asString());
        assertEquals(30, maya.get("/in/{me}/feed-posts?with=" + first.get(3).get("id")).body().size());
        assertEquals(32, maya.get("/in/{me}/recommended-posts").body().size());
    }

    @Test
    void relevantPostsStartWithWhatFitsMe() throws Exception {
        Member maya = professional("Maya");
        maya.put("/in/{me}/profile/new-info", body("type", "SKILL", "description", "Spring", "isPublic", 1)).body();
        maya.share("Two backend jobs, Java and Spring");
        maya.share("Our garden party was a success");
        maya.share("Reading list for product managers");

        JsonNode relevant = maya.get("/in/{me}/recommended-posts").body();
        assertEquals("Two backend jobs, Java and Spring", relevant.get(0).get("content").asString());
        assertEquals(3, relevant.size());
        // Asking for them leaves nothing behind that makes other replies grow
        assertFalse(maya.get("/in/{me}").text.contains("garden party"));
    }
}
