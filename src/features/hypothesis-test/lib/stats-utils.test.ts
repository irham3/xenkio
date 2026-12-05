import { describe, expect, it } from 'vitest';
import {
    chiSquareCritical,
    chiSquarePvalue,
    fCritical,
    fPvalue,
    normalCritical,
    normalPvalue,
    runChiSquareGoodness,
    runChiSquareIndependence,
    runOneSampleT,
    runOneSampleZ,
    runOneWayAnova,
    runPairedT,
    runPearsonCorrelation,
    runTwoSampleT,
    tCritical,
    tPvalue,
} from './stats-utils';

const near = (actual: number, expected: number, tolerance = 1e-6) =>
    expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance * Math.max(Math.abs(expected), 1e-300));

describe('distributions against published tables', () => {
    it('critical values', () => {
        near(normalCritical(0.05, 'two-tailed'), 1.959963985);
        near(normalCritical(0.05, 'left-tailed'), -1.644853627);
        near(tCritical(0.05, 10, 'two-tailed'), 2.228138852);
        near(tCritical(0.01, 1, 'two-tailed'), 63.65674116);
        near(tCritical(0.05, 5, 'left-tailed'), -2.015048373);
        near(chiSquareCritical(0.05, 1), 3.841458821);
        near(chiSquareCritical(0.05, 5), 11.07049769);
        near(chiSquareCritical(0.01, 10), 23.20925116);
        near(fCritical(0.05, 2, 12), 3.885293835);
        near(fCritical(0.05, 3, 20), 3.098391212, 1e-5);
        near(fCritical(0.05, 1, 1), 161.4476388);
    });

    it('tail probabilities with closed forms', () => {
        near(normalPvalue(1.959963985, 'two-tailed'), 0.05);
        near(normalPvalue(6, 'right-tailed'), 9.865876450377e-10);
        near(tPvalue(1, 1, 'two-tailed'), 0.5, 1e-9);
        near(tPvalue(2, 2, 'two-tailed'), 1 - 2 / Math.sqrt(6), 1e-9);
        near(tPvalue(2, 2, 'left-tailed'), 0.5 + 1 / Math.sqrt(6), 1e-9);
        near(chiSquarePvalue(100, 2), Math.exp(-50));
        near(fPvalue(7, 2, 20), (1 + 14 / 20) ** -10);
        near(tPvalue(1.959963985, 1e7, 'two-tailed'), 0.05, 1e-5);
    });
});

describe('test runners', () => {
    it('one-sample t', () => {
        const one = runOneSampleT([5, 6, 7, 8, 9], 5, 0.05, 'two-tailed');
        near(one.statistic, Math.sqrt(8));
        const x4 = Math.sqrt(8 / 3);
        near(one.pValue, 2 * (0.5 - (3 / 8) * x4 * (1 - x4 ** 2 / 12)));
    });

    it('one-sample z', () => {
        // mean 10.5, mu0 10, sigma 1, n 4 -> z = 1; two-tailed p = 0.31731051
        const z = runOneSampleZ([10, 10.5, 10.5, 11], 10, 1, 0.05, 'two-tailed');
        near(z.statistic, 1);
        near(z.pValue, 0.3173105079);
    });

    it('two-sample t, Welch and pooled', () => {
        const welch = runTwoSampleT([1, 2, 3, 4, 5], [2, 4, 6, 8, 10], 0.05, 'two-tailed', false);
        near(welch.statistic, -1.897366596);
        near(welch.df ?? 0, 5.882352941);
        near(welch.pValue, 0.1075312, 1e-5);
        const pooled = runTwoSampleT([1, 2, 3, 4, 5], [2, 4, 6, 8, 10], 0.05, 'two-tailed', true);
        expect(pooled.df).toBe(8);
        near(pooled.pValue, 0.0943498, 1e-5);
    });

    it('one-way ANOVA', () => {
        const anova = runOneWayAnova(
            [
                [6, 8, 4, 5, 3, 4],
                [8, 12, 9, 11, 6, 8],
                [13, 9, 11, 8, 7, 12],
            ],
            0.05,
        );
        near(anova.ssb ?? 0, 84);
        near(anova.ssw ?? 0, 68);
        near(anova.statistic, 42 / (68 / 15));
        near(anova.pValue, (1 + (2 * anova.statistic) / 15) ** -7.5);
    });

    it('chi-square tests', () => {
        const fit = runChiSquareGoodness([10, 20, 30], [20, 20, 20], 0.05);
        near(fit.statistic, 10);
        near(fit.pValue, Math.exp(-5));
        const table = runChiSquareIndependence(
            [
                [10, 20],
                [30, 40],
            ],
            0.05,
        );
        near(table.statistic, 50 / 63);
        near(table.pValue, 0.372998, 1e-5);
    });

    it('Pearson correlation', () => {
        const pearson = runPearsonCorrelation([1, 2, 3, 4, 5], [2, 4, 5, 4, 5], 0.05, 'two-tailed');
        near(pearson.r ?? 0, Math.sqrt(0.6));
        near(pearson.statistic, Math.sqrt(4.5));
        near(pearson.pValue, 0.124, 1e-3);
        expect(runPearsonCorrelation([1, 2, 3], [2, 4, 6], 0.05, 'two-tailed').pValue).toBe(0);
    });

    it('refuses degenerate data instead of returning NaN', () => {
        expect(() => runOneSampleT([0.1, 0.1, 0.1], 0, 0.05, 'two-tailed')).toThrow(/zero variance/);
        expect(() => runPairedT([1.1, 2.1, 3.1], [1, 2, 3], 0.05, 'two-tailed')).toThrow(/zero variance/);
        expect(() =>
            runOneWayAnova(
                [
                    [1, 1],
                    [2, 2],
                ],
                0.05,
            ),
        ).toThrow(/zero within-group variance/);
        expect(() => runPearsonCorrelation([1, 1, 1], [1, 2, 3], 0.05, 'two-tailed')).toThrow(/constant/);
        expect(() => runChiSquareGoodness([10, 20], [50, 50], 0.05)).toThrow(/totals must match/);
        expect(() =>
            runChiSquareIndependence(
                [
                    [0, 0],
                    [1, 2],
                ],
                0.05,
            ),
        ).toThrow(/above 0/);
    });
});
