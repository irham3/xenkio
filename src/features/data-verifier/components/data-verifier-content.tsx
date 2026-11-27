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
import { motion, AnimatePresence } from 'framer-motion';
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
                className={cn("w-full p-5 font-mono text-sm bg-white rounded-3xl border-2 outline-none focus:ring-4 shadow-soft transition-all", className)}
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
            {middle && <span className="bg-error-500/30 text-error-900 border-b-2 border-error-500 rounded-sm">{middle}</span>}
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
            <div className="space-y-8 max-w-6xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-4xl font-black text-gray-900 font-serif">Data Verifier Pro</h2>
                    {(targetText || sourceInputs.some(s => s.content)) && (
                        <Button variant="ghost" onClick={() => setSaved(EMPTY_STATE)} className="rounded-2xl font-bold text-gray-500 hover:text-error-600">
                            <Trash className="w-4 h-4 mr-2" weight="duotone" /> Clear all data
                        </Button>
                    )}
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                    {[
                        { icon: Database, color: 'text-success-600', bg: 'bg-success-50', title: 'Power VLOOKUP', desc: 'Sync data across multiple sources instantly.' },
                        { icon: ShareNetwork, color: 'text-indigo-600', bg: 'bg-indigo-50', title: 'Copy-Paste Export', desc: 'Copy results directly back to Excel.' },
                        { icon: ClockCounterClockwise, color: 'text-primary-600', bg: 'bg-primary-50', title: 'Audit Trail', desc: 'Keep track of every change made.' }
                    ].map((item, i) => (
                        <Card key={i} className="p-5 border-none shadow-soft-xl bg-white/60 backdrop-blur-md">
                            <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-4 shadow-sm", item.bg)}>
                                <item.icon className={cn("w-6 h-6", item.color)} />
                            </div>
                            <h4 className="font-bold text-gray-900 text-lg mb-1">{item.title}</h4>
                            <p className="text-sm text-gray-500 leading-relaxed">{item.desc}</p>
                        </Card>
                    ))}
                </div>

                <div className="space-y-6">
                    <div className="space-y-3">
                        <Label className="text-lg font-bold text-indigo-700 flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-sm">1</div>
                            Target Data to Verify (e.g. Sales, Transactions)
                        </Label>
                        <TableInput
                            label="Target data"
                            className="h-64 border-indigo-100 focus:border-indigo-400 ring-indigo-50"
                            placeholder="Copy-paste your Excel data here, including the header row..."
                            value={targetText}
                            onChange={value => setSaved(prev => ({ ...prev, targetText: value }))}
                        />
                    </div>

                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <Label className="text-lg font-bold text-success-700 flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-success-100 flex items-center justify-center text-success-600 text-sm">2</div>
                                Reference Sources (Master Data)
                            </Label>
                            <Button variant="outline" size="sm" onClick={addSourceInput} className="rounded-2xl border-success-200 text-success-700 hover:bg-success-50 h-10 px-6 font-bold">
                                <Plus className="w-4 h-4 mr-2"  weight="duotone"/> Add Reference
                            </Button>
                        </div>

                        <div className="grid md:grid-cols-1 gap-6">
                            {sourceInputs.map((s) => (
                                <motion.div key={s.id} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
                                    <div className="flex gap-3 mb-2 items-center bg-gray-50 p-2 rounded-2xl border border-gray-100">
                                        <Database className="w-4 h-4 text-success-400 ml-2"  weight="duotone"/>
                                        <Input
                                            value={s.name}
                                            aria-label="Reference name"
                                            onChange={e => setSourceInput(s.id, { name: e.target.value })}
                                            className="w-48 h-8 font-black text-[10px] uppercase bg-white border-success-100 rounded-lg"
                                        />
                                        <div className="flex-1" />
                                        {sourceInputs.length > 1 && (
                                            <Button variant="ghost" size="sm" aria-label={`Remove ${s.name}`} onClick={() => removeSourceInput(s.id)} className="h-8 w-8 p-0 text-gray-300 hover:text-error-600">
                                                <X className="w-4 h-4"  weight="duotone"/>
                                            </Button>
                                        )}
                                    </div>
                                    <TableInput
                                        label={`Reference data for ${s.name}`}
                                        className="h-48 border-success-100 focus:border-success-400 ring-success-50"
                                        placeholder={`Paste master data for ${s.name}, including the header row...`}
                                        value={s.content}
                                        onChange={content => setSourceInput(s.id, { content })}
                                    />
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex justify-center pb-20">
                    <Button onClick={handleInitialize} size="lg" className="px-16 h-16 rounded-full text-lg font-black shadow-xl hover:scale-105 active:scale-95 transition-all bg-indigo-600 hover:bg-indigo-700" disabled={!targetText.trim()}>
                        Next: Map & Match <ArrowRight className="w-6 h-6 ml-3"  weight="duotone"/>
                    </Button>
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
                <div className="flex items-center justify-between">
                    <h2 className="text-3xl font-black text-gray-900 flex items-center gap-4 font-serif">
                        <Gear className="w-8 h-8 text-indigo-600"  weight="duotone"/> Verifier Configuration
                    </h2>
                    <Button variant="ghost" onClick={() => setSaved(prev => ({ ...prev, project: null }))} className="text-gray-400 hover:text-gray-900 rounded-2xl h-12 px-6"><ArrowCounterClockwise className="w-4 h-4 mr-2"  weight="duotone"/> Start Over</Button>
                </div>

                <div className="grid md:grid-cols-2 gap-8">
                    <Card className="p-8 border-none shadow-soft-xl bg-white/70 backdrop-blur-md space-y-6 rounded-3xl">
                        <h3 className="font-black text-gray-900 text-xl flex items-center gap-3"><Key className="w-5 h-5 text-indigo-600" /> Identity Logic</h3>
                        <div className="space-y-5">
                            <div className="flex items-center gap-4 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100">
                                <Checkbox id="dupe-check" checked={project.checkDuplicates} onCheckedChange={val => setProject(p => ({ ...p, checkDuplicates: val === true }))} />
                                <Label htmlFor="dupe-check" className="text-sm font-bold cursor-pointer text-indigo-900">Check duplicate rows in Target</Label>
                            </div>
                            {project.checkDuplicates && (
                                <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                                    <Label className="text-[10px] font-black uppercase text-gray-400 ml-1">Unique Identifier in Target</Label>
                                    <Select value={project.duplicateKey} onValueChange={val => setProject(p => ({ ...p, duplicateKey: val }))}>
                                        <SelectTrigger className="bg-white border-gray-200 h-12 rounded-xl shadow-sm"><SelectValue placeholder="Select ID Column" /></SelectTrigger>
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

                    <Card className="p-8 border-none shadow-soft-xl bg-white/70 backdrop-blur-md space-y-6 rounded-3xl">
                        <h3 className="font-black text-gray-900 text-xl flex items-center gap-3"><Database className="w-5 h-5 text-success-600"  weight="duotone"/> Source Linkage</h3>
                        <div className="space-y-4 max-h-75 overflow-auto pr-2 custom-scrollbar">
                            {project.sources.map(src => (
                                <div key={src.id} className="p-4 bg-success-50/50 rounded-2xl border border-success-100 flex flex-col gap-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-black uppercase text-success-700 flex items-center gap-2"><Table className="w-3.5 h-3.5"  weight="duotone"/> {src.name}</span>
                                    </div>
                                    <div className="grid grid-cols-[1fr_20px_1fr] gap-3 items-center">
                                        <div className="space-y-1">
                                            <span className="text-[9px] text-success-600 font-black uppercase ml-1">Source Key</span>
                                            <Select value={src.sourceKey} onValueChange={v => updateSource(src.id, { sourceKey: v })}>
                                                <SelectTrigger className="h-10 bg-white text-xs rounded-xl"><SelectValue /></SelectTrigger>
                                                <SelectContent>{src.headers.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
                                            </Select>
                                        </div>
                                        <div className="pt-4 text-success-300"><ArrowsLeftRight className="w-3 h-3"  weight="duotone"/></div>
                                        <div className="space-y-1">
                                            <span className="text-[9px] text-success-600 font-black uppercase ml-1">Target Key</span>
                                            <Select value={src.targetKey} onValueChange={v => updateSource(src.id, { targetKey: v })}>
                                                <SelectTrigger className="h-10 bg-white text-xs rounded-xl"><SelectValue /></SelectTrigger>
                                                <SelectContent>{project.targetHeaders.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>
                </div>

                <Card className="p-8 border-none shadow-soft-xl bg-white/70 backdrop-blur-md space-y-8 rounded-3xl mb-20">
                    <div className="flex justify-between items-center bg-gray-50/50 -mx-8 -mt-8 p-8 border-b border-gray-100 rounded-t-3xl">
                        <h3 className="font-black text-gray-900 text-xl flex items-center gap-3"><Checks className="w-6 h-6 text-primary-600"  weight="duotone"/> Comparison Attributes</h3>
                        <Button onClick={addMapping} variant="outline" size="sm" className="rounded-2xl border-indigo-200 text-indigo-700 hover:bg-indigo-50 h-10 px-6 font-bold shadow-sm">
                            <Plus className="w-4 h-4 mr-2"  weight="duotone"/> Add Column Pair
                        </Button>
                    </div>

                    <div className="space-y-4">
                        {project.columnMappings.map((m, i) => (
                            <motion.div key={i} layout className="group grid grid-cols-1 lg:grid-cols-[1.5fr_max-content_1fr_1fr_1fr_max-content] gap-4 items-end bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:border-indigo-200 hover:shadow-soft transition-all">
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black text-indigo-600 uppercase tracking-widest ml-1">Compare Target Column</Label>
                                    <Select value={m.targetColumn} onValueChange={v => updateMapping(i, { targetColumn: v })}>
                                        <SelectTrigger className="h-11 bg-white font-bold rounded-xl"><SelectValue placeholder="Target" /></SelectTrigger>
                                        <SelectContent>{project.targetHeaders.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                <div className="flex items-center justify-center pb-3.5 text-gray-200"><ArrowRight className="w-5 h-5"  weight="duotone"/></div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black text-success-600 uppercase tracking-widest ml-1">With Source</Label>
                                    <Select value={m.sourceId} onValueChange={v => {
                                        const newSrc = project.sources.find(s => s.id === v);
                                        updateMapping(i, { sourceId: v, sourceColumn: newSrc?.headers[0] || '' });
                                    }}>
                                        <SelectTrigger className="h-11 bg-white font-bold rounded-xl"><SelectValue /></SelectTrigger>
                                        <SelectContent>{project.sources.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black text-success-600 uppercase tracking-widest ml-1">Source Column</Label>
                                    <Select value={m.sourceColumn} onValueChange={v => updateMapping(i, { sourceColumn: v })}>
                                        <SelectTrigger className="h-11 bg-white font-bold rounded-xl"><SelectValue /></SelectTrigger>
                                        <SelectContent>{project.sources.find(s => s.id === m.sourceId)?.headers.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Match Methodology</Label>
                                    <Select value={m.matchType} onValueChange={v => updateMapping(i, { matchType: toMatchType(v) })}>
                                        <SelectTrigger className="h-11 bg-white rounded-xl"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="exact">Exact Match</SelectItem>
                                            <SelectItem value="contains">Contains (Partial)</SelectItem>
                                            <SelectItem value="fuzzy">Fuzzy (Typo Detection)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <Button variant="ghost" size="sm" aria-label="Remove column pair" onClick={() => removeMapping(i)} className="h-11 w-11 rounded-xl text-gray-300 hover:text-error-600 hover:bg-error-50">
                                    <Trash className="w-5 h-5"  weight="duotone"/>
                                </Button>
                            </motion.div>
                        ))}
                    </div>

                    <div className="pt-10 flex justify-center">
                        <Button onClick={runCompare} size="lg" className="px-24 h-16 rounded-full bg-indigo-600 hover:bg-indigo-700 shadow-xl text-xl font-black w-full max-w-md transition-all hover:scale-[1.03]">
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
                <Card className="flex-1 p-6 border-none shadow-soft-xl flex flex-wrap gap-x-12 gap-y-6 items-center bg-white/ backdrop-blur-md rounded-3xl">
                    <div className="shrink-0">
                        <div className="flex items-end gap-3">
                            <span className="text-5xl font-black text-indigo-600 leading-none">{stats.score}%</span>
                            <div className="flex flex-col">
                                <span className="text-sm font-black text-gray-900 leading-none">CLEANSE</span>
                                <span className="text-[11px] font-bold text-gray-400">SCORE %</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-1 justify-around gap-4 min-w-75">
                        <div className="text-center">
                            <span className="block text-3xl font-black text-error-600">{stats.mismatch}</span>
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Mismatches</span>
                        </div>
                        <div className="text-center">
                            <span className="block text-3xl font-black text-orange-500">{stats.dupes}</span>
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Duplicates</span>
                        </div>
                        <div className="text-center">
                            <span className="block text-3xl font-black text-warning-600">{stats.missingReference}</span>
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Missing Ref</span>
                        </div>
                        <div className="text-center">
                            <span className="block text-3xl font-black text-warning-600">{stats.missingTarget}</span>
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Missing Target</span>
                        </div>
                        <div className="text-center border-l border-gray-100 pl-8">
                            <span className="block text-3xl font-black text-success-600">{stats.fixes}</span>
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Fixed Logs</span>
                        </div>
                    </div>
                </Card>

                <div className="flex lg:flex-col gap-3 justify-center">
                    <Button variant="outline" onClick={handleCopyTSV} className="h-full min-h-12.5 px-8 rounded-2xl border-gray-200 bg-white hover:bg-gray-50 shadow-sm font-black text-indigo-600 group">
                        <Clipboard className="w-5 h-5 mr-3 group-hover:scale-110 transition-transform" /> COPY TO CLIPBOARD
                    </Button>
                    <Button onClick={() => downloadCsv(exportMatrix(), 'verified_data.csv')} className="h-full min-h-12.5 px-8 rounded-2xl bg-gray-900 border-gray-900 shadow-soft-xl hover:bg-black font-black text-white group">
                        <DownloadSimple className="w-5 h-5 mr-3 group-hover:translate-y-0.5 transition-transform"  weight="duotone"/> DOWNLOAD CSV
                    </Button>
                    <Button variant="outline" onClick={handleExportReport} className="h-full min-h-12.5 px-8 rounded-2xl border-gray-200 bg-white hover:bg-gray-50 shadow-sm font-black text-gray-700">
                        <Table className="w-5 h-5 mr-3" weight="duotone" /> ISSUE REPORT
                    </Button>
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
                    <TabsList className="bg-white/50 border border-white backdrop-blur-sm p-1.5 rounded-2xl gap-2 shadow-sm h-14">
                        <TabsTrigger value="verifier" className="rounded-xl px-10 font-bold data-[state=active]:bg-indigo-600 data-[state=active]:text-white h-full transition-all">
                            <Checks className="w-4 h-4 mr-2"  weight="duotone"/> Comparison View
                        </TabsTrigger>
                        <TabsTrigger value="audit" className="rounded-xl px-10 font-bold data-[state=active]:bg-indigo-600 data-[state=active]:text-white h-full transition-all">
                            <ClockCounterClockwise className="w-4 h-4 mr-2"  weight="duotone"/> Audit Trail ({stats.fixes})
                        </TabsTrigger>
                    </TabsList>

                    <div className="flex gap-4 self-end sm:self-auto">
                        <Button variant="ghost" onClick={() => setSaved(prev => ({ ...prev, hasRun: false }))} className="rounded-2xl h-11 px-6 font-bold text-gray-400 hover:text-indigo-600 hover:bg-indigo-50"><ArrowCounterClockwise className="w-4 h-4 mr-2"  weight="duotone"/> Adjust Mapping</Button>
                    </div>
                </div>

                <TabsContent value="verifier" className="space-y-4 outline-none">
                    <div className="flex flex-col md:flex-row justify-between items-center bg-white/50 p-3 rounded-2xl backdrop-blur-md border border-white/50 shadow-sm gap-4">
                        <div className="flex items-center gap-3 flex-1 w-full max-w-xl">
                            <div className="relative flex-1">
                                <MagnifyingGlass className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"  weight="duotone"/>
                                <Input
                                    className="pl-10 h-11 bg-white/80 border-gray-100 rounded-xl focus:ring-4 ring-indigo-50 font-medium"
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
                                }} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500"><X className="w-4 h-4"  weight="duotone"/></button>}
                            </div>

                            <div className="flex items-center gap-1 p-1 bg-gray-100/50 rounded-xl">
                                <button onClick={() => { setFilter('all'); setPage(1); }} className={cn("px-5 py-1.5 rounded-lg text-xs font-black transition-all", filter === 'all' ? "bg-white text-gray-900 shadow-sm" : "text-gray-400 hover:text-gray-600 uppercase tracking-widest")}>All</button>
                                <button onClick={() => { setFilter('issues_only'); setPage(1); }} className={cn("px-5 py-1.5 rounded-lg text-xs font-black transition-all", filter === 'issues_only' ? "bg-white text-error-600 shadow-sm" : "text-gray-400 hover:text-gray-600 uppercase tracking-widest")}>Issues</button>
                            </div>
                        </div>

                        <div className="flex gap-4 items-center">
                            <div className="hidden xl:flex gap-6 text-[10px] font-black uppercase text-gray-300 tracking-widest">
                                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-error-400" /> Mismatch</div>
                                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-warning-400" /> Partial</div>
                                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-orange-400" /> Dupe</div>
                            </div>

                            {displayedResults.some(canFix) && (
                                <Button onClick={handleSyncAll} className="bg-indigo-600 text-white hover:bg-indigo-700 h-11 font-black px-8 rounded-xl shadow-indigo-200 shadow-md scale-100 hover:scale-105 active:scale-95 transition-all">
                                    <Checks className="w-4 h-4 mr-2"  weight="duotone"/> QUICK FIX FILTERED
                                </Button>
                            )}
                        </div>
                    </div>

                    <Card className="border-none shadow-soft-xl overflow-hidden rounded-3xl bg-white/90 backdrop-blur-xl border border-white">
                        <div className="overflow-auto max-h-162.5 custom-scrollbar">
                            <table className="w-full text-left border-collapse min-w-300">
                                <thead className="sticky top-0 z-20 bg-gray-50/95 backdrop-blur-md border-b border-gray-100">
                                    <tr>
                                        <th className="p-4 w-12 text-center text-[10px] font-black text-gray-300 uppercase">#</th>
                                        <th className="p-4 text-[11px] font-black text-gray-500 uppercase tracking-widest">Ref Point ({project.duplicateKey})</th>
                                        {project.columnMappings.map((m, i) => (
                                            <th key={i} className="p-4 text-[11px] font-black text-gray-500 uppercase tracking-widest">
                                                {m.targetColumn}
                                                {project.sources.length > 1 && <span className="block normal-case font-medium text-gray-400">{project.sources.find(s => s.id === m.sourceId)?.name}</span>}
                                            </th>
                                        ))}
                                        <th className="p-4 w-40 text-center text-[11px] font-black text-gray-500 uppercase sticky right-0 bg-gray-50/95 shadow-[-10px_0_20px_-5px_rgba(0,0,0,0.05)] border-l border-gray-100">Operation</th>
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
                                                    "group border-b border-gray-50/50 transition-all h-24",
                                                    r.status === 'mismatch' ? 'bg-error-50/10 hover:bg-error-50/30' :
                                                        r.status === 'partial' ? 'bg-warning-50/10 hover:bg-warning-50/30' :
                                                            r.status === 'duplicate' ? 'bg-orange-50/10 hover:bg-orange-50/30' :
                                                                r.status === 'missing_in_source' ? 'bg-gray-50/30 hover:bg-gray-100' : 'hover:bg-gray-50/80'
                                                )}
                                            >
                                                <td className="p-4 text-center font-mono text-[10px] text-gray-300">{((currentPage - 1) * ROWS_PER_PAGE) + i + 1}</td>
                                                <td className="p-4">
                                                    <div className="flex flex-col gap-1">
                                                        <span className="font-mono font-black text-gray-900 leading-none antialiased">{r.label}</span>
                                                        <div className="flex gap-1.5 flex-wrap">
                                                            {r.status === 'missing_in_target' && <span className="px-1.5 py-0.5 rounded bg-warning-100 text-warning-700 text-[9px] uppercase font-black tracking-tighter border border-warning-200 shadow-sm">Not in Target</span>}
                                                            {r.ambiguous && <span className="px-1.5 py-0.5 rounded bg-orange-100 text-orange-700 text-[9px] uppercase font-black tracking-tighter border border-orange-200 shadow-sm">Duplicate Reference Key</span>}
                                                            {r.isDuplicate && <span className="px-1.5 py-0.5 rounded bg-orange-100 text-orange-700 text-[9px] uppercase font-black tracking-tighter border border-orange-200 shadow-sm">Duplicate Detected</span>}
                                                            {r.missingFrom.length > 0 && <span className="px-1.5 py-0.5 rounded bg-gray-200 text-gray-600 text-[9px] uppercase font-black tracking-tighter shadow-sm">Not in {r.missingFrom.join(', ')}</span>}
                                                            {r.status === 'partial' && <span className="px-1.5 py-0.5 rounded bg-warning-100 text-warning-700 text-[9px] uppercase font-black tracking-tighter border border-warning-200 shadow-sm">Partial Match</span>}
                                                            {r.status === 'mismatch' && <span className="px-1.5 py-0.5 rounded bg-error-100 text-error-700 text-[9px] uppercase font-black tracking-tighter border border-error-200 shadow-sm">Data Mismatch</span>}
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
                                                                "px-4 py-3 rounded-2xl transition-all group-hover:scale-[1.01] antialiased",
                                                                isMismatch ? "bg-error-50 text-error-700 border border-error-100" :
                                                                    isPartial ? "bg-warning-50 text-warning-700 border border-warning-200" : "text-gray-600 bg-gray-50/50 border border-gray-100/50"
                                                            )}>
                                                                {r.targetIndex === null ? (
                                                                    <span className="italic text-gray-500">{sVal ? `Reference: ${sVal}` : '-'}</span>
                                                                ) : (
                                                                    <>
                                                                        <DiffHighlight sVal={sVal} tVal={tVal} />
                                                                        {!tVal && <span className="text-gray-500 italic">Empty</span>}
                                                                        {(isMismatch || isPartial) && <span className="sr-only">Reference value: {sVal || 'empty'}</span>}
                                                                    </>
                                                                )}
                                                            </div>
                                                            {(isMismatch || isPartial) && (
                                                                <div aria-hidden="true" className="absolute top-1 right-6 z-10 scale-90 opacity-0 group-hover:opacity-100 group-hover:scale-100 transition-all pointer-events-none">
                                                                    <div className="bg-success-600 text-white text-[11px] font-black px-3 py-1.5 rounded-full shadow-lg flex items-center gap-2 border border-white/20">
                                                                        <ArrowRight className="w-3 h-3"  weight="duotone"/> Correct: {sVal || '(empty)'}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </td>
                                                    );
                                                })}
                                                <td className="p-4 text-center sticky right-0 group-hover:bg-indigo-50/50 backdrop-blur-sm transition-all shadow-[-20px_0_30px_-5px_rgba(0,0,0,0.03)] border-l border-gray-100 bg-white">
                                                    {canFix(r) ? (
                                                        <Button size="sm" onClick={() => handleFixRow(r)} className="h-11 px-5 rounded-2xl bg-white text-indigo-700 border-2 border-indigo-100 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 shadow-sm font-black text-xs transition-all ring-0 focus:ring-4 ring-indigo-100">
                                                            <ArrowCounterClockwise className="w-4 h-4 mr-2"  weight="duotone"/> REPAIR
                                                        </Button>
                                                    ) : r.status === 'identical' ? (
                                                        <div className="flex items-center justify-center gap-2.5 text-success-500 bg-success-50/80 py-2 rounded-2xl border border-success-100">
                                                            <CheckCircle className="w-5 h-5 shrink-0"  weight="duotone"/>
                                                            <span className="text-[10px] font-black uppercase tracking-wider">Verified</span>
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-col items-center justify-center gap-1 opacity-20">
                                                            <Info className="w-5 h-5"  weight="duotone"/>
                                                            <span className="text-[9px] font-black uppercase tracking-tighter">Skip</span>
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
                        <div className="flex items-center justify-between text-sm px-4 pt-4">
                            <span className="text-gray-500 font-bold bg-white/50 px-4 py-2 rounded-xl border border-white/50">Page {currentPage} of {totalPages} <span className="text-gray-300 mx-2">|</span> {displayedResults.length} records</span>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage(currentPage - 1)}
                                    disabled={currentPage === 1}
                                    className="rounded-xl border-white/50 bg-white/50 h-10 px-6 font-bold text-gray-700"
                                >
                                    Previous
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage(currentPage + 1)}
                                    disabled={currentPage === totalPages}
                                    className="rounded-xl border-white/50 bg-white/50 h-10 px-6 font-bold text-gray-700"
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="audit" className="outline-none">
                    <Card className="border-none shadow-soft-xl overflow-hidden rounded-3xl bg-white border border-gray-100">
                        <div className="p-8 border-b border-gray-50 flex justify-between items-center bg-gray-50/30">
                            <div>
                                <h3 className="text-xl font-black text-gray-900 mb-1">Audit Trail Logging</h3>
                                <p className="text-sm text-gray-500">Every manual and automatic synchronization is recorded here.</p>
                            </div>
                            <Button variant="outline" onClick={() => setProject(p => ({ ...p, auditLog: [] }))} className="rounded-xl h-10 border-gray-200">Clear Logs</Button>
                        </div>
                        <div className="overflow-auto max-h-125 p-2 custom-scrollbar">
                            {project.auditLog.length === 0 ? (
                                <div className="p-20 text-center space-y-4 opacity-30">
                                    <ClockCounterClockwise className="w-16 h-16 mx-auto mb-4"  weight="duotone"/>
                                    <p className="font-black uppercase tracking-[0.2em]">No changes recorded yet</p>
                                </div>
                            ) : (
                                <table className="w-full text-left border-collapse">
                                    <thead className="text-[11px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">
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
                                                <td className="p-4 text-xs text-gray-400 font-mono italic">{new Date(log.timestamp).toLocaleTimeString()}</td>
                                                <td className="p-4 font-black text-gray-900">Row {log.targetIndex + 1}</td>
                                                <td className="p-4"><span className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded-lg font-bold text-xs">{log.column}</span></td>
                                                <td className="p-4">
                                                    <div className="flex items-center gap-3">
                                                        <span className="text-error-400 line-through bg-error-50 px-2 py-0.5 rounded text-xs">{log.oldValue || '(empty)'}</span>
                                                        <ArrowRight className="w-3 h-3 text-gray-300"  weight="duotone"/>
                                                        <span className="text-success-700 font-bold bg-success-50 px-2 py-0.5 rounded text-xs">{log.newValue || '(empty)'}</span>
                                                    </div>
                                                </td>
                                                <td className="p-4 text-center">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleUndo(i)}
                                                        className="h-8 px-3 rounded-xl text-gray-400 hover:text-orange-600 hover:bg-orange-50 font-bold text-[11px]"
                                                    >
                                                        <ArrowCounterClockwise className="w-3.5 h-3.5 mr-1.5"  weight="duotone"/> UNDO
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

            <div className="text-center p-8 bg-gray-50/50 rounded-b-3xl border-t border-gray-100 -mx-4">
                <p className="text-[11px] font-black text-gray-300 uppercase flex items-center justify-center gap-4">
                    <span className="flex items-center gap-2 text-gray-500"><Database className="w-3.5 h-3.5" weight="duotone" /> Processed and saved only in this browser</span>
                </p>
            </div>
        </div>
    );
}
