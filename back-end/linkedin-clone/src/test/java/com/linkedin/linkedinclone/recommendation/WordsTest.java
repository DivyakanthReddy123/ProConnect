package com.linkedin.linkedinclone.recommendation;

import org.junit.jupiter.api.Test;

import java.util.Arrays;
import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class WordsTest {

    @Test
    void takesATextApart() {
        assertEquals(Arrays.asList("senior", "c++", "c#", "developer"), Words.of(" Senior C++/C# developer. "));
        assertEquals(Collections.emptyList(), Words.of("?!"));
    }

    @Test
    void countsTheLettersToChange() {
        assertEquals(3, Words.edits("kitten", "sitting"));
        assertEquals(4, Words.edits("", "java"));
        assertEquals(0, Words.edits("java", "java"));
    }

    @Test
    void looksForTheWordsAnywhereInTheText() {
        assertEquals(0, distance("Data analysis", "We need help with the analysis of data"));
        assertEquals(1, distance("java", ""));
        assertTrue(distance("Data analyst", "Data analysis for everyone") < distance("Data analyst", "Soup for everyone"));
        assertTrue(distance("Data analysis in health care", "Data analysis") < 0.6);
    }

    @Test
    void longWordsWeighMoreThanShortOnes() {
        assertTrue(distance("Research and design", "Design research") < distance("Research and design", "Salt and pepper"));
    }

    private static double distance(String words, String text) {
        return new Words(Collections.singletonList(text)).distance(Words.of(words), 0);
    }
}
