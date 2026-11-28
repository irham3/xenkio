'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { ArrowRight, DownloadSimple, CheckCircle, Info, Gear, Plus, Trash, ArrowsLeftRight, Key, Database, Table, ArrowCounterClockwise, ClockCounterClockwise, MagnifyingGlass, ShareNetwork, Checks, X, Clipboard } from '@phosphor-icons/react/dist/ssr';
import type { VerificationRow, ColumnMapping, MatchType, MatchStatus, DataSource, Project, SavedState, SourceInput } from '../types';
import { compareData, applyFixes, undoChange, guessKeys, guessMappings } from '../lib/data-utils';
import { parseTable, toSpreadsheetText } from '../lib/table';
import { usePersistentState } from '../lib/storage';
import { isSavedState, projectFromLegacy } from '../lib/saved-state';
import { FileImport, useFileImport } from './file-import';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { saveAs } from 'file-saver';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const STORAGE_KEY = 'xenkio_data_verifier_v2';
const LEGACY_STORAGE_KEY = 'xenkio_data_verifier_full_state';
const ROWS_PER_PAGE = 50;
const EMPTY_STATE: SavedState = {
    targetText: '',
    sourceInputs: [{ id: 'src-1', name: 'Master Source', content: '' }],
    project: null,
    hasRun: false
};
const STATUS_LABELS: Record<MatchStatus, string> = {
    identical: 'Verified',
    partial: 'Partial match',
    mismatch: 'Mismatch',
    missing_in_source: 'Not in reference',
    missing_in_target: 'Not in target',
    duplicate: 'Duplicate key'
};

const canFix = (r: VerificationRow) => r.targetIndex !== null && r.mismatched.length + r.partial.length > 0;

const toMatchType = (value: string): MatchType => (value === 'contains' || value === 'fuzzy' ? value : 'exact');

// Filter Logic Helper
const resultsMatchFilter = (r: VerificationRow, term: string, filterType: string) => {
    if (filterType === 'issues_only' && r.status === 'identical') return false;
    if (!term) return true;
    const lowerTerm = term.toLowerCase();
    return [r.label, ...Object.values(r.data)].some(val => val.toLowerCase().includes(lowerTerm));
};

// Paste box with file upload
function TableInput({ value, onChange, placeholder, label, className }: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    label: string;
    className: string;
}) {
    const fileImport = useFileImport(onChange);
    return (
        <div className="space-y-2">
            <div className="flex justify-end">
                <FileImport controller={fileImport} />
            </div>
            <textarea
                aria-label={label}
                className={cn("field p-4 font-mono text-sm", className)}
                placeholder={placeholder}
                value={value}
                spellCheck={false}
                onChange={e => onChange(e.target.value)}
            />
        </div>
    );
}

// Component for highlighting character differences
const DiffHighlight = ({ sVal, tVal }: { sVal: string, tVal: string }) => {
    if (!sVal || !tVal || sVal === tVal) return <span>{tVal}</span>;

    // Smart and simple diff using common prefix/suffix
    let start = 0;
    while (start < sVal.length && start < tVal.length && sVal[start] === tVal[start]) {
        start++;
    }

    let endS = sVal.length - 1;
    let endT = tVal.length - 1;
    while (endS >= start && endT >= start && sVal[endS] === tVal[endT]) {
        endS--;
        endT--;
    }

    const prefix = tVal.substring(0, start);
    const middle = tVal.substring(start, endT + 1);
    const suffix = tVal.substring(endT + 1);

    return (
        <span className="inline-flex flex-wrap">
            <span>{prefix}</span>
            {middle && <span className="bg-error-500/30 text-red-900 border-b-2 border-error-500 rounded-sm">{middle}</span>}
            <span>{suffix}</span>
        </span>
    );
};

export function DataVerifierContent() {
    const [saved, setSaved] = usePersistentState(STORAGE_KEY, EMPTY_STATE, isSavedState);
    const { targetText, sourceInputs, project, hasRun } = saved;
    const [filter, setFilter] = useState<'all' | 'issues_only'>('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState('verifier');
    const [page, setPage] = useState(1);

    // Carry over work saved by the previous version, then free its storage.
    useEffect(() => {
        const timer = setTimeout(() => {
            try {
                const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
                if (raw === null) return;
                localStorage.removeItem(LEGACY_STORAGE_KEY);
                const legacy = projectFromLegacy(JSON.parse(raw));
                if (legacy) setSaved(prev => (prev.project ? prev : { ...prev, project: legacy, hasRun: false }));
            } catch {
                // blocked storage or an unreadable old save
            }
        }, 0);
        return () => clearTimeout(timer);
    }, [setSaved]);

    const results = useMemo(() => (project && hasRun ? compareData(project) : []), [project, hasRun]);

    const setProject = useCallback((update: (current: Project) => Project) => {
        setSaved(prev => (prev.project ? { ...prev, project: update(prev.project) } : prev));
    }, [setSaved]);

    const setSourceInput = (id: string, changes: Partial<SourceInput>) => {
        setSaved(prev => ({ ...prev, sourceInputs: prev.sourceInputs.map(s => (s.id === id ? { ...s, ...changes } : s)) }));
    };

    const addSourceInput = () => {
        setSaved(prev => ({
            ...prev,
            sourceInputs: [...prev.sourceInputs, { id: `src-${Date.now()}`, name: `Source ${prev.sourceInputs.length + 1}`, content: '' }]
        }));
    };

    const removeSourceInput = (id: string) => {
        setSaved(prev => ({ ...prev, sourceInputs: prev.sourceInputs.filter(s => s.id !== id) }));
    };

    const handleInitialize = () => {
        const target = parseTable(targetText);
        if (target.rows.length === 0) return toast.error('Target needs a header row and at least one data row.');

        const sources: DataSource[] = [];
        let raggedRows = target.raggedRows;
        for (const input of sourceInputs) {
            if (!input.content.trim()) continue;
            const table = parseTable(input.content);
            if (table.rows.length === 0) return toast.error(`${input.name}: add a header row and at least one data row.`);
            raggedRows += table.raggedRows;
            sources.push({
                id: input.id,
                name: input.name.trim() || 'Source',
                headers: table.headers,
                rows: table.rows,
                ...guessKeys(target.headers, table.headers)
            });
        }
        if (sources.length === 0) return toast.error('Please provide at least one source.');
        if (raggedRows > 0) toast.warning(`${raggedRows} rows have more or fewer cells than their header. Check the column alignment.`);

        const next: Project = {
            targetHeaders: target.headers,
            targetRows: target.rows,
            sources,
            columnMappings: guessMappings({ targetHeaders: target.headers, sources }),
            checkDuplicates: true,
            duplicateKey: sources[0].targetKey,
            caseSensitive: false,
            ignoreWhitespace: true,
            auditLog: []
        };
        setSaved(prev => ({ ...prev, project: next, hasRun: false }));
    };

    const runCompare = () => {
        if (!project) return;
        setSaved(prev => ({ ...prev, hasRun: true }));
        setPage(1);
        toast.success(project.columnMappings.length === 0
            ? 'Checked which records exist. Add column pairs to compare values.'
            : `Verification complete for ${project.targetRows.length} rows.`);
    };

    const addMapping = () => {
        setProject(prev => ({
            ...prev,
            columnMappings: [...prev.columnMappings, { sourceId: prev.sources[0].id, sourceColumn: prev.sources[0].headers[0], targetColumn: prev.targetHeaders[0], matchType: 'exact' }]
        }));
    };

    const updateMapping = (index: number, changes: Partial<ColumnMapping>) => {
        setProject(prev => ({ ...prev, columnMappings: prev.columnMappings.map((m, i) => (i === index ? { ...m, ...changes } : m)) }));
    };

    const updateSource = (id: string, changes: Partial<DataSource>) => {
        setProject(prev => ({ ...prev, sources: prev.sources.map(s => (s.id === id ? { ...s, ...changes } : s)) }));
    };

    const removeMapping = (index: number) => {
        setProject(prev => ({ ...prev, columnMappings: prev.columnMappings.filter((_, i) => i !== index) }));
    };

    const handleFixRow = (row: VerificationRow) => {
        setProject(prev => applyFixes(prev, [row], Date.now()));
    };

    const displayedResults = useMemo(() => {
        return results.filter(r => resultsMatchFilter(r, searchTerm, filter));
    }, [results, filter, searchTerm]);

    const handleSyncAll = useCallback(() => {
        const issues = displayedResults.filter(canFix);
        const safe = issues.filter(r => !r.ambiguous);
        const skipped = issues.length - safe.length;
        if (safe.length > 0) setProject(prev => applyFixes(prev, safe, Date.now()));
        if (safe.length > 0) toast.success(`Updated ${safe.length} rows from the reference data.`);
        else toast.info('No filtered rows can be fixed automatically.');
        if (skipped > 0) toast.warning(`${skipped} rows with duplicate reference keys were skipped. Review them one by one.`);
    }, [displayedResults, setProject]);

    const handleUndo = (logIndex: number) => {
        setProject(prev => undoChange(prev, logIndex));
        toast.success("Action undone successfully!");
    };

    const exportMatrix = () => {
        if (!project) return [];
        return [project.targetHeaders, ...project.targetRows.map(r => project.targetHeaders.map(h => r[h] ?? ''))];
    };

    const downloadCsv = (matrix: string[][], filename: string) => {
        saveAs(new Blob(['\uFEFF', toSpreadsheetText(matrix)], { type: 'text/csv;charset=utf-8;' }), filename);
    };

    const handleExportReport = () => {
        if (!project) return;
        const header = ['Verification Status', 'Record Key', 'Differences', ...project.targetHeaders];
        const body = results.map(r => {
            const differences = [...r.mismatched, ...r.partial].map(i =>
                `${project.columnMappings[i].targetColumn}: reference is "${r.sourceValues[i] ?? ''}"`);
            if (r.missingFrom.length > 0) differences.push(`Not in ${r.missingFrom.join(', ')}`);
            if (r.isDuplicate) differences.push('Duplicate key in target');
            if (r.ambiguous) differences.push('Duplicate key in reference');
            return [STATUS_LABELS[r.status], r.label, differences.join('; '), ...project.targetHeaders.map(h => r.data[h] ?? '')];
        });
        downloadCsv([header, ...body], 'verification_report.csv');
    };

    const handleCopyTSV = async () => {
        try {
            await navigator.clipboard.writeText(toSpreadsheetText(exportMatrix(), '\t'));
            toast.success("Copied to clipboard! Ready to paste into Excel.");
        } catch {
            toast.error("Failed to copy data.");
        }
    };

    const stats = useMemo(() => {
        const targets = results.filter(r => r.targetIndex !== null);
        const identical = targets.filter(r => r.status === 'identical').length;
        return {
            score: targets.length > 0 ? Math.floor((identical / targets.length) * 100) : 0,
            mismatch: results.filter(r => r.status === 'mismatch' || r.status === 'partial').length,
            missingReference: results.filter(r => r.status === 'missing_in_source').length,
            missingTarget: results.filter(r => r.status === 'missing_in_target').length,
            dupes: results.filter(r => r.isDuplicate || r.ambiguous).length,
            fixes: project?.auditLog.length ?? 0
        };
    }, [results, project]);

    const totalPages = Math.max(1, Math.ceil(displayedResults.length / ROWS_PER_PAGE));
    const currentPage = Math.min(page, totalPages);
    const paginatedResults = displayedResults.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE);

    // Keyboard Shortcuts
    useEffect(() => {
        if (!hasRun) return;
        const handleDown = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Enter') handleSyncAll(); };
        window.addEventListener('keydown', handleDown);
        return () => window.removeEventListener('keydown', handleDown);
    }, [handleSyncAll, hasRun]);

    // ==========================================
    // RENDER: STEP 1 (Input)
    // ==========================================
    if (!project) {
        return (
            <div className="space-y-8 mx-auto">
                {(targetText || sourceInputs.some(s => s.content)) && (
                    <div className="flex justify-end">
                        <Button variant="ghost" onClick={() => setSaved(EMPTY_STATE)} className="h-11 font-semibold text-gray-600 hover:text-error-600">
                            <Trash className="w-4 h-4 mr-2" weight="duotone" /> Clear all data
                        </Button>
                    </div>
                )}

                <div className="space-y-6">
                    <div className="space-y-3">
                        <Label className="text-base font-semibold text-ink flex items-center gap-3">
                            <div className="w-8 h-8 shrink-0 rounded-full bg-washi-deep flex items-center justify-center text-ink text-sm">1</div>
                            Target Data to Verify (e.g. Sales, Transactions)
                        </Label>
                        <TableInput
                            label="Target data"
                            className="h-64"
                            placeholder="Copy-paste your Excel data here, including the header row..."
                            value={targetText}
                            onChange={value => setSaved(prev => ({ ...prev, targetText: value }))}
                        />
                    </div>

                    <div className="space-y-4">
                        <div className="flex flex-wrap justify-between items-center gap-3">
                            <Label className="text-base font-semibold text-ink flex items-center gap-3">
                                <div className="w-8 h-8 shrink-0 rounded-full bg-washi-deep flex items-center justify-center text-ink text-sm">2</div>
                                Reference Sources (Master Data)
                            </Label>
                            <Button variant="outline" size="sm" onClick={addSourceInput} className="h-11 font-semibold">
                                <Plus className="w-4 h-4 mr-2"  weight="duotone"/> Add Reference
                            </Button>
                        </div>

                        <div className="grid md:grid-cols-1 gap-6">
                            {sourceInputs.map((s) => (
                                <motion.div key={s.id} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
                                    <div className="flex gap-3 mb-2 items-center rounded-2xl bg-washi-deep p-2">
                                        <Database className="w-4 h-4 text-gray-500 ml-2"  weight="duotone"/>
                                        <Input
                                            value={s.name}
                                            aria-label="Reference name"
                                            onChange={e => setSourceInput(s.id, { name: e.target.value })}
                                            className="w-48 h-11 font-semibold"
                                        />
                                        <div className="flex-1" />
                                        {sourceInputs.length > 1 && (
                                            <Button variant="ghost" size="sm" aria-label={`Remove ${s.name}`} onClick={() => removeSourceInput(s.id)} className="h-11 w-11 p-0 text-gray-500 hover:text-error-600">
                                                <X className="w-4 h-4"  weight="duotone"/>
                                            </Button>
                                        )}
                                    </div>
                                    <TableInput
                                        label={`Reference data for ${s.name}`}
                                        className="h-48"
                                        placeholder={`Paste master data for ${s.name}, including the header row...`}
                                        value={s.content}
                                        onChange={content => setSourceInput(s.id, { content })}
                                    />
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex justify-center pb-4">
                    <Button onClick={handleInitialize} size="lg" className="px-10 h-12 font-semibold" disabled={!targetText.trim()}>
                        Next: Map & Match <ArrowRight className="w-5 h-5 ml-2"  weight="duotone"/>
                    </Button>
                </div>

                <div className="grid gap-6 md:grid-cols-3">
                    {[
                        { icon: Database, title: 'Power VLOOKUP', desc: 'Sync data across multiple sources instantly.' },
                        { icon: ShareNetwork, title: 'Copy-Paste Export', desc: 'Copy results directly back to Excel.' },
                        { icon: ClockCounterClockwise, title: 'Audit Trail', desc: 'Keep track of every change made.' }
                    ].map((item) => (
                        <div key={item.title} className="border-t border-gray-200 pt-4">
                            <h2 className="mb-1 flex items-center gap-2 font-semibold text-ink">
                                <item.icon aria-hidden="true" className="h-5 w-5 text-primary" weight="duotone" />
                                {item.title}
                            </h2>
                            <p className="text-sm leading-relaxed text-gray-600">{item.desc}</p>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // ==========================================
    // RENDER: STEP 2 (Configuration)
    // ==========================================
    if (!hasRun) {
        return (
            <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in zoom-in-95 duration-500">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink flex items-center gap-3">
                        <Gear className="w-6 h-6 text-primary"  weight="duotone"/> Verifier Configuration
                    </h2>
                    <Button variant="ghost" onClick={() => setSaved(prev => ({ ...prev, project: null }))} className="h-11 text-gray-600 hover:text-ink"><ArrowCounterClockwise className="w-4 h-4 mr-2"  weight="duotone"/> Start Over</Button>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                    <Card className="p-6 space-y-6">
                        <h3 className="font-semibold text-ink text-lg flex items-center gap-3"><Key className="w-5 h-5 text-primary-600" /> Identity Logic</h3>
                        <div className="space-y-5">
                            <div className="flex items-center gap-4 rounded-xl bg-washi-deep p-4">
                                <Checkbox id="dupe-check" checked={project.checkDuplicates} onCheckedChange={val => setProject(p => ({ ...p, checkDuplicates: val === true }))} />
                                <Label htmlFor="dupe-check" className="text-sm font-semibold cursor-pointer text-ink">Check duplicate rows in Target</Label>
                            </div>
                            {project.checkDuplicates && (
                                <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                                    <Label className="text-xs font-semibold text-gray-600 ml-1">Unique Identifier in Target</Label>
                                    <Select value={project.duplicateKey} onValueChange={val => setProject(p => ({ ...p, duplicateKey: val }))}>
                                        <SelectTrigger className="bg-white border-gray-200 h-11 rounded-xl"><SelectValue placeholder="Select ID Column" /></SelectTrigger>
                                        <SelectContent>{project.targetHeaders.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                            )}
                            <div className="flex items-center gap-3">
                                <Checkbox id="case-check" checked={project.caseSensitive} onCheckedChange={val => setProject(p => ({ ...p, caseSensitive: val === true }))} />
                                <Label htmlFor="case-check" className="text-sm font-medium cursor-pointer text-gray-700">Match upper and lower case exactly</Label>
                            </div>
                            <div className="flex items-center gap-3">
                                <Checkbox id="space-check" checked={project.ignoreWhitespace} onCheckedChange={val => setProject(p => ({ ...p, ignoreWhitespace: val === true }))} />
                                <Label htmlFor="space-check" className="text-sm font-medium cursor-pointer text-gray-700">Ignore extra spaces in keys and values</Label>
                            </div>
                        </div>
                    </Card>

                    <Card className="p-6 space-y-6">
                        <h3 className="font-semibold text-ink text-lg flex items-center gap-3"><Database className="w-5 h-5 text-success-600"  weight="duotone"/> Source Linkage</h3>
                        <div className="space-y-4 max-h-75 overflow-auto pr-2 custom-scrollbar">
                            {project.sources.map(src => (
                                <div key={src.id} className="border-t border-gray-200 pt-4 flex flex-col gap-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-ink flex items-center gap-2"><Table className="w-3.5 h-3.5"  weight="duotone"/> {src.name}</span>
                                    </div>
                                    <div className="grid grid-cols-[1fr_20px_1fr] gap-3 items-center">
                                        <div className="space-y-1">
                                            <span className="text-xs text-gray-600 font-semibold ml-1">Source Key</span>
                                            <Select value={src.sourceKey} onValueChange={v => updateSource(src.id, { sourceKey: v })}>
                                                <SelectTrigger className="h-11 bg-white text-xs rounded-xl"><SelectValue /></SelectTrigger>
                                                <SelectContent>{src.headers.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
                                            </Select>
                                        </div>
                                        <div className="pt-4 text-gray-400"><ArrowsLeftRight className="w-3 h-3"  weight="duotone"/></div>
                                        <div className="space-y-1">
                                            <span className="text-xs text-gray-600 font-semibold ml-1">Target Key</span>
                                            <Select value={src.targetKey} onValueChange={v => updateSource(src.id, { targetKey: v })}>
                                                <SelectTrigger className="h-11 bg-white text-xs rounded-xl"><SelectValue /></SelectTrigger>
                                                <SelectContent>{project.targetHeaders.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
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
                        <h3 className="font-semibold text-ink text-lg flex items-center gap-3"><Checks className="w-6 h-6 text-primary-600"  weight="duotone"/> Comparison Attributes</h3>
                        <Button onClick={addMapping} variant="outline" size="sm" className="h-11 font-semibold">
                            <Plus className="w-4 h-4 mr-2"  weight="duotone"/> Add Column Pair
                        </Button>
                    </div>

                    <div className="space-y-4">
                        {project.columnMappings.map((m, i) => (
                            <motion.div key={i} layout className="group grid grid-cols-1 lg:grid-cols-[1.5fr_max-content_1fr_1fr_1fr_max-content] gap-4 items-end rounded-2xl border border-gray-200 p-4">
                                <div className="space-y-2">
                                    <Label className="text-xs font-semibold text-gray-600 ml-1">Compare Target Column</Label>
                                    <Select value={m.targetColumn} onValueChange={v => updateMapping(i, { targetColumn: v })}>
                                        <SelectTrigger className="h-11 bg-white font-semibold rounded-xl"><SelectValue placeholder="Target" /></SelectTrigger>
                                        <SelectContent>{project.targetHeaders.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                <div className="hidden lg:flex items-center justify-center pb-3.5 text-gray-400"><ArrowRight className="w-5 h-5"  weight="duotone"/></div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-semibold text-gray-600 ml-1">With Source</Label>
                                    <Select value={m.sourceId} onValueChange={v => {
                                        const newSrc = project.sources.find(s => s.id === v);
                                        updateMapping(i, { sourceId: v, sourceColumn: newSrc?.headers[0] || '' });
                                    }}>
                                        <SelectTrigger className="h-11 bg-white font-semibold rounded-xl"><SelectValue /></SelectTrigger>
                                        <SelectContent>{project.sources.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-semibold text-gray-600 ml-1">Source Column</Label>
                                    <Select value={m.sourceColumn} onValueChange={v => updateMapping(i, { sourceColumn: v })}>
                                        <SelectTrigger className="h-11 bg-white font-semibold rounded-xl"><SelectValue /></SelectTrigger>
                                        <SelectContent>{project.sources.find(s => s.id === m.sourceId)?.headers.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-semibold text-gray-600 ml-1">Match Methodology</Label>
                                    <Select value={m.matchType} onValueChange={v => updateMapping(i, { matchType: toMatchType(v) })}>
                                        <SelectTrigger className="h-11 bg-white rounded-xl"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="exact">Exact Match</SelectItem>
                                            <SelectItem value="contains">Contains (Partial)</SelectItem>
                                            <SelectItem value="fuzzy">Fuzzy (Typo Detection)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <Button variant="ghost" size="sm" aria-label="Remove column pair" onClick={() => removeMapping(i)} className="h-11 w-11 rounded-full text-gray-500 hover:text-error-600 hover:bg-error-50">
                                    <Trash className="w-5 h-5"  weight="duotone"/>
                                </Button>
                            </motion.div>
                        ))}
                    </div>

                    <div className="pt-2 flex justify-center">
                        <Button onClick={runCompare} size="lg" className="h-12 w-full max-w-md font-semibold">
                            Initialize Verifier
                        </Button>
                    </div>
                </Card>
            </div>
        );
    }

    // ==========================================
    // RENDER: STEP 3 (RESULTS)
    // ==========================================
    return (
        <div className="space-y-6 animate-in fade-in duration-700">
            <div className="flex flex-col lg:flex-row gap-6 items-stretch">
                <Card className="flex-1 min-w-0 p-6 flex flex-wrap gap-x-10 gap-y-6 items-center">
                    <div className="shrink-0">
                        <div className="flex items-end gap-3">
                            <span className="text-5xl font-semibold text-ink leading-none">{stats.score}%</span>
                            <div className="flex flex-col">
                                <span className="text-sm font-semibold text-ink leading-none">Cleanse</span>
                                <span className="text-xs font-semibold text-gray-400">Score %</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-1 flex-wrap justify-around gap-4">
                        <div className="text-center">
                            <span className="block text-3xl font-semibold text-error-600">{stats.mismatch}</span>
                            <span className="text-xs font-semibold text-gray-600">Mismatches</span>
                        </div>
                        <div className="text-center">
                            <span className="block text-3xl font-semibold text-amber-600">{stats.dupes}</span>
                            <span className="text-xs font-semibold text-gray-600">Duplicates</span>
                        </div>
                        <div className="text-center">
                            <span className="block text-3xl font-semibold text-amber-600">{stats.missingReference}</span>
                            <span className="text-xs font-semibold text-gray-600">Missing Ref</span>
                        </div>
                        <div className="text-center">
                            <span className="block text-3xl font-semibold text-amber-600">{stats.missingTarget}</span>
                            <span className="text-xs font-semibold text-gray-600">Missing Target</span>
                        </div>
                        <div className="text-center sm:border-l sm:border-gray-200 sm:pl-6">
                            <span className="block text-3xl font-semibold text-success-600">{stats.fixes}</span>
                            <span className="text-xs font-semibold text-gray-600">Fixed Logs</span>
                        </div>
                    </div>
                </Card>

                <div className="flex flex-wrap lg:flex-col gap-3 justify-center">
                    <Button variant="outline" onClick={handleCopyTSV} className="h-11 font-semibold">
                        <Clipboard className="w-5 h-5 mr-2" /> Copy to clipboard
                    </Button>
                    <Button onClick={() => downloadCsv(exportMatrix(), 'verified_data.csv')} className="h-11 font-semibold">
                        <DownloadSimple className="w-5 h-5 mr-2"  weight="duotone"/> Download CSV
                    </Button>
                    <Button variant="outline" onClick={handleExportReport} className="h-11 font-semibold">
                        <Table className="w-5 h-5 mr-2" weight="duotone" /> Issue report
                    </Button>
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
                    <TabsList className="h-auto max-w-full flex-wrap rounded-3xl">
                        <TabsTrigger value="verifier" className="px-4 font-semibold">
                            <Checks className="w-4 h-4 mr-2"  weight="duotone"/> Comparison View
                        </TabsTrigger>
                        <TabsTrigger value="audit" className="px-4 font-semibold">
                            <ClockCounterClockwise className="w-4 h-4 mr-2"  weight="duotone"/> Audit Trail ({stats.fixes})
                        </TabsTrigger>
                    </TabsList>

                    <div className="flex gap-4 self-end sm:self-auto">
                        <Button variant="ghost" onClick={() => setSaved(prev => ({ ...prev, hasRun: false }))} className="h-11 font-semibold text-gray-600 hover:text-ink"><ArrowCounterClockwise className="w-4 h-4 mr-2"  weight="duotone"/> Adjust Mapping</Button>
                    </div>
                </div>

                <TabsContent value="verifier" className="space-y-4 outline-none">
                    <div className="panel flex flex-col md:flex-row justify-between items-center p-3 gap-4">
                        <div className="flex flex-wrap items-center gap-3 flex-1 w-full max-w-xl">
                            <div className="relative min-w-48 flex-1">
                                <MagnifyingGlass className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"  weight="duotone"/>
                                <Input
                                    className="pl-10 pr-12 font-medium"
                                    placeholder="Search specific records to verify..."
                                    aria-label="Search records"
                                    value={searchTerm}
                                    onChange={e => {
                                        setSearchTerm(e.target.value);
                                        setPage(1);
                                    }}
                                />
                                {searchTerm && <button aria-label="Clear search" onClick={() => {
                                    setSearchTerm('');
                                    setPage(1);
                                }} className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-gray-500 hover:text-ink"><X className="w-4 h-4"  weight="duotone"/></button>}
                            </div>

                            <div className="flex items-center gap-1 p-1 bg-washi-deep rounded-full">
                                <button aria-pressed={filter === 'all'} onClick={() => { setFilter('all'); setPage(1); }} className={cn("px-5 min-h-11 py-1.5 rounded-full text-xs font-semibold transition", filter === 'all' ? "bg-ink text-white" : "text-gray-700 hover:bg-white")}>All</button>
                                <button aria-pressed={filter === 'issues_only'} onClick={() => { setFilter('issues_only'); setPage(1); }} className={cn("px-5 min-h-11 py-1.5 rounded-full text-xs font-semibold transition", filter === 'issues_only' ? "bg-ink text-white" : "text-gray-700 hover:bg-white")}>Issues</button>
                            </div>
                        </div>

                        <div className="flex gap-4 items-center">
                            <div className="hidden xl:flex gap-6 text-xs font-semibold text-gray-600">
                                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-red-400" /> Mismatch</div>
                                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-amber-400" /> Partial</div>
                                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-orange-400" /> Dupe</div>
                            </div>

                            {displayedResults.some(canFix) && (
                                <Button onClick={handleSyncAll} className="h-11 font-semibold">
                                    <Checks className="w-4 h-4 mr-2"  weight="duotone"/> Quick fix filtered
                                </Button>
                            )}
                        </div>
                    </div>

                    <Card className="overflow-hidden">
                        <div className="overflow-auto max-h-162.5 custom-scrollbar">
                            <table className="w-full text-left border-collapse min-w-300">
                                <thead className="sticky top-0 z-20 bg-gray-50/95 border-b border-gray-100">
                                    <tr>
                                        <th className="p-4 w-12 text-center text-xs font-semibold text-gray-500">#</th>
                                        <th className="p-4 text-xs font-semibold text-gray-500 ">Ref Point ({project.duplicateKey})</th>
                                        {project.columnMappings.map((m, i) => (
                                            <th key={i} className="p-4 text-xs font-semibold text-gray-500 ">
                                                {m.targetColumn}
                                                {project.sources.length > 1 && <span className="block normal-case font-medium text-gray-400">{project.sources.find(s => s.id === m.sourceId)?.name}</span>}
                                            </th>
                                        ))}
                                        <th className="p-4 w-40 text-center text-xs font-semibold text-gray-500 sticky right-0 bg-gray-50/95 shadow-[-10px_0_20px_-5px_rgba(0,0,0,0.05)] border-l border-gray-100">Operation</th>
                                    </tr>
                                </thead>
                                <tbody className="text-[13px] font-medium">
                                    <AnimatePresence initial={false}>
                                        {paginatedResults.map((r, i) => (
                                            <motion.tr
                                                key={r.id}
                                                layout="position"
                                                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                                className={cn(
                                                    "group border-b border-gray-50/50 transition h-24",
                                                    r.status === 'mismatch' ? 'bg-error-50/10 hover:bg-error-50/30' :
                                                        r.status === 'partial' ? 'bg-amber-50/10 hover:bg-amber-50/30' :
                                                            r.status === 'duplicate' ? 'bg-orange-50/10 hover:bg-orange-50/30' :
                                                                r.status === 'missing_in_source' ? 'bg-gray-50/30 hover:bg-gray-100' : 'hover:bg-gray-50/80'
                                                )}
                                            >
                                                <td className="p-4 text-center font-mono text-xs text-gray-300">{((currentPage - 1) * ROWS_PER_PAGE) + i + 1}</td>
                                                <td className="p-4">
                                                    <div className="flex flex-col gap-1">
                                                        <span className="font-mono font-semibold text-ink leading-none antialiased">{r.label}</span>
                                                        <div className="flex gap-1.5 flex-wrap">
                                                            {r.status === 'missing_in_target' && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-xs font-semibold border border-amber-200 shadow-sm">Not in Target</span>}
                                                            {r.ambiguous && <span className="px-1.5 py-0.5 rounded bg-orange-100 text-orange-700 text-xs font-semibold border border-orange-200 shadow-sm">Duplicate Reference Key</span>}
                                                            {r.isDuplicate && <span className="px-1.5 py-0.5 rounded bg-orange-100 text-orange-700 text-xs font-semibold border border-orange-200 shadow-sm">Duplicate Detected</span>}
                                                            {r.missingFrom.length > 0 && <span className="px-1.5 py-0.5 rounded bg-gray-200 text-gray-600 text-xs font-semibold shadow-sm">Not in {r.missingFrom.join(', ')}</span>}
                                                            {r.status === 'partial' && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-xs font-semibold border border-amber-200 shadow-sm">Partial Match</span>}
                                                            {r.status === 'mismatch' && <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-xs font-semibold border border-red-200 shadow-sm">Data Mismatch</span>}
                                                        </div>
                                                    </div>
                                                </td>
                                                {project.columnMappings.map((m, mappingIndex) => {
                                                    const isMismatch = r.mismatched.includes(mappingIndex);
                                                    const isPartial = r.partial.includes(mappingIndex);
                                                    const sVal = r.sourceValues[mappingIndex] ?? '';
                                                    const tVal = r.data[m.targetColumn] ?? '';

                                                    return (
                                                        <td key={mappingIndex} className="p-4 relative">
                                                            <div className={cn(
                                                                "px-4 py-3 rounded-2xl transition antialiased",
                                                                isMismatch ? "bg-error-50 text-red-700 border border-red-100" :
                                                                    isPartial ? "bg-amber-50 text-amber-700 border border-amber-200" : "text-gray-600 bg-gray-50/50 border border-gray-100/50"
                                                            )}>
                                                                {r.targetIndex === null ? (
                                                                    <span className="text-gray-500">{sVal ? `Reference: ${sVal}` : '-'}</span>
                                                                ) : (
                                                                    <>
                                                                        <DiffHighlight sVal={sVal} tVal={tVal} />
                                                                        {!tVal && <span className="text-gray-500 ">Empty</span>}
                                                                        {(isMismatch || isPartial) && <span className="sr-only">Reference value: {sVal || 'empty'}</span>}
                                                                    </>
                                                                )}
                                                            </div>
                                                            {(isMismatch || isPartial) && (
                                                                <div aria-hidden="true" className="absolute top-1 right-6 z-10 scale-90 opacity-0 group-hover:opacity-100 transition pointer-events-none">
                                                                    <div className="bg-success-600 text-white text-xs font-semibold px-3 py-1.5 rounded-full shadow-soft flex items-center gap-2 border border-white/20">
                                                                        <ArrowRight className="w-3 h-3"  weight="duotone"/> Correct: {sVal || '(empty)'}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </td>
                                                    );
                                                })}
                                                <td className="p-4 text-center sticky right-0 group-hover:bg-primary-50/50 transition shadow-[-20px_0_30px_-5px_rgba(0,0,0,0.03)] border-l border-gray-100 bg-white">
                                                    {canFix(r) ? (
                                                        <Button size="sm" onClick={() => handleFixRow(r)} className="h-11 px-5 border border-gray-300 bg-white text-ink hover:bg-washi-deep font-semibold text-xs">
                                                            <ArrowCounterClockwise className="w-4 h-4 mr-2"  weight="duotone"/> Repair
                                                        </Button>
                                                    ) : r.status === 'identical' ? (
                                                        <div className="flex items-center justify-center gap-2.5 text-success-500 bg-success-50/80 py-2 rounded-2xl border border-success-100">
                                                            <CheckCircle className="w-5 h-5 shrink-0"  weight="duotone"/>
                                                            <span className="text-xs font-semibold ">Verified</span>
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-col items-center justify-center gap-1 opacity-20">
                                                            <Info className="w-5 h-5"  weight="duotone"/>
                                                            <span className="text-xs font-semibold">Skip</span>
                                                        </div>
                                                    )}
                                                </td>
                                            </motion.tr>
                                        ))}
                                    </AnimatePresence>
                                </tbody>
                            </table>
                        </div>
                    </Card>

                    {totalPages > 1 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 text-sm pt-4">
                            <span className="text-gray-600 font-semibold">Page {currentPage} of {totalPages} <span className="text-gray-300 mx-2">|</span> {displayedResults.length} records</span>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage(currentPage - 1)}
                                    disabled={currentPage === 1}
                                    className="h-11 font-semibold"
                                >
                                    Previous
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage(currentPage + 1)}
                                    disabled={currentPage === totalPages}
                                    className="h-11 font-semibold"
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="audit" className="outline-none">
                    <Card className="overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 p-6">
                            <div>
                                <h3 className="text-xl font-semibold text-ink mb-1">Audit Trail Logging</h3>
                                <p className="text-sm text-gray-500">Every manual and automatic synchronization is recorded here.</p>
                            </div>
                            <Button variant="outline" onClick={() => setProject(p => ({ ...p, auditLog: [] }))} className="h-11">Clear Logs</Button>
                        </div>
                        <div className="overflow-auto max-h-125 p-2 custom-scrollbar">
                            {project.auditLog.length === 0 ? (
                                <div className="p-20 text-center space-y-4 opacity-30">
                                    <ClockCounterClockwise className="w-16 h-16 mx-auto mb-4"  weight="duotone"/>
                                    <p className="font-semibold ">No changes recorded yet</p>
                                </div>
                            ) : (
                                <table className="w-full text-left border-collapse">
                                    <thead className="text-xs font-semibold text-gray-600border-b border-gray-50">
                                        <tr>
                                            <th className="p-4">Time</th>
                                            <th className="p-4">Target Row</th>
                                            <th className="p-4">Field</th>
                                            <th className="p-4">Change Log</th>
                                            <th className="p-4 w-28 text-center" />
                                        </tr>
                                    </thead>
                                    <tbody className="text-sm">
                                        {project.auditLog.map((log, i) => (
                                            <tr key={i} className="border-b border-gray-50/50 hover:bg-gray-50/50 transition-colors">
                                                <td className="p-4 text-xs text-gray-400 font-mono ">{new Date(log.timestamp).toLocaleTimeString()}</td>
                                                <td className="p-4 font-semibold text-ink">Row {log.targetIndex + 1}</td>
                                                <td className="p-4"><span className="px-2 py-1 bg-primary-50 text-primary-700 rounded-lg font-semibold text-xs">{log.column}</span></td>
                                                <td className="p-4">
                                                    <div className="flex items-center gap-3">
                                                        <span className="text-red-400 line-through bg-error-50 px-2 py-0.5 rounded text-xs">{log.oldValue || '(empty)'}</span>
                                                        <ArrowRight className="w-3 h-3 text-gray-300"  weight="duotone"/>
                                                        <span className="text-success-700 font-semibold bg-success-50 px-2 py-0.5 rounded text-xs">{log.newValue || '(empty)'}</span>
                                                    </div>
                                                </td>
                                                <td className="p-4 text-center">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleUndo(i)}
                                                        className="h-11 px-3 text-gray-600 hover:text-ink font-semibold text-xs"
                                                    >
                                                        <ArrowCounterClockwise className="w-3.5 h-3.5 mr-1.5"  weight="duotone"/> Undo
                                                    </Button>
                                                </td>
                                            </tr>
                                        )).reverse()}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </Card>
                </TabsContent>
            </Tabs>

            <div className="border-t border-gray-200 pt-6 text-center">
                <p className="text-xs font-semibold flex items-center justify-center gap-4">
                    <span className="flex items-center gap-2 text-gray-500"><Database className="w-3.5 h-3.5" weight="duotone" /> Processed and saved only in this browser</span>
                </p>
            </div>
        </div>
    );
}
