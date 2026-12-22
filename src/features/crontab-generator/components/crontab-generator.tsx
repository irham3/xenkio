'use client';

import { Choices, ErrorSlip, Leaf, Spread } from '@/components/tools/spread';
import { CopyButton } from '@/components/shared';
import { useCrontabGenerator } from '../hooks/use-crontab-generator';
import { CronFieldEditor } from './cron-field-editor';
import { NextExecutions } from './next-executions';
import { ExpressionSlots } from './expression-slots';
import { CRON_PRESETS } from '../lib/cron-utils';
import { CronFieldType } from '../types';

export function CrontabGenerator() {
    const {
        mode,
        setMode,
        config,
        parserInput,
        setParserInput,
        humanReadable,
        nextExecutions,
        isUtc,
        setIsUtc,
        isValid,
        currentExpression,
        updateField,
        applyPreset,
    } = useCrontabGenerator();

    const cronFields: CronFieldType[] = ['minute', 'hour', 'dayOfMonth', 'month', 'dayOfWeek'];
    const presets = (
        <section>
            <h3 className="text-lg font-semibold text-ink">{mode === 'generator' ? 'Quick presets' : 'Examples'}</h3>
            <ul className="grid gap-x-6 sm:grid-cols-2">
                {CRON_PRESETS.map((preset) => (
                    <li key={preset.expression} className="flex flex-wrap items-baseline gap-x-3">
                        <button
                            type="button"
                            onClick={() =>
                                mode === 'generator'
                                    ? applyPreset(preset.expression)
                                    : setParserInput(preset.expression)
                            }
                            aria-pressed={currentExpression === preset.expression}
                            className={`link-action ${currentExpression === preset.expression ? 'font-bold' : ''}`}
                        >
                            {preset.label}
                        </button>
                        <span className="font-mono text-gray-600">{preset.expression}</span>
                    </li>
                ))}
            </ul>
        </section>
    );

    return (
        <Spread
            toolbar={
                <Choices
                    legend="Mode"
                    name="cron-mode"
                    value={mode}
                    options={[
                        { value: 'generator', label: 'Generator' },
                        { value: 'parser', label: 'Parser' },
                    ]}
                    onChange={setMode}
                />
            }
        >
            <Leaf title={mode === 'generator' ? 'When it should run' : 'Your expression'}>
                {mode === 'parser' && (
                    <input
                        type="text"
                        value={parserInput}
                        onChange={(e) => setParserInput(e.target.value)}
                        placeholder="for example */5 * * * *"
                        aria-label="Cron expression"
                        aria-invalid={!isValid}
                        spellCheck={false}
                        className="field font-mono text-xl placeholder:text-gray-600"
                    />
                )}
                {presets}
                {mode === 'generator' && (
                    <div className="space-y-3">
                        {cronFields.map((fieldType) => (
                            <CronFieldEditor
                                key={fieldType}
                                fieldType={fieldType}
                                field={config[fieldType]}
                                onChange={updateField}
                            />
                        ))}
                    </div>
                )}
            </Leaf>
            <Leaf title="Cron expression" actions={<CopyButton value={currentExpression} label="Copy" />}>
                <ExpressionSlots expression={currentExpression} />
                {isValid ? (
                    <p className="text-xl font-medium text-pretty text-ink" aria-live="polite">
                        {humanReadable}
                    </p>
                ) : (
                    <ErrorSlip>{humanReadable}</ErrorSlip>
                )}
                <NextExecutions
                    dates={nextExecutions}
                    isUtc={isUtc}
                    onUtcChange={setIsUtc}
                    emptyText={
                        !currentExpression.trim()
                            ? 'Enter a cron expression to see next executions'
                            : isValid
                              ? 'This expression has no upcoming run'
                              : 'Invalid cron expression'
                    }
                />
            </Leaf>
        </Spread>
    );
}
