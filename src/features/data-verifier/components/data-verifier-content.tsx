'use client';

import { useDataVerifier } from '../hooks/use-data-verifier';
import { InputStep } from './input-step';
import { ConfigStep } from './config-step';
import { ResultsStep } from './results-step';

export function DataVerifierContent() {
    const verifier = useDataVerifier();
    const { project, hasRun } = verifier;

    if (!project) return <InputStep verifier={verifier} />;
    if (!hasRun) return <ConfigStep verifier={verifier} project={project} />;
    return <ResultsStep verifier={verifier} project={project} />;
}
