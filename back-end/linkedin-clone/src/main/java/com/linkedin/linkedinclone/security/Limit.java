package com.linkedin.linkedinclone.security;

import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Lets something happen only so often for each person. It counts in memory, so it starts over with the server. */
public class Limit {

    private final int times;
    private final long within;
    private final Map<Long, List<Long>> turns = new HashMap<>();

    public Limit(int times, Duration within) {
        this.times = times;
        this.within = within.toMillis();
    }

    /** Whether it may happen now. A yes counts as one of the times. */
    public synchronized boolean allows(Long person) {
        long now = System.currentTimeMillis();
        turns.values().forEach((past) -> past.removeIf((time) -> time <= now - within));
        turns.values().removeIf(List::isEmpty);
        List<Long> mine = turns.computeIfAbsent(person, (id) -> new ArrayList<>());
        return mine.size() < times && mine.add(now);
    }
}
