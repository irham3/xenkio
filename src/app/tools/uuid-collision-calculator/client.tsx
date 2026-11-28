'use client';

import { useState } from 'react';
import { useCollisionCalculator } from '@/features/uuid-collision-calculator/hooks/use-collision-calculator';
import { IdTypeSelector } from '@/features/uuid-collision-calculator/components/id-type-selector';
import { CollisionResultCard } from '@/features/uuid-collision-calculator/components/collision-result';
import {
    formatCount,
    getIdType,
    parseIdCount,
} from '@/features/uuid-collision-calculator/lib/collision-utils';
import { Hash } from '@phosphor-icons/react/dist/ssr';
import { Input } from '@/components/ui/input';

/** Log-scale slider: maps slider position [0,100] ↔ n in [1, 1e18] */
const SLIDER_MIN = 1;
const SLIDER_MAX = 100;
const N_MIN = 1;
const N_MAX = 1e18;

function sliderToN(slider: number): number {
    const t = (slider - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN);
    return Math.round(Math.pow(N_MAX / N_MIN, t) * N_MIN);
}

function nToSlider(n: number): number {
    const t = Math.log(n / N_MIN) / Math.log(N_MAX / N_MIN);
    return Math.round(SLIDER_MIN + t * (SLIDER_MAX - SLIDER_MIN));
}

const SLIDER_LABELS = ['1', '1K', '1M', '1B', '1T', '1Q', '10¹⁸'];

export default function UUIDCollisionClient() {
    const { config, result, updateIdType, updateIdCount, updateCustomBits } = useCollisionCalculator();

    // Holds the typed text; the slider clears it.
    const [countDraft, setCountDraft] = useState<string | null>(null);
    const countError = countDraft !== null && parseIdCount(countDraft) === null;

    const sliderValue = Math.min(SLIDER_MAX, nToSlider(config.idCount));
    const currentType = getIdType(config.idType);
    const isTimeOrdered = config.idType === 'uuid-v7' || config.idType === 'ulid';

    function handleCountInput(text: string) {
        setCountDraft(text);
        const count = parseIdCount(text);
        if (count !== null) updateIdCount(count);
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 pb-10">
            {/* Left: Settings */}
            <div className="lg:col-span-2 space-y-8">
                <div className="panel p-6 md:p-8 space-y-8">
                    <h2 className="text-lg font-semibold text-ink flex items-center gap-2">
                        <Hash className="h-5 w-5 text-primary-500" weight="duotone" />
                        Configuration
                    </h2>

                    <IdTypeSelector
                        value={config.idType}
                        onChange={updateIdType}
                        customBits={config.customBits}
                        onCustomBitsChange={updateCustomBits}
                    />

                    {/* ID count slider */}
                    <div className="space-y-3">
                        <div className="flex justify-between items-center px-1">
                            <label htmlFor="id-count" className="text-sm font-semibold text-gray-700 tracking-tight">
                                IDs generated
                            </label>
                            <span className="text-xs font-semibold text-primary-600 bg-primary-50 px-3 py-1 rounded-full font-mono">
                                {formatCount(config.idCount)}
                            </span>
                        </div>
                        <Input
                            id="id-count"
                            type="text"
                            inputMode="numeric"
                            autoComplete="off"
                            aria-invalid={countError}
                            value={countDraft ?? config.idCount.toLocaleString('en-US')}
                            onChange={(e) => handleCountInput(e.target.value)}
                            onBlur={() => setCountDraft(null)}
                            className="font-mono"
                        />
                        {countError && (
                            <p role="alert" className="text-xs font-medium text-error-600">
                                Enter a whole number of at least 1, such as 5000000 or 1e12.
                            </p>
                        )}
                        <input
                            type="range"
                            min={SLIDER_MIN}
                            max={SLIDER_MAX}
                            step="1"
                            value={sliderValue}
                            aria-label="IDs generated, logarithmic scale"
                            aria-valuetext={formatCount(config.idCount)}
                            onChange={(e) => {
                                setCountDraft(null);
                                updateIdCount(sliderToN(Number(e.target.value)));
                            }}
                            className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-primary-600"
                        />
                        <div className="flex justify-between text-xs font-semibold text-gray-600 px-1">
                            {SLIDER_LABELS.map((label) => (
                                <span key={label}>{label}</span>
                            ))}
                        </div>
                        {isTimeOrdered && (
                            <p className="text-xs text-gray-600 leading-relaxed">
                                {currentType.shortLabel} only collides within one millisecond, so count IDs from the same millisecond
                            </p>
                        )}
                    </div>

                    {/* Selected type info */}
                    {config.idType !== 'custom' && (
                        <p className="text-xs text-gray-600 leading-relaxed">{currentType.description}</p>
                    )}
                </div>
            </div>

            {/* Right: Result */}
            <div className="lg:col-span-3 space-y-8">
                <div className="panel p-6 md:p-8">
                    <h2 className="text-lg font-semibold text-ink mb-6">Collision analysis</h2>
                    <CollisionResultCard result={result} />
                </div>

                {/* Info box */}
                <div className="panel p-6 space-y-4">
                    <h2 className="text-sm font-semibold text-ink tracking-tight">How it works</h2>
                    <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                        <p>
                            Chance that at least two of n random IDs match in a space of N values:
                        </p>
                        <p className="font-mono text-xs bg-gray-50 rounded-lg px-4 py-3 border border-gray-100 text-gray-700">
                            P(collision) ≈ 1 − e<sup>−n(n−1) / (2N)</sup>
                        </p>
                        <p>Up to 100,000 IDs the exact product is used instead of the approximation.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
