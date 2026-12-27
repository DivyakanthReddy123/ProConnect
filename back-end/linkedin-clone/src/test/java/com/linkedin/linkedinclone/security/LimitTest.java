package com.linkedin.linkedinclone.security;

import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LimitTest {

    @Test
    void countsForEachPerson() {
        Limit limit = new Limit(2, Duration.ofHours(1));

        assertTrue(limit.allows(1L));
        assertTrue(limit.allows(1L));
        assertFalse(limit.allows(1L));
        assertTrue(limit.allows(2L));
    }

    @Test
    void startsOverAfterAWhile() throws InterruptedException {
        Limit limit = new Limit(1, Duration.ofMillis(50));

        assertTrue(limit.allows(1L));
        assertFalse(limit.allows(1L));
        Thread.sleep(60);
        assertTrue(limit.allows(1L));
    }
}
