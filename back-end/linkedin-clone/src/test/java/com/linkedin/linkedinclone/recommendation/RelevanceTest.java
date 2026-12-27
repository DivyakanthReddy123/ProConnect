package com.linkedin.linkedinclone.recommendation;

import com.linkedin.linkedinclone.repositories.SkillsAndExperienceRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTimeout;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class RelevanceTest {

    private static final long MAYA = 1, PRIYA = 2, OMAR = 3;

    private final List<Object[]> skills = new ArrayList<>();
    private final Map<Long, String> texts = new LinkedHashMap<>();
    private final Map<Long, Map<Long, Integer>> ties = new HashMap<>();
    private Relevance relevance;

    @BeforeEach
    void start() {
        SkillsAndExperienceRepository entries = mock(SkillsAndExperienceRepository.class);
        UserRepository users = mock(UserRepository.class);
        when(entries.findSkills(any())).thenReturn(skills);
        when(users.findJobTitles(any())).thenReturn(Collections.emptyList());
        relevance = new Relevance(entries, users);
        texts.put(10L, "Our garden party was a success");
        texts.put(11L, "Two backend jobs, Java and Spring");
        texts.put(12L, "Reading list for product managers");
        texts.put(13L, "The best soup recipe for winter");
    }

    @Test
    void putsWhatFitsMySkillsFirst() {
        skills.add(new Object[]{MAYA, "java"});
        assertEquals(11L, relevance.rank(MAYA, texts, ties).get(0));

        skills.set(0, new Object[]{MAYA, "Product manager"});
        assertEquals(12L, relevance.rank(MAYA, texts, ties).get(0));
    }

    @Test
    void bringsWhatILikedCloser() {
        ties.put(MAYA, Collections.singletonMap(13L, 3));
        assertEquals(13L, relevance.rank(MAYA, texts, ties).get(0));
    }

    @Test
    void showsNewcomersWhatOthersLike() {
        ties.put(PRIYA, Collections.singletonMap(12L, 3));
        ties.put(OMAR, Collections.singletonMap(12L, 3));
        assertEquals(12L, relevance.rank(MAYA, texts, ties).get(0));
        assertEquals(4, relevance.rank(MAYA, texts, ties).size());
    }

    @Test
    void learnsFromPeopleWithTheSameTaste() {
        // Priya likes what Maya likes and one thing more, and so does Omar with his own taste
        for (long post = 20; post < 26; post++) {
            texts.put(post, "Something else entirely");
        }
        ties.put(MAYA, likes(20, 21, 22));
        ties.put(PRIYA, likes(20, 21, 22, 13));
        ties.put(OMAR, likes(23, 24, 25, 10));

        List<Long> order = relevance.rank(MAYA, texts, ties);

        assertTrue(order.indexOf(13L) < order.indexOf(10L), order.toString());
        assertEquals(3, order.indexOf(13L), order.toString());
    }

    @Test
    void keepsTheOrderWhenThereIsNothingToGoBy() {
        assertEquals("[10, 11, 12, 13]", relevance.rank(MAYA, texts, ties).toString());
        assertEquals("[]", relevance.rank(MAYA, new LinkedHashMap<>(), ties).toString());
    }

    @Test
    void staysQuickWithALotToCompare() {
        for (long person = 1; person <= 200; person++) {
            for (int skill = 0; skill < 12; skill++) {
                skills.add(new Object[]{person, "engineering" + skill * person + " management" + skill * person});
            }
            ties.put(person, likes(100 + person, 101 + person));
        }
        for (long post = 100; post < 300; post++) {
            StringBuilder text = new StringBuilder();
            for (int word = 0; word < 40; word++) {
                text.append("word").append(post * word).append(' ');
            }
            texts.put(post, text.toString());
        }
        // About a second, with room for a slow or busy machine
        assertTimeout(Duration.ofSeconds(20), () -> relevance.rank(MAYA, texts, ties));
    }

    private static Map<Long, Integer> likes(long... posts) {
        Map<Long, Integer> likes = new HashMap<>();
        for (long post : posts) {
            likes.put(post, 3);
        }
        return likes;
    }
}
