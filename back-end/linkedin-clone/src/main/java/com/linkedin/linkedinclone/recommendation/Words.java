package com.linkedin.linkedinclone.recommendation;

import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** Compares what someone can do with what a number of texts are about. */
final class Words {

    private final List<Set<String>> texts;
    /** For each word that was asked about, how far it is from the nearest word in every text. */
    private final Map<String, double[]> nearest = new HashMap<>();

    Words(List<String> texts) {
        this.texts = texts.stream().map((text) -> new HashSet<>(of(text))).collect(Collectors.toList());
    }

    static List<String> of(String text) {
        return Arrays.stream(text.toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{N}+#]+")).filter((word) -> !word.isEmpty()).collect(Collectors.toList());
    }

    /** 0 when every word is in the text, up to 1 when nothing in it is like them. Longer words weigh more. */
    double distance(List<String> words, int text) {
        double sum = 0;
        int letters = 0;
        for (String word : words) {
            sum += word.length() * nearest.computeIfAbsent(word, this::toNearest)[text];
            letters += word.length();
        }
        return letters == 0 ? 1 : sum / letters;
    }

    private double[] toNearest(String word) {
        return texts.stream().mapToDouble((text) -> text.contains(word) ? 0 : text.stream().mapToDouble((other) -> apart(word, other)).min().orElse(1)).toArray();
    }

    /** The share of letters that differ. */
    static double apart(String one, String other) {
        return (double) edits(one, other) / Math.max(one.length(), other.length());
    }

    /** How many letters to add, leave out or change to get from one word to the other. */
    static int edits(String one, String other) {
        int[] above = new int[other.length() + 1];
        for (int column = 0; column < above.length; column++) {
            above[column] = column;
        }
        for (int row = 1; row <= one.length(); row++) {
            int[] line = new int[above.length];
            line[0] = row;
            for (int column = 1; column < line.length; column++) {
                int change = above[column - 1] + (one.charAt(row - 1) == other.charAt(column - 1) ? 0 : 1);
                line[column] = Math.min(change, Math.min(above[column], line[column - 1]) + 1);
            }
            above = line;
        }
        return above[other.length()];
    }
}
