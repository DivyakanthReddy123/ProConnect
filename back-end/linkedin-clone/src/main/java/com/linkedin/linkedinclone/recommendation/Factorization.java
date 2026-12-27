package com.linkedin.linkedinclone.recommendation;

import java.util.Arrays;
import java.util.Random;
import java.util.function.IntToDoubleFunction;

/**
 * Fills the gaps in a table of people and things (matrix factorization). It starts with what people think of each thing on average,
 * then looks for two traits of everyone and everything that explain the rest. Where little is known, it stays close to the average.
 */
final class Factorization {

    private static final int ROUNDS = 30;
    /** Keeps traits small where little is known. */
    private static final double RESTRAINT = 0.1;

    private Factorization() {
    }

    /**
     * A row for each person and a column for each thing, with how far apart they are: from 0 to 1.
     * NaN stands for what is not known, which is most often far.
     */
    static double[][] fill(double[][] known) {
        int columns = known[0].length;
        double average = Arrays.stream(known).flatMapToDouble(Arrays::stream).map((value) -> Double.isNaN(value) ? 1 : value).average().orElse(1);
        double[] usual = new double[columns];
        for (int column = 0; column < columns; column++) {
            usual[column] = average + leaning(known, column, average);
        }

        double[][] people = new double[known.length][];
        double[][] things = new double[columns][];
        // The same start every time, so the order on the page only changes when something did
        Random random = new Random(1);
        for (int column = 0; column < columns; column++) {
            things[column] = new double[]{random.nextDouble(), random.nextDouble()};
        }
        for (int round = 0; round < ROUNDS; round++) {
            for (int row = 0; row < people.length; row++) {
                double[] values = known[row];
                people[row] = fit(things, (column) -> values[column] - usual[column]);
            }
            for (int column = 0; column < columns; column++) {
                int of = column;
                things[column] = fit(people, (row) -> known[row][of] - usual[of]);
            }
        }

        double[][] filled = new double[people.length][columns];
        for (int row = 0; row < people.length; row++) {
            for (int column = 0; column < columns; column++) {
                filled[row][column] = usual[column] + people[row][0] * things[column][0] + people[row][1] * things[column][1];
            }
        }
        return filled;
    }

    /** How far a thing is from the average, less so when few people have an opinion. */
    private static double leaning(double[][] known, int column, double average) {
        double sum = 0;
        int count = 1;
        for (double[] row : known) {
            if (!Double.isNaN(row[column])) {
                sum += row[column] - average;
                count++;
            }
        }
        return sum / count;
    }

    /** The two traits that explain the known values best, given the traits on the other side (least squares). */
    private static double[] fit(double[][] others, IntToDoubleFunction known) {
        double aa = RESTRAINT, ab = 0, bb = RESTRAINT, a = 0, b = 0;
        for (int i = 0; i < others.length; i++) {
            double value = known.applyAsDouble(i);
            if (!Double.isNaN(value)) {
                double[] other = others[i];
                aa += other[0] * other[0];
                ab += other[0] * other[1];
                bb += other[1] * other[1];
                a += value * other[0];
                b += value * other[1];
            }
        }
        double whole = aa * bb - ab * ab;
        return new double[]{(bb * a - ab * b) / whole, (aa * b - ab * a) / whole};
    }
}
