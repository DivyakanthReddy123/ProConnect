package com.linkedin.linkedinclone.recommendation;

import com.linkedin.linkedinclone.repositories.SkillsAndExperienceRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Puts posts or jobs in the order that suits someone best.
 * It starts with how far their skills and job title are from the text, and what they did with it, such as a like, brings it closer.
 * What people with a similar taste are close to counts just as much. Nothing is stored: the order is worked out when someone asks.
 */
@Component
@RequiredArgsConstructor
public class Relevance {

    /** The more people and skills are compared, the longer someone waits. */
    private static final int MOST_OTHERS = 50;
    private static final int MOST_SKILLS = 10;

    private final SkillsAndExperienceRepository entryRepository;
    private final UserRepository userRepository;

    /**
     * @param texts what there is to choose from, in the order to keep where nothing sets things apart
     * @param ties  for each person, how many times closer something is because of what they did with it
     * @return the ids from the texts, the best first
     */
    public List<Long> rank(Long readerId, Map<Long, String> texts, Map<Long, Map<Long, Integer>> ties) {
        List<Long> ids = new ArrayList<>(texts.keySet());
        if (ids.size() < 2) {
            return ids;
        }
        List<Long> people = new ArrayList<>(Collections.singletonList(readerId));
        ties.keySet().stream().filter((person) -> !person.equals(readerId))
                .sorted(Comparator.comparing((Long person) -> -ties.get(person).size()).thenComparing(Comparator.naturalOrder()))
                .limit(MOST_OTHERS).forEach(people::add);
        Map<Long, List<List<String>>> skills = skillsOf(people);
        Words words = new Words(new ArrayList<>(texts.values()));

        double[][] known = new double[people.size()][ids.size()];
        for (int row = 0; row < known.length; row++) {
            Long person = people.get(row);
            List<List<String>> about = skills.getOrDefault(person, Collections.emptyList());
            // What the reader thinks of something is worked out below. For everyone else, no sign of interest means none.
            double unknown = row == 0 ? Double.NaN : 1;
            for (int column = 0; column < ids.size(); column++) {
                Integer tie = ties.getOrDefault(person, Collections.emptyMap()).get(ids.get(column));
                double distance = about.isEmpty() ? (tie == null ? unknown : 1) : distance(about, words, column);
                known[row][column] = tie == null ? distance : distance / tie;
            }
        }
        double[] guessed = Factorization.fill(known)[0];
        Map<Long, Double> scores = new HashMap<>();
        for (int column = 0; column < guessed.length; column++) {
            double mine = known[0][column];
            scores.put(ids.get(column), Double.isNaN(mine) ? guessed[column] : (mine + guessed[column]) / 2);
        }
        ids.sort(Comparator.comparing(scores::get));
        return ids;
    }

    private static double distance(List<List<String>> skills, Words words, int text) {
        return skills.stream().mapToDouble((skill) -> words.distance(skill, text)).average().orElse(1);
    }

    private Map<Long, List<List<String>>> skillsOf(List<Long> people) {
        Map<Long, List<List<String>>> skills = new HashMap<>();
        userRepository.findJobTitles(people).forEach((title) -> note(skills, title));
        entryRepository.findSkills(people).forEach((skill) -> note(skills, skill));
        return skills;
    }

    private static void note(Map<Long, List<List<String>>> skills, Object[] personAndText) {
        List<String> words = Words.of((String) personAndText[1]);
        List<List<String>> already = skills.computeIfAbsent((Long) personAndText[0], (person) -> new ArrayList<>());
        if (!words.isEmpty() && already.size() < MOST_SKILLS) {
            already.add(words);
        }
    }
}
