import type { TestType } from '../types';

export function getTestFlags(testType: TestType) {
    return {
        needsGroup2: testType === 'two-sample-t' || testType === 'two-sample-z',
        needsMu0: testType === 'one-sample-t' || testType === 'one-sample-z',
        needsSigma: testType === 'one-sample-z' || testType === 'two-sample-z',
        needsPooled: testType === 'two-sample-t',
        needsAlt:
            testType !== 'chi-square-goodness' &&
            testType !== 'chi-square-independence' &&
            testType !== 'one-way-anova',
        needsContingency: testType === 'chi-square-independence',
        needsObsExp: testType === 'chi-square-goodness',
        needsAnova: testType === 'one-way-anova',
        isPairedOrCorr: testType === 'paired-t' || testType === 'pearson-correlation',
    };
}
