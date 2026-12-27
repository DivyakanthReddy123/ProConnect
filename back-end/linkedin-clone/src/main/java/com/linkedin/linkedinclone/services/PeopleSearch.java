package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.dto.PersonView;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Finds people by the start of any word in their name, work or city.
 * When nobody fits, it forgives one slip of the finger in each longer word of a name.
 */
final class PeopleSearch {

    private static final Comparator<PersonView> BY_NAME = Comparator.comparing(PeopleSearch::nameOf);

    private PeopleSearch() {
    }

    static List<PersonView> find(List<PersonView> people, String query) {
        List<String> words = wordsOf(query);
        if (words.isEmpty()) {
            return Collections.emptyList();
        }
        List<PersonView> exact = only(people, (person) -> {
            List<String> about = wordsOf(person.getName(), person.getSurname(), person.getCurrentJob(), person.getCurrentCompany(), person.getCity());
            return words.stream().allMatch((word) -> about.stream().anyMatch((part) -> part.startsWith(word)));
        });
        return !exact.isEmpty() ? exact : only(people, (person) -> {
            List<String> name = wordsOf(nameOf(person));
            return words.stream().allMatch((word) -> word.length() > 3 && name.stream().anyMatch((part) -> oneSlip(word, part)));
        });
    }

    private static List<PersonView> only(List<PersonView> people, Predicate<PersonView> fits) {
        return people.stream().filter(fits).sorted(BY_NAME).collect(Collectors.toList());
    }

    static String nameOf(PersonView person) {
        return (person.getName() + " " + person.getSurname()).trim();
    }

    /** Lower case words without accents, so "jose" finds "José". */
    private static List<String> wordsOf(String... texts) {
        String all = Stream.of(texts).filter(Objects::nonNull).collect(Collectors.joining(" ")).toLowerCase(Locale.ROOT);
        String plain = Normalizer.normalize(all, Normalizer.Form.NFD).replaceAll("\\p{M}+", "").replaceAll("[^\\p{L}\\p{N}]+", " ").trim();
        return plain.isEmpty() ? Collections.emptyList() : Arrays.asList(plain.split(" "));
    }

    /** True when one letter was added, left out, changed or swapped with the next. */
    private static boolean oneSlip(String a, String b) {
        int start = 0;
        while (start < a.length() && start < b.length() && a.charAt(start) == b.charAt(start)) {
            start++;
        }
        String left = a.substring(start);
        String right = b.substring(start);
        return rest(left, 1).equals(right) || left.equals(rest(right, 1)) || rest(left, 1).equals(rest(right, 1))
                || (left.length() > 1 && right.length() > 1 && left.charAt(0) == right.charAt(1) && left.charAt(1) == right.charAt(0)
                && rest(left, 2).equals(rest(right, 2)));
    }

    private static String rest(String text, int from) {
        return text.length() < from ? "" : text.substring(from);
    }
}
