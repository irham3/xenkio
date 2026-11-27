export type TestType =
    | 'one-sample-t'
    | 'two-sample-t'
    | 'paired-t'
    | 'one-sample-z'
    | 'two-sample-z'
    | 'chi-square-goodness'
    | 'chi-square-independence'
    | 'one-way-anova'
    | 'pearson-correlation';

export type AlternativeHypothesis = 'two-tailed' | 'left-tailed' | 'right-tailed';

export interface TestDefinition {
    id: TestType;
    label: string;
    description: string;
    category: string;
}

export interface HypothesisTestConfig {
    testType: TestType;
    alpha: number;
    alternative: AlternativeHypothesis;
    // One-sample inputs
    // Kept as typed text so that "-" or "0." can be entered.
    mu0: string;
    sigma: string;
    sigma2: string;
    // Two-sample / paired
    pooled: boolean;
}

export interface DescriptiveStats {
    n: number;
    mean: number;
    std: number;
    se: number;
    min: number;
    max: number;
    median: number;
}

export interface HypothesisTestResult {
    testName: string;
    h0: string;
    h1: string;
    statistic: number;
    statisticLabel: string;
    df?: number;
    pValue: number;
    alpha: number;
    criticalValue?: number;
    criticalValueLabel?: string;
    reject: boolean;
    conclusion: string;
    effect?: { label: string; value: number };
    interval?: { label: string; low: number; high: number };
    warnings?: string[];
    /** Expected counts of a contingency table. */
    expected?: number[][];
    descriptive?: DescriptiveStats[];
    groupLabels?: string[];
    // ANOVA specifics
    ssb?: number;
    ssw?: number;
    sst?: number;
    dfb?: number;
    dfw?: number;
    msb?: number;
    msw?: number;
    // Correlation specifics
    r?: number;
    r2?: number;
}
