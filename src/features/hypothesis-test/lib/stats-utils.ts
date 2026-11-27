import type { DescriptiveStats, HypothesisTestResult, AlternativeHypothesis } from '../types';

// ── Descriptive stats ──────────────────────────────────────────────────────

export function descriptive(data: number[]): DescriptiveStats {
    const n = data.length;
    const sorted = [...data].sort((a, b) => a - b);
    const min = sorted[0];
    const max = sorted[n - 1];
    // Identical values must give exactly zero variance (the mean of three 0.1s is not 0.1).
    const isConstant = min === max;
    const mean = isConstant ? min : data.reduce((a, b) => a + b, 0) / n;
    const median =
        n % 2 === 0 ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 : sorted[Math.floor(n / 2)];
    const variance = data.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1);
    const std = Math.sqrt(variance);
    return { n, mean, std, se: std / Math.sqrt(n), min, max, median };
}

// ── Special functions ─────────────────────────────────────────────────────

const MAX_ITERATIONS = 10000;
const TOLERANCE = 1e-15;
const TINY = 1e-300;

const notZero = (v: number) => (Math.abs(v) < TINY ? TINY : v);

function lgamma(x: number): number {
    const coef = [
        76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155,
        0.001208650973866179, -0.000005395239384953,
    ];
    let y = x;
    let tmp = x + 5.5;
    tmp -= (x + 0.5) * Math.log(tmp);
    let ser = 1.000000000190015;
    for (const c of coef) ser += c / ++y;
    return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

/** Continued fraction for the incomplete beta function (modified Lentz). */
function betaCf(a: number, b: number, x: number): number {
    const qab = a + b;
    const qap = a + 1;
    const qam = a - 1;
    let c = 1;
    let d = 1 / notZero(1 - (qab * x) / qap);
    let h = d;
    for (let m = 1; m <= MAX_ITERATIONS; m++) {
        const m2 = 2 * m;
        let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
        d = 1 / notZero(1 + aa * d);
        c = notZero(1 + aa / c);
        h *= d * c;
        aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
        d = 1 / notZero(1 + aa * d);
        c = notZero(1 + aa / c);
        const del = d * c;
        h *= del;
        if (Math.abs(del - 1) < TOLERANCE) break;
    }
    return h;
}

/** Regularized incomplete beta function I_x(a, b). */
function betai(a: number, b: number, x: number): number {
    if (x < 0 || x > 1) return NaN;
    if (x === 0 || x === 1) return x;
    const front = Math.exp(
        a * Math.log(x) + b * Math.log1p(-x) - lgamma(a) - lgamma(b) + lgamma(a + b),
    );
    return x < (a + 1) / (a + b + 2)
        ? (front * betaCf(a, b, x)) / a
        : 1 - (front * betaCf(b, a, 1 - x)) / b;
}

/** Regularized upper incomplete gamma function Q(a, x). */
function gammaQ(a: number, x: number): number {
    if (x <= 0) return 1;
    const front = Math.exp(-x + a * Math.log(x) - lgamma(a));
    if (x < a + 1) {
        // Series for the lower function P, which is the smaller side here.
        let term = 1 / a;
        let sum = term;
        for (let n = 1; n < MAX_ITERATIONS; n++) {
            term *= x / (a + n);
            sum += term;
            if (term < sum * TOLERANCE) break;
        }
        return 1 - sum * front;
    }
    // Continued fraction for Q keeps tiny tail probabilities accurate.
    let b = x + 1 - a;
    let c = 1 / TINY;
    let d = 1 / b;
    let h = d;
    for (let i = 1; i <= MAX_ITERATIONS; i++) {
        const an = -i * (i - a);
        b += 2;
        d = 1 / notZero(an * d + b);
        c = notZero(b + an / c);
        h *= d * c;
        if (Math.abs(d * c - 1) < TOLERANCE) break;
    }
    return front * h;
}

/** Finds x >= 0 where a decreasing tail probability equals `target`. */
function inverseTail(tail: (x: number) => number, target: number): number {
    let low = 0;
    let high = 1;
    while (tail(high) > target && high < 1e12) {
        low = high;
        high *= 2;
    }
    for (let i = 0; i < 100; i++) {
        const mid = (low + high) / 2;
        if (tail(mid) > target) low = mid;
        else high = mid;
    }
    return (low + high) / 2;
}

/** Critical value for a symmetric distribution; negative for a left-tailed test. */
function symmetricCritical(
    upperTail: (x: number) => number,
    alpha: number,
    alt: AlternativeHypothesis,
): number {
    const value = inverseTail(upperTail, alt === 'two-tailed' ? alpha / 2 : alpha);
    return alt === 'left-tailed' ? -value : value;
}

// ── Normal distribution (standard) ────────────────────────────────────────

/** P(Z > z). */
function normalTail(z: number): number {
    const tail = 0.5 * gammaQ(0.5, (z * z) / 2);
    return z >= 0 ? tail : 1 - tail;
}

export function normalPvalue(z: number, alt: AlternativeHypothesis): number {
    if (alt === 'two-tailed') return 2 * normalTail(Math.abs(z));
    return normalTail(alt === 'right-tailed' ? z : -z);
}

export function normalCritical(alpha: number, alt: AlternativeHypothesis): number {
    return symmetricCritical(normalTail, alpha, alt);
}

// ── t-distribution ────────────────────────────────────────────────────────

/** p-value from a t statistic with df degrees of freedom. */
export function tPvalue(t: number, df: number, alt: AlternativeHypothesis): number {
    const oneTail = 0.5 * betai(df / 2, 0.5, df / (df + t * t));
    if (alt === 'two-tailed') return 2 * oneTail;
    if (alt === 'right-tailed') return t >= 0 ? oneTail : 1 - oneTail;
    return t <= 0 ? oneTail : 1 - oneTail;
}

export function tCritical(alpha: number, df: number, alt: AlternativeHypothesis): number {
    return symmetricCritical((t) => tPvalue(t, df, 'right-tailed'), alpha, alt);
}

// ── Chi-square distribution ────────────────────────────────────────────────

export function chiSquarePvalue(chi2: number, df: number): number {
    return gammaQ(df / 2, chi2 / 2);
}

export function chiSquareCritical(alpha: number, df: number): number {
    return inverseTail((x) => chiSquarePvalue(x, df), alpha);
}

// ── F-distribution ─────────────────────────────────────────────────────────

export function fPvalue(f: number, df1: number, df2: number): number {
    return betai(df2 / 2, df1 / 2, df2 / (df2 + df1 * f));
}

export function fCritical(alpha: number, df1: number, df2: number): number {
    return inverseTail((f) => fPvalue(f, df1, df2), alpha);
}

// ── Individual test runners ────────────────────────────────────────────────

function altLabel(alt: AlternativeHypothesis): string {
    return alt === 'two-tailed' ? '≠' : alt === 'right-tailed' ? '>' : '<';
}

function criticalValueLabel(cv: number, alt: AlternativeHypothesis): string {
    return alt === 'two-tailed' ? `±${cv.toFixed(4)}` : cv.toFixed(4);
}

const ZERO_VARIANCE = 'all values are identical (zero variance), so the test statistic is undefined.';

/** "differs from" / "is greater than" / "is less than", following the alternative. */
function relation(alt: AlternativeHypothesis): string {
    if (alt === 'two-tailed') return 'differs from';
    return alt === 'right-tailed' ? 'is greater than' : 'is less than';
}

function conclude(reject: boolean, claim: string, alpha: number): string {
    return reject
        ? `Reject H₀. Sufficient evidence that ${claim} (α=${alpha}).`
        : `Fail to reject H₀. Insufficient evidence that ${claim} (α=${alpha}).`;
}

/** Two-sided confidence interval at level 1 − α. */
function confidenceInterval(
    parameter: string,
    estimate: number,
    margin: number,
    alpha: number,
) {
    return {
        label: `${Math.round((1 - alpha) * 100)}% CI for ${parameter}`,
        low: estimate - margin,
        high: estimate + margin,
    };
}

function lowCountWarnings(expected: number[]): string[] {
    const low = expected.filter((e) => e < 5).length;
    return low === 0
        ? []
        : [`${low} of ${expected.length} expected counts are below 5, so the chi-square approximation may be unreliable.`];
}

export function runOneSampleT(
    data: number[],
    mu0: number,
    alpha: number,
    alt: AlternativeHypothesis,
): HypothesisTestResult {
    const s = descriptive(data);
    if (s.std === 0) throw new Error(`The data: ${ZERO_VARIANCE}`);
    const t = (s.mean - mu0) / s.se;
    const df = s.n - 1;
    const pValue = tPvalue(t, df, alt);
    const cv = tCritical(alpha, df, alt);
    const reject = pValue < alpha;
    return {
        testName: 'One-Sample t-Test',
        h0: `μ = ${mu0}`,
        h1: `μ ${altLabel(alt)} ${mu0}`,
        statistic: t,
        statisticLabel: 't',
        df,
        pValue,
        alpha,
        criticalValue: cv,
        criticalValueLabel: criticalValueLabel(cv, alt),
        reject,
        conclusion: conclude(reject, `the population mean ${relation(alt)} ${mu0}`, alpha),
        effect: { label: "Cohen's d", value: (s.mean - mu0) / s.std },
        interval: confidenceInterval('μ', s.mean, tCritical(alpha, df, 'two-tailed') * s.se, alpha),
        descriptive: [s],
        groupLabels: ['Data'],
    };
}

export function runTwoSampleT(
    g1: number[],
    g2: number[],
    alpha: number,
    alt: AlternativeHypothesis,
    pooled: boolean,
): HypothesisTestResult {
    const s1 = descriptive(g1);
    const s2 = descriptive(g2);
    if (s1.std === 0 && s2.std === 0) throw new Error(`Both groups: ${ZERO_VARIANCE}`);
    const difference = s1.mean - s2.mean;
    const pooledVariance =
        ((s1.n - 1) * s1.std ** 2 + (s2.n - 1) * s2.std ** 2) / (s1.n + s2.n - 2);
    let se: number, df: number;
    if (pooled) {
        se = Math.sqrt(pooledVariance * (1 / s1.n + 1 / s2.n));
        df = s1.n + s2.n - 2;
    } else {
        // Welch
        const v1 = s1.std ** 2 / s1.n;
        const v2 = s2.std ** 2 / s2.n;
        se = Math.sqrt(v1 + v2);
        df = (v1 + v2) ** 2 / (v1 ** 2 / (s1.n - 1) + v2 ** 2 / (s2.n - 1));
    }
    const t = difference / se;
    const pValue = tPvalue(t, df, alt);
    const cv = tCritical(alpha, df, alt);
    const reject = pValue < alpha;
    return {
        testName: `Two-Sample t-Test (${pooled ? 'Pooled' : 'Welch'})`,
        h0: 'μ₁ = μ₂',
        h1: `μ₁ ${altLabel(alt)} μ₂`,
        statistic: t,
        statisticLabel: 't',
        df,
        pValue,
        alpha,
        criticalValue: cv,
        criticalValueLabel: criticalValueLabel(cv, alt),
        reject,
        conclusion: conclude(reject, `the mean of Group 1 ${relation(alt)} the mean of Group 2`, alpha),
        effect: { label: "Cohen's d (pooled SD)", value: difference / Math.sqrt(pooledVariance) },
        interval: confidenceInterval('μ₁ − μ₂', difference, tCritical(alpha, df, 'two-tailed') * se, alpha),
        descriptive: [s1, s2],
        groupLabels: ['Group 1', 'Group 2'],
    };
}

export function runPairedT(
    before: number[],
    after: number[],
    alpha: number,
    alt: AlternativeHypothesis,
): HypothesisTestResult {
    const diffs = before.map((b, i) => b - after[i]);
    const s = descriptive(diffs);
    // Equal differences such as 1.1−1.0 and 2.1−2.0 differ only by rounding noise.
    const noise = 8 * Number.EPSILON * Math.max(...[...before, ...after].map(Math.abs));
    if (s.max - s.min <= noise) throw new Error('Every pair has the same difference (zero variance), so the test statistic is undefined.');
    const t = s.mean / s.se;
    const df = s.n - 1;
    const pValue = tPvalue(t, df, alt);
    const cv = tCritical(alpha, df, alt);
    const reject = pValue < alpha;
    return {
        testName: 'Paired t-Test',
        h0: 'μd = 0',
        h1: `μd ${altLabel(alt)} 0`,
        statistic: t,
        statisticLabel: 't',
        df,
        pValue,
        alpha,
        criticalValue: cv,
        criticalValueLabel: criticalValueLabel(cv, alt),
        reject,
        conclusion: conclude(reject, `the mean difference (before − after) ${relation(alt)} 0`, alpha),
        effect: { label: "Cohen's d (differences)", value: s.mean / s.std },
        interval: confidenceInterval('μd', s.mean, tCritical(alpha, df, 'two-tailed') * s.se, alpha),
        descriptive: [descriptive(before), descriptive(after), s],
        groupLabels: ['Before', 'After', 'Difference (d)'],
    };
}

export function runOneSampleZ(
    data: number[],
    mu0: number,
    sigma: number,
    alpha: number,
    alt: AlternativeHypothesis,
): HypothesisTestResult {
    const s = descriptive(data);
    const se = sigma / Math.sqrt(s.n);
    const z = (s.mean - mu0) / se;
    const pValue = normalPvalue(z, alt);
    const cv = normalCritical(alpha, alt);
    const reject = pValue < alpha;
    const label = altLabel(alt);
    return {
        testName: 'One-Sample Z-Test',
        h0: `μ = ${mu0}`,
        h1: `μ ${label} ${mu0}`,
        statistic: z,
        statisticLabel: 'z',
        pValue,
        alpha,
        criticalValue: cv,
        criticalValueLabel: criticalValueLabel(cv, alt),
        reject,
        conclusion: conclude(reject, `the population mean ${relation(alt)} ${mu0}`, alpha),
        effect: { label: "Cohen's d", value: (s.mean - mu0) / sigma },
        interval: confidenceInterval('μ', s.mean, normalCritical(alpha, 'two-tailed') * se, alpha),
        descriptive: [s],
        groupLabels: ['Data'],
    };
}

export function runTwoSampleZ(
    g1: number[],
    g2: number[],
    sigma1: number,
    sigma2: number,
    alpha: number,
    alt: AlternativeHypothesis,
): HypothesisTestResult {
    const s1 = descriptive(g1);
    const s2 = descriptive(g2);
    const se = Math.sqrt(sigma1 ** 2 / s1.n + sigma2 ** 2 / s2.n);
    const z = (s1.mean - s2.mean) / se;
    const pValue = normalPvalue(z, alt);
    const cv = normalCritical(alpha, alt);
    const reject = pValue < alpha;
    const label = altLabel(alt);
    return {
        testName: 'Two-Sample Z-Test',
        h0: 'μ₁ = μ₂',
        h1: `μ₁ ${label} μ₂`,
        statistic: z,
        statisticLabel: 'z',
        pValue,
        alpha,
        criticalValue: cv,
        criticalValueLabel: criticalValueLabel(cv, alt),
        reject,
        conclusion: conclude(reject, `the mean of Group 1 ${relation(alt)} the mean of Group 2`, alpha),
        effect: {
            label: "Cohen's d (σ)",
            value: (s1.mean - s2.mean) / Math.sqrt((sigma1 ** 2 + sigma2 ** 2) / 2),
        },
        interval: confidenceInterval('μ₁ − μ₂', s1.mean - s2.mean, normalCritical(alpha, 'two-tailed') * se, alpha),
        descriptive: [s1, s2],
        groupLabels: ['Group 1', 'Group 2'],
    };
}

export function runChiSquareGoodness(
    observed: number[],
    expected: number[],
    alpha: number,
): HypothesisTestResult {
    if (observed.length < 2) throw new Error('At least 2 categories are required.');
    if (observed.length !== expected.length) {
        throw new Error('The number of observed and expected values must match.');
    }
    if (observed.some((o) => o < 0)) throw new Error('Observed counts cannot be negative.');
    if (expected.some((e) => e <= 0)) throw new Error('Expected values must be > 0.');
    const total = observed.reduce((a, b) => a + b, 0);
    const expectedTotal = expected.reduce((a, b) => a + b, 0);
    // The test compares counts with the same total; 0.1% allows for rounded expected values.
    if (Math.abs(total - expectedTotal) > 0.001 * expectedTotal) {
        throw new Error(
            `Observed (${Number(total.toFixed(4))}) and expected (${Number(expectedTotal.toFixed(4))}) totals must match. Enter expected counts, not percentages.`,
        );
    }
    const chi2 = observed.reduce((acc, o, i) => acc + (o - expected[i]) ** 2 / expected[i], 0);
    const df = observed.length - 1;
    const pValue = chiSquarePvalue(chi2, df);
    const cv = chiSquareCritical(alpha, df);
    const reject = pValue < alpha;
    return {
        testName: 'Chi-Square Goodness-of-Fit',
        h0: 'Data follows the expected distribution',
        h1: 'Data does not follow the expected distribution',
        statistic: chi2,
        statisticLabel: 'χ²',
        df,
        pValue,
        alpha,
        criticalValue: cv,
        criticalValueLabel: cv.toFixed(4),
        reject,
        conclusion: conclude(reject, 'the data differ from the expected distribution', alpha),
        effect: { label: "Cohen's w", value: Math.sqrt(chi2 / total) },
        warnings: lowCountWarnings(expected),
    };
}

export function runChiSquareIndependence(
    table: number[][],
    alpha: number,
): HypothesisTestResult {
    const rows = table.length;
    const cols = table[0]?.length ?? 0;
    if (rows < 2 || cols < 2) throw new Error('The table needs at least 2 rows and 2 columns.');
    if (table.some((r) => r.length !== cols)) {
        throw new Error('All rows must have the same number of columns.');
    }
    if (table.some((r) => r.some((v) => v < 0))) throw new Error('Counts cannot be negative.');
    const rowSums = table.map((r) => r.reduce((a, b) => a + b, 0));
    const colSums = Array.from({ length: cols }, (_, j) =>
        table.reduce((a, r) => a + r[j], 0),
    );
    if ([...rowSums, ...colSums].some((sum) => sum === 0)) {
        throw new Error('Every row and column needs a total above 0.');
    }
    const total = rowSums.reduce((a, b) => a + b, 0);
    const expected = rowSums.map((rowSum) => colSums.map((colSum) => (rowSum * colSum) / total));
    let chi2 = 0;
    for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
            chi2 += (table[i][j] - expected[i][j]) ** 2 / expected[i][j];
        }
    }
    const df = (rows - 1) * (cols - 1);
    const pValue = chiSquarePvalue(chi2, df);
    const cv = chiSquareCritical(alpha, df);
    const reject = pValue < alpha;
    const warnings = lowCountWarnings(expected.flat());
    if (df === 1) warnings.push('Pearson chi-square without the Yates continuity correction.');
    return {
        testName: 'Chi-Square Test of Independence',
        h0: 'Both variables are independent',
        h1: 'Both variables are not independent (there is an association)',
        statistic: chi2,
        statisticLabel: 'χ²',
        df,
        pValue,
        alpha,
        criticalValue: cv,
        criticalValueLabel: cv.toFixed(4),
        reject,
        conclusion: conclude(reject, 'the two variables are associated', alpha),
        effect: { label: "Cramér's V", value: Math.sqrt(chi2 / (total * Math.min(rows - 1, cols - 1))) },
        expected,
        warnings,
    };
}

export function runOneWayAnova(
    groups: number[][],
    alpha: number,
): HypothesisTestResult {
    const k = groups.length;
    const stats = groups.map(descriptive);
    const nTotal = stats.reduce((a, s) => a + s.n, 0);
    const grandMean = stats.reduce((a, s) => a + s.mean * s.n, 0) / nTotal;
    const ssb = stats.reduce((a, s) => a + s.n * (s.mean - grandMean) ** 2, 0);
    const ssw = stats.reduce(
        (acc, s, gi) => acc + groups[gi].reduce((a, v) => a + (v - s.mean) ** 2, 0),
        0,
    );
    if (stats.every((s) => s.std === 0)) {
        throw new Error('Values within every group are identical (zero within-group variance), so F is undefined.');
    }
    const sst = ssb + ssw;
    const dfb = k - 1;
    const dfw = nTotal - k;
    const msb = ssb / dfb;
    const msw = ssw / dfw;
    const f = msb / msw;
    const pValue = fPvalue(f, dfb, dfw);
    const cv = fCritical(alpha, dfb, dfw);
    const reject = pValue < alpha;
    return {
        testName: 'One-Way ANOVA',
        h0: 'μ₁ = μ₂ = ... = μₖ (all means are equal)',
        h1: 'At least one mean is different',
        statistic: f,
        statisticLabel: 'F',
        df: dfb,
        pValue,
        alpha,
        criticalValue: cv,
        criticalValueLabel: cv.toFixed(4),
        reject,
        conclusion: conclude(reject, 'at least one group mean differs', alpha),
        effect: { label: 'η² (eta squared)', value: ssb / sst },
        descriptive: stats,
        groupLabels: groups.map((_, i) => `Group ${i + 1}`),
        ssb,
        ssw,
        sst,
        dfb,
        dfw,
        msb,
        msw,
    };
}

export function runPearsonCorrelation(
    x: number[],
    y: number[],
    alpha: number,
    alt: AlternativeHypothesis,
): HypothesisTestResult {
    const n = x.length;
    const sx = descriptive(x);
    const sy = descriptive(y);
    if (sx.std === 0 || sy.std === 0) {
        throw new Error('X and Y both need values that vary; correlation is undefined for a constant.');
    }
    const cov = x.reduce((a, xi, i) => a + (xi - sx.mean) * (y[i] - sy.mean), 0) / (n - 1);
    // Rounding can push a perfect correlation just past ±1.
    const r = Math.max(-1, Math.min(1, cov / (sx.std * sy.std)));
    const r2 = r * r;
    const t = (r * Math.sqrt(n - 2)) / Math.sqrt(1 - r2);
    const df = n - 2;
    const pValue = tPvalue(t, df, alt);
    const cv = tCritical(alpha, df, alt);
    const reject = pValue < alpha;
    const kind = { 'two-tailed': 'a', 'right-tailed': 'a positive', 'left-tailed': 'a negative' }[alt];
    // Fisher z interval; it needs more than 3 pairs.
    const margin = normalCritical(alpha, 'two-tailed') / Math.sqrt(n - 3);
    return {
        testName: 'Pearson Correlation',
        h0: 'ρ = 0 (no linear correlation)',
        h1: `ρ ${altLabel(alt)} 0`,
        statistic: t,
        statisticLabel: 't',
        df,
        pValue,
        alpha,
        criticalValue: cv,
        criticalValueLabel: criticalValueLabel(cv, alt),
        reject,
        conclusion: conclude(reject, `there is ${kind} linear correlation (r = ${r.toFixed(4)})`, alpha),
        interval:
            n > 3
                ? {
                      label: `${Math.round((1 - alpha) * 100)}% CI for ρ`,
                      low: Math.tanh(Math.atanh(r) - margin),
                      high: Math.tanh(Math.atanh(r) + margin),
                  }
                : undefined,
        descriptive: [sx, sy],
        groupLabels: ['X', 'Y'],
        r,
        r2,
    };
}
