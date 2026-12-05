import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import {
    ArrowRight,
    Gear,
    Plus,
    Trash,
    ArrowsLeftRight,
    Key,
    Database,
    Table,
    ArrowCounterClockwise,
    Checks,
} from '@phosphor-icons/react/dist/ssr';
import { motion } from 'motion/react';
import type { Project } from '../types';
import { toMatchType } from '../lib/results';
import type { DataVerifier } from '../hooks/use-data-verifier';

export function ConfigStep({ verifier, project }: { verifier: DataVerifier; project: Project }) {
    const { setSaved, setProject, updateSource, updateMapping, addMapping, removeMapping, runCompare } = verifier;

    return (
        <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in zoom-in-95 duration-500">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold tracking-tight text-ink flex items-center gap-3">
                    <Gear className="w-6 h-6 text-brand" weight="duotone" /> Verifier configuration
                </h2>
                <Button
                    variant="ghost"
                    onClick={() => setSaved((prev) => ({ ...prev, project: null }))}
                    className="h-11 text-gray-600 hover:text-ink"
                >
                    <ArrowCounterClockwise className="w-4 h-4 mr-2" weight="duotone" /> Start over
                </Button>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                <Card className="p-6 space-y-6">
                    <h3 className="font-semibold text-ink text-lg flex items-center gap-3">
                        <Key className="w-5 h-5 text-primary-600" /> Identity logic
                    </h3>
                    <div className="space-y-5">
                        <div className="flex items-center gap-4 rounded-xl bg-washi-deep p-4">
                            <Checkbox
                                id="dupe-check"
                                checked={project.checkDuplicates}
                                onCheckedChange={(val) => setProject((p) => ({ ...p, checkDuplicates: val === true }))}
                            />
                            <Label htmlFor="dupe-check" className="text-sm font-semibold cursor-pointer text-ink">
                                Check duplicate rows in target
                            </Label>
                        </div>
                        {project.checkDuplicates && (
                            <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                                <Label className="text-xs font-semibold text-gray-600 ml-1">
                                    Unique identifier in target
                                </Label>
                                <Select
                                    value={project.duplicateKey}
                                    onValueChange={(val) => setProject((p) => ({ ...p, duplicateKey: val }))}
                                >
                                    <SelectTrigger className="bg-surface border-gray-200 h-11 rounded-xl">
                                        <SelectValue placeholder="Select ID column" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {project.targetHeaders.map((h) => (
                                            <SelectItem key={h} value={h}>
                                                {h}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                        <div className="flex items-center gap-3">
                            <Checkbox
                                id="case-check"
                                checked={project.caseSensitive}
                                onCheckedChange={(val) => setProject((p) => ({ ...p, caseSensitive: val === true }))}
                            />
                            <Label htmlFor="case-check" className="text-sm font-medium cursor-pointer text-gray-700">
                                Match upper and lower case exactly
                            </Label>
                        </div>
                        <div className="flex items-center gap-3">
                            <Checkbox
                                id="space-check"
                                checked={project.ignoreWhitespace}
                                onCheckedChange={(val) => setProject((p) => ({ ...p, ignoreWhitespace: val === true }))}
                            />
                            <Label htmlFor="space-check" className="text-sm font-medium cursor-pointer text-gray-700">
                                Ignore extra spaces in keys and values
                            </Label>
                        </div>
                    </div>
                </Card>

                <Card className="p-6 space-y-6">
                    <h3 className="font-semibold text-ink text-lg flex items-center gap-3">
                        <Database className="w-5 h-5 text-success-600" weight="duotone" /> Source linkage
                    </h3>
                    <div className="space-y-4 max-h-75 overflow-auto pr-2 custom-scrollbar">
                        {project.sources.map((src) => (
                            <div key={src.id} className="border-t border-gray-200 pt-4 flex flex-col gap-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-ink flex items-center gap-2">
                                        <Table className="w-3.5 h-3.5" weight="duotone" /> {src.name}
                                    </span>
                                </div>
                                <div className="grid grid-cols-[1fr_20px_1fr] gap-3 items-center">
                                    <div className="space-y-1">
                                        <span className="text-xs text-gray-600 font-semibold ml-1">Source key</span>
                                        <Select
                                            value={src.sourceKey}
                                            onValueChange={(v) => updateSource(src.id, { sourceKey: v })}
                                        >
                                            <SelectTrigger className="h-11 bg-surface text-xs rounded-xl">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {src.headers.map((h) => (
                                                    <SelectItem key={h} value={h}>
                                                        {h}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="pt-4 text-gray-400">
                                        <ArrowsLeftRight className="w-3 h-3" weight="duotone" />
                                    </div>
                                    <div className="space-y-1">
                                        <span className="text-xs text-gray-600 font-semibold ml-1">Target key</span>
                                        <Select
                                            value={src.targetKey}
                                            onValueChange={(v) => updateSource(src.id, { targetKey: v })}
                                        >
                                            <SelectTrigger className="h-11 bg-surface text-xs rounded-xl">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {project.targetHeaders.map((h) => (
                                                    <SelectItem key={h} value={h}>
                                                        {h}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>

            <Card className="space-y-6 p-4 sm:p-6">
                <div className="flex flex-wrap justify-between items-center gap-3 border-b border-gray-200 pb-4">
                    <h3 className="font-semibold text-ink text-lg flex items-center gap-3">
                        <Checks className="w-6 h-6 text-primary-600" weight="duotone" /> Comparison attributes
                    </h3>
                    <Button onClick={addMapping} variant="outline" size="sm" className="h-11 font-semibold">
                        <Plus className="w-4 h-4 mr-2" weight="duotone" /> Add column pair
                    </Button>
                </div>

                <div className="space-y-4">
                    {project.columnMappings.map((m, i) => (
                        <motion.div
                            key={i}
                            layout
                            className="group grid grid-cols-1 lg:grid-cols-[1.5fr_max-content_1fr_1fr_1fr_max-content] gap-4 items-end rounded-2xl border border-gray-200 p-4"
                        >
                            <div className="space-y-2">
                                <Label className="text-xs font-semibold text-gray-600 ml-1">
                                    Compare target column
                                </Label>
                                <Select
                                    value={m.targetColumn}
                                    onValueChange={(v) => updateMapping(i, { targetColumn: v })}
                                >
                                    <SelectTrigger className="h-11 bg-surface font-semibold rounded-xl">
                                        <SelectValue placeholder="Target" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {project.targetHeaders.map((h) => (
                                            <SelectItem key={h} value={h}>
                                                {h}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="hidden lg:flex items-center justify-center pb-3.5 text-gray-400">
                                <ArrowRight className="w-5 h-5" weight="duotone" />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-semibold text-gray-600 ml-1">With source</Label>
                                <Select
                                    value={m.sourceId}
                                    onValueChange={(v) => {
                                        const newSrc = project.sources.find((s) => s.id === v);
                                        updateMapping(i, { sourceId: v, sourceColumn: newSrc?.headers[0] || '' });
                                    }}
                                >
                                    <SelectTrigger className="h-11 bg-surface font-semibold rounded-xl">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {project.sources.map((s) => (
                                            <SelectItem key={s.id} value={s.id}>
                                                {s.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-semibold text-gray-600 ml-1">Source column</Label>
                                <Select
                                    value={m.sourceColumn}
                                    onValueChange={(v) => updateMapping(i, { sourceColumn: v })}
                                >
                                    <SelectTrigger className="h-11 bg-surface font-semibold rounded-xl">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {project.sources
                                            .find((s) => s.id === m.sourceId)
                                            ?.headers.map((h) => (
                                                <SelectItem key={h} value={h}>
                                                    {h}
                                                </SelectItem>
                                            ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-semibold text-gray-600 ml-1">Match methodology</Label>
                                <Select
                                    value={m.matchType}
                                    onValueChange={(v) => updateMapping(i, { matchType: toMatchType(v) })}
                                >
                                    <SelectTrigger className="h-11 bg-surface rounded-xl">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="exact">Exact match</SelectItem>
                                        <SelectItem value="contains">Contains (partial)</SelectItem>
                                        <SelectItem value="fuzzy">Fuzzy (typo detection)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                aria-label="Remove column pair"
                                onClick={() => removeMapping(i)}
                                className="h-11 w-11 rounded-full text-gray-500 hover:text-error-600 hover:bg-error-50"
                            >
                                <Trash className="w-5 h-5" weight="duotone" />
                            </Button>
                        </motion.div>
                    ))}
                </div>

                <div className="pt-2 flex justify-center">
                    <Button onClick={runCompare} size="lg" className="h-12 w-full max-w-md font-semibold">
                        Initialize verifier
                    </Button>
                </div>
            </Card>
        </div>
    );
}
