'use client';

import { useEffect } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { CopyButton } from '@/components/shared';
import { Choices, ErrorSlip, Example, Leaf, Spread } from '@/components/tools/spread';
import { useYamlValidator } from '../hooks/use-yaml-validator';
import type { YamlValidatorMode } from '../types';

const MODES = [
    { value: 'validate', label: 'Validate & format' },
    { value: 'yaml-to-json', label: 'YAML → JSON' },
    { value: 'json-to-yaml', label: 'JSON → YAML' },
] as const;

const TITLES: Record<YamlValidatorMode, { input: string; output: string }> = {
    validate: { input: 'Input YAML', output: 'Formatted YAML' },
    'yaml-to-json': { input: 'Input YAML', output: 'Output JSON' },
    'json-to-yaml': { input: 'Input JSON', output: 'Output YAML' },
};

const EXAMPLES: Record<YamlValidatorMode, { from: string; to: string }> = {
    validate: { from: 'fruit:   [apple,   pear]', to: 'fruit:\n  - apple\n  - pear' },
    'yaml-to-json': { from: 'fruit: [apple, pear]', to: '{\n  "fruit": [\n    "apple",\n    "pear"\n  ]\n}' },
    'json-to-yaml': { from: '{"fruit": ["apple", "pear"]}', to: 'fruit:\n  - apple\n  - pear' },
};

export function YamlValidatorTool() {
    const { state, result, setInput, setMode, process, loadSample } = useYamlValidator();
    const titles = TITLES[state.mode];
    const example = EXAMPLES[state.mode];
    const output = result?.output ?? '';

    // Auto-process on input change
    useEffect(() => {
        if (!state.input.trim()) return;
        // Large documents wait for a longer pause in typing.
        const timer = setTimeout(() => process(), state.input.length > 200_000 ? 800 : 150);
        return () => clearTimeout(timer);
    }, [state.input, state.mode, process]);

    const handleDownload = () => {
        const json = state.mode === 'yaml-to-json';
        const blob = new Blob([output], { type: json ? 'application/json' : 'text/yaml' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `output-${Date.now()}.${json ? 'json' : 'yaml'}`;
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <Spread
            toolbar={
                <Choices legend="What to do" name="yaml-mode" value={state.mode} options={MODES} onChange={setMode} />
            }
        >
            <Leaf
                title={titles.input}
                htmlFor="yaml-input"
                actions={
                    <button type="button" onClick={loadSample} className="link-action">
                        Use the sample
                    </button>
                }
                foot={`${state.input.length.toLocaleString()} characters`}
            >
                <textarea
                    id="yaml-input"
                    aria-label={titles.input}
                    value={state.input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder={state.mode === 'json-to-yaml' ? 'Paste your JSON' : 'Paste your YAML'}
                    spellCheck={false}
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title={titles.output}
                actions={
                    output && (
                        <>
                            <button type="button" onClick={handleDownload} className="btn-secondary px-4">
                                <DownloadSimple aria-hidden="true" weight="bold" className="size-4" />
                                Download
                            </button>
                            <CopyButton value={output} variant="default" />
                        </>
                    )
                }
                foot={
                    result &&
                    state.input.trim() && (
                        <p role="status">
                            {result.isValid ? 'Valid' : 'Invalid'}
                            {result.isValid && (result.documentCount ?? 0) > 1 && `, ${result.documentCount} documents`}
                            {result.executionTime !== undefined && `, ${result.executionTime.toFixed(1)} ms`}
                        </p>
                    )
                }
            >
                {result?.warnings && result.warnings.length > 0 && (
                    <ul role="status" className="space-y-1 bg-[#ffe08a] px-4 py-2 text-[#0a1a2a]">
                        {result.warnings.map((warning) => (
                            <li key={warning}>{warning}</li>
                        ))}
                    </ul>
                )}
                {result && !result.isValid && result.error ? (
                    <ErrorSlip>
                        <p>
                            {result.error.line !== undefined
                                ? `Error at line ${result.error.line}, column ${result.error.column ?? '?'}`
                                : 'Parse error'}
                        </p>
                        <p className="break-words">
                            {result.error.message.replace(/^YAMLException:\s*/, '').replace(/\n[\s\S]*/g, '')}
                        </p>
                    </ErrorSlip>
                ) : output ? (
                    <pre tabIndex={0} aria-label={titles.output} className="ruled break-words whitespace-pre-wrap">
                        {output}
                    </pre>
                ) : (
                    !state.input.trim() && (
                        <Example from={example.from} to={example.to} onTry={() => setInput(example.from)} />
                    )
                )}
            </Leaf>
        </Spread>
    );
}
