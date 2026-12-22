'use client';

import { Choices, Spread } from '@/components/tools/spread';
import { TokenInputPanel } from '@/features/jwt-debugger/components/token-input-panel';
import { DecodedOutputPanel } from '@/features/jwt-debugger/components/decoded-output-panel';
import { useJwtDebugger } from '@/features/jwt-debugger/hooks/use-jwt-debugger';
import { JWT_ALGORITHMS } from '@/features/jwt-debugger/lib/jwt';
import { DEFAULT_TOKEN, type JwtMode } from '@/features/jwt-debugger/types';

const MODES = [
    { value: 'encode', label: 'Sign & encode' },
    { value: 'decode', label: 'Verify & decode' },
] as const;

export function JwtDebuggerClient() {
    const { options, result, updateOption } = useJwtDebugger();

    const handleModeChange = (mode: JwtMode) => {
        if (mode === 'decode' && !options.token) {
            updateOption('token', result.encodedToken || DEFAULT_TOKEN);
        }
        updateOption('mode', mode);
    };

    return (
        <Spread
            toolbar={
                <>
                    <Choices
                        legend="What to do"
                        name="jwt-mode"
                        value={options.mode}
                        options={MODES}
                        onChange={handleModeChange}
                    />
                    {options.mode === 'encode' && (
                        <label className="flex min-h-11 min-w-0 items-center gap-2 text-ink">
                            Algorithm
                            <select
                                value={options.algorithm}
                                onChange={(event) => updateOption('algorithm', event.target.value)}
                                className="field w-auto min-w-0 flex-1"
                            >
                                {JWT_ALGORITHMS.map((algorithm) => (
                                    <option key={algorithm.id} value={algorithm.id}>
                                        {algorithm.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                </>
            }
        >
            <TokenInputPanel options={options} updateOption={updateOption} />
            <DecodedOutputPanel options={options} result={result} />
        </Spread>
    );
}
