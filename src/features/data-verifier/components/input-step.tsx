import { Leaf, Spread } from '@/components/tools/spread';
import { EMPTY_STATE } from '../constants';
import type { DataVerifier } from '../hooks/use-data-verifier';
import { TableInput } from './table-input';

export function InputStep({ verifier }: { verifier: DataVerifier }) {
    const { targetText, sourceInputs, setSaved, setSourceInput, addSourceInput, removeSourceInput, handleInitialize } =
        verifier;

    return (
        <Spread>
            <Leaf title="Target data to verify">
                <TableInput
                    label="Target data"
                    placeholder="Copy-paste your Excel data here, including the header row..."
                    value={targetText}
                    onChange={(value) => setSaved((prev) => ({ ...prev, targetText: value }))}
                />
                <p className="text-[0.9375rem] text-gray-600">For example your sales or transactions</p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    <button
                        type="button"
                        onClick={handleInitialize}
                        disabled={!targetText.trim()}
                        className="btn-primary"
                    >
                        Next: map and match
                    </button>
                    {(targetText || sourceInputs.some((s) => s.content)) && (
                        <button type="button" onClick={() => setSaved(EMPTY_STATE)} className="link-action">
                            Clear all data
                        </button>
                    )}
                </div>
            </Leaf>
            <Leaf
                title="Reference sources"
                actions={
                    <button type="button" onClick={addSourceInput} className="link-action">
                        Add reference
                    </button>
                }
            >
                <p className="text-[0.9375rem] text-gray-600">The master data the target is checked against</p>
                {sourceInputs.map((s) => (
                    <div key={s.id} className="flex flex-col gap-2">
                        <div className="flex items-center gap-3">
                            <input
                                value={s.name}
                                aria-label="Reference name"
                                onChange={(e) => setSourceInput(s.id, { name: e.target.value })}
                                className="min-h-11 min-w-0 flex-1 border-b-2 border-gray-300 bg-transparent text-lg font-semibold text-ink"
                            />
                            {sourceInputs.length > 1 && (
                                <button
                                    type="button"
                                    aria-label={`Remove ${s.name}`}
                                    onClick={() => removeSourceInput(s.id)}
                                    className="link-action"
                                >
                                    Remove
                                </button>
                            )}
                        </div>
                        <TableInput
                            label={`Reference data for ${s.name}`}
                            placeholder={`Paste master data for ${s.name}, including the header row...`}
                            value={s.content}
                            onChange={(content) => setSourceInput(s.id, { content })}
                        />
                    </div>
                ))}
            </Leaf>
        </Spread>
    );
}
