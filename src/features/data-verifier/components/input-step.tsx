import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { ArrowRight, Plus, Trash, Database, X } from '@phosphor-icons/react/dist/ssr';
import { motion } from 'motion/react';
import { EMPTY_STATE } from '../constants';
import type { DataVerifier } from '../hooks/use-data-verifier';
import { TableInput } from './table-input';

export function InputStep({ verifier }: { verifier: DataVerifier }) {
    const { targetText, sourceInputs, setSaved, setSourceInput, addSourceInput, removeSourceInput, handleInitialize } =
        verifier;

    return (
        <div className="space-y-8 mx-auto">
            {(targetText || sourceInputs.some((s) => s.content)) && (
                <div className="flex justify-end">
                    <Button
                        variant="ghost"
                        onClick={() => setSaved(EMPTY_STATE)}
                        className="h-11 font-semibold text-gray-600 hover:text-error-600"
                    >
                        <Trash className="w-4 h-4 mr-2" weight="duotone" /> Clear all data
                    </Button>
                </div>
            )}

            <div className="space-y-6">
                <div className="space-y-3">
                    <Label className="text-base font-semibold text-ink flex items-center gap-3">
                        <div className="w-8 h-8 shrink-0 rounded-full bg-washi-deep flex items-center justify-center text-ink text-sm">
                            1
                        </div>
                        Target data to verify (e.g. sales, transactions)
                    </Label>
                    <TableInput
                        label="Target data"
                        className="h-64"
                        placeholder="Copy-paste your Excel data here, including the header row..."
                        value={targetText}
                        onChange={(value) => setSaved((prev) => ({ ...prev, targetText: value }))}
                    />
                </div>

                <div className="space-y-4">
                    <div className="flex flex-wrap justify-between items-center gap-3">
                        <Label className="text-base font-semibold text-ink flex items-center gap-3">
                            <div className="w-8 h-8 shrink-0 rounded-full bg-washi-deep flex items-center justify-center text-ink text-sm">
                                2
                            </div>
                            Reference sources (master data)
                        </Label>
                        <Button variant="outline" size="sm" onClick={addSourceInput} className="h-11 font-semibold">
                            <Plus className="w-4 h-4 mr-2" weight="duotone" /> Add reference
                        </Button>
                    </div>

                    <div className="grid md:grid-cols-1 gap-6">
                        {sourceInputs.map((s) => (
                            <motion.div
                                key={s.id}
                                initial={{ opacity: 0, scale: 0.98 }}
                                animate={{ opacity: 1, scale: 1 }}
                            >
                                <div className="flex gap-3 mb-2 items-center rounded-2xl bg-washi-deep p-2">
                                    <Database className="w-4 h-4 text-gray-500 ml-2" weight="duotone" />
                                    <Input
                                        value={s.name}
                                        aria-label="Reference name"
                                        onChange={(e) => setSourceInput(s.id, { name: e.target.value })}
                                        className="w-48 h-11 font-semibold"
                                    />
                                    <div className="flex-1" />
                                    {sourceInputs.length > 1 && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            aria-label={`Remove ${s.name}`}
                                            onClick={() => removeSourceInput(s.id)}
                                            className="h-11 w-11 p-0 text-gray-500 hover:text-error-600"
                                        >
                                            <X className="w-4 h-4" weight="duotone" />
                                        </Button>
                                    )}
                                </div>
                                <TableInput
                                    label={`Reference data for ${s.name}`}
                                    className="h-48"
                                    placeholder={`Paste master data for ${s.name}, including the header row...`}
                                    value={s.content}
                                    onChange={(content) => setSourceInput(s.id, { content })}
                                />
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="flex justify-center pb-4">
                <Button
                    onClick={handleInitialize}
                    size="lg"
                    className="px-10 h-12 font-semibold"
                    disabled={!targetText.trim()}
                >
                    Next: map and match <ArrowRight className="w-5 h-5 ml-2" weight="duotone" />
                </Button>
            </div>
        </div>
    );
}
