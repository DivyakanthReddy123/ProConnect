package com.linkedin.linkedinclone;

import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.concurrent.Callable;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** A list that is longer should not need more trips to the database. */
class TripsToDatabaseTest extends ApiTest {

    @Autowired
    private EntityManagerFactory database;

    @Test
    void longListsTakeAsManyTripsAsShortOnes() throws Exception {
        String[] lists = {"/in/{me}", "/in/{me}/feed-posts", "/in/{me}/recommended-posts", "/in/{me}/jobs", "/in/{me}/recommended-jobs", "/in/{me}/notifications",
                "/in/{me}/network", "/in/{me}/chats", "/in/{me}/unread", "/in/{me}/search/member", "/in/{me}/network/suggestions"};
        Member maya = professional("Maya");
        bringPeople(maya, 2);
        int[] before = new int[lists.length];
        for (int i = 0; i < lists.length; i++) {
            before[i] = trips(maya, lists[i]);
        }
        bringPeople(maya, 8);
        for (int i = 0; i < lists.length; i++) {
            assertEquals(before[i], trips(maya, lists[i]), lists[i]);
            assertTrue(before[i] <= 14, lists[i] + " takes " + before[i]);
        }
    }

    @Test
    void aNewJobTakesTheSameHoweverManyPeopleHearAboutIt() throws Exception {
        Member daniel = recruiter("Daniel");
        int before = trips(() -> daniel.offer("Backend engineer"));
        for (int number = 0; number < 5; number++) {
            professional("Member");
        }
        assertEquals(before, trips(() -> daniel.offer("Frontend engineer")));
    }

    /** People Maya is connected with, who write, comment and like, and who know someone Maya does not know. */
    private void bringPeople(Member maya, int howMany) throws Exception {
        long post = maya.share("Post for " + howMany);
        for (int number = 0; number < howMany; number++) {
            Member person = professional("Member");
            person.connectWith(maya);
            person.post("/in/{me}/chat/" + person.chatWith(maya).get("id") + "/new-message", body("content", "Hello")).body();
            person.connectWith(professional("Member"));
            person.put("/in/{me}/feed/new-comment/" + person.share("Hello"), body("content", "Me again")).body();
            person.put("/in/{me}/feed/new-comment/" + post, body("content", "Hi")).body();
            person.put("/in/{me}/feed/post-interested/" + post, body()).body();
            person.put("/in/{me}/jobs/make-application/" + recruiter("Recruiter").offer("Job"), body()).body();
        }
    }

    private int trips(Member member, String path) throws Exception {
        return trips(() -> member.get(path).body());
    }

    private int trips(Callable<?> request) throws Exception {
        Statistics statistics = database.unwrap(SessionFactory.class).getStatistics();
        long before = statistics.getPrepareStatementCount();
        request.call();
        return (int) (statistics.getPrepareStatementCount() - before);
    }
}
