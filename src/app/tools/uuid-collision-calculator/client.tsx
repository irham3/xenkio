'use client';

import { useState } from 'react';
import { useCollisionCalculator } from '@/features/uuid-collision-calculator/hooks/use-collision-calculator';
import { OddsTicket } from '@/features/uuid-collision-calculator/components/odds-ticket';
import {
    formatCount,
    getIdType,
    ID_TYPES,
    parseIdCount,
} from '@/features/uuid-collision-calculator/lib/collision-utils';
import { Blank, BlankSelect, Receipt, Sentence, Worksheet } from '@/components/tools/worksheet';
import { Slider } from '@/components/ui/slider';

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
        <Worksheet
            aside={
                <Receipt
                    label="Chance of at least one match"
                    value={result.probabilityPct}
                    rows={[
                        {
                            label: 'Risk',
                            value: result.riskLevel.charAt(0).toUpperCase() + result.riskLevel.slice(1),
                        },
                        { label: '1-in-a-million risk at', value: result.safeCount1in1million },
                        { label: '1% risk at', value: result.safeCount1pct },
                        { label: '50% risk at', value: result.safeCount50 },
                        { label: 'Bits of entropy', value: result.bitsOfEntropy },
                        { label: 'Total space', value: result.spaceSize },
                    ]}
                >
                    <p>
                        P(collision) ≈ 1 − e<sup>−n(n−1) / (2N)</sup>, for n IDs from N possible values. Up to 100,000
                        IDs the exact product is used instead
                    </p>
                </Receipt>
            }
        >
            <Sentence>
                I generate{' '}
                <Blank
                    id="id-count"
                    aria-label="IDs generated"
                    aria-invalid={countError}
                    inputMode="numeric"
                    value={countDraft ?? config.idCount.toLocaleString('en-US')}
                    onChange={handleCountInput}
                    onBlur={() => setCountDraft(null)}
                />{' '}
                IDs of type{' '}
                <BlankSelect
                    aria-label="Identifier type"
                    value={config.idType}
                    onChange={(event) => {
                        const next = ID_TYPES.find((type) => type.key === event.target.value);
                        if (next) updateIdType(next.key);
                    }}
                >
                    {ID_TYPES.map((type) => (
                        <option key={type.key} value={type.key}>
                            {type.shortLabel} ({type.key === 'custom' ? config.customBits : type.bits} bits)
                        </option>
                    ))}
                </BlankSelect>
            </Sentence>
            {countError && (
                <p role="alert" className="font-medium text-error-600">
                    Enter a whole number of at least 1, such as 5000000 or 1e12
                </p>
            )}

            <div className="mt-4 space-y-1">
                <Slider
                    min={SLIDER_MIN}
                    max={SLIDER_MAX}
                    step={1}
                    value={[sliderValue]}
                    aria-label="IDs generated, logarithmic scale"
                    aria-valuetext={formatCount(config.idCount)}
                    onValueChange={([v]) => {
                        setCountDraft(null);
                        updateIdCount(sliderToN(v));
                    }}
                />
                <div aria-hidden="true" className="flex justify-between text-gray-600">
                    {SLIDER_LABELS.map((label) => (
                        <span key={label}>{label}</span>
                    ))}
                </div>
                <p className="text-ink">That is {formatCount(config.idCount)} IDs</p>
            </div>

            {config.idType === 'custom' && (
                <div className="mt-4 space-y-1">
                    <p id="custom-bits-label" className="font-medium text-ink">
                        Bits of entropy: {config.customBits}
                    </p>
                    <Slider
                        aria-labelledby="custom-bits-label"
                        min={8}
                        max={256}
                        step={1}
                        value={[config.customBits]}
                        onValueChange={([v]) => updateCustomBits(v)}
                    />
                </div>
            )}

            <p className="mt-4 max-w-prose text-pretty text-gray-600">
                {config.idType !== 'custom' && currentType.description}
                {isTimeOrdered &&
                    ` ${currentType.shortLabel} only collides within one millisecond, so count IDs from the same millisecond`}
            </p>

            <OddsTicket probability={result.probability} />
        </Worksheet>
    );
}
