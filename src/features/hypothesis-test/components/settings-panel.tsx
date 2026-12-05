'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ALTERNATIVES } from '../constants';
import { getTestFlags } from '../lib/test-flags';
import type { HypothesisTestConfig } from '../types';

interface SettingsPanelProps {
    config: HypothesisTestConfig;
    updateConfig: (patch: Partial<HypothesisTestConfig>) => void;
}

export function SettingsPanel({ config, updateConfig }: SettingsPanelProps) {
    const { testType } = config;
    const { needsMu0, needsSigma, needsPooled, needsAlt } = getTestFlags(testType);

    return (
        <div className="panel p-5 space-y-4">
            <h2 className="font-semibold text-ink">Settings</h2>

            {/* Alpha */}
            <div>
                <Label className="text-sm font-medium text-gray-700">Significance level (α)</Label>
                <Select value={String(config.alpha)} onValueChange={(v) => updateConfig({ alpha: parseFloat(v) })}>
                    <SelectTrigger className="mt-1.5">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="0.01">0.01 (1%)</SelectItem>
                        <SelectItem value="0.05">0.05 (5%)</SelectItem>
                        <SelectItem value="0.1">0.10 (10%)</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* Alternative hypothesis */}
            {needsAlt && (
                <div>
                    <Label className="text-sm font-medium text-gray-700">Alternative hypothesis (H₁)</Label>
                    <Select
                        value={config.alternative}
                        onValueChange={(v) => {
                            const alternative = ALTERNATIVES.find((a) => a === v);
                            if (alternative) updateConfig({ alternative });
                        }}
                    >
                        <SelectTrigger className="mt-1.5">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="two-tailed">Two-tailed (≠), most common</SelectItem>
                            <SelectItem value="right-tailed">Right-tailed ({'>'}) </SelectItem>
                            <SelectItem value="left-tailed">Left-tailed ({'<'})</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            )}

            {/* μ₀ */}
            {needsMu0 && (
                <div>
                    <Label htmlFor="mu0" className="text-sm font-medium text-gray-700">
                        Hypothesized value (μ₀)
                    </Label>
                    <Input
                        id="mu0"
                        type="text"
                        value={config.mu0}
                        onChange={(e) => updateConfig({ mu0: e.target.value })}
                        className="mt-1.5"
                    />
                </div>
            )}

            {/* σ one-sample */}
            {needsSigma && testType === 'one-sample-z' && (
                <div>
                    <Label htmlFor="sigma" className="text-sm font-medium text-gray-700">
                        Population standard deviation (σ)
                    </Label>
                    <Input
                        id="sigma"
                        type="text"
                        inputMode="decimal"
                        value={config.sigma}
                        onChange={(e) => updateConfig({ sigma: e.target.value })}
                        className="mt-1.5"
                    />
                </div>
            )}

            {/* σ two-sample-z */}
            {testType === 'two-sample-z' && (
                <>
                    <div>
                        <Label htmlFor="sigma1" className="text-sm font-medium text-gray-700">
                            σ₁ (group 1 population)
                        </Label>
                        <Input
                            id="sigma1"
                            type="text"
                            inputMode="decimal"
                            value={config.sigma}
                            onChange={(e) => updateConfig({ sigma: e.target.value })}
                            className="mt-1.5"
                        />
                    </div>
                    <div>
                        <Label htmlFor="sigma2" className="text-sm font-medium text-gray-700">
                            σ₂ (group 2 population)
                        </Label>
                        <Input
                            id="sigma2"
                            type="text"
                            inputMode="decimal"
                            value={config.sigma2}
                            onChange={(e) => updateConfig({ sigma2: e.target.value })}
                            className="mt-1.5"
                        />
                    </div>
                </>
            )}

            {/* Pooled */}
            {needsPooled && (
                <div className="flex items-center gap-3">
                    <input
                        id="pooled"
                        type="checkbox"
                        checked={config.pooled}
                        onChange={(e) => updateConfig({ pooled: e.target.checked })}
                        className="w-4 h-4 rounded border-gray-300 text-primary-600"
                    />
                    <Label htmlFor="pooled" className="text-sm font-medium text-gray-700 cursor-pointer">
                        Pooled variance (assume equal variances)
                    </Label>
                </div>
            )}
        </div>
    );
}
