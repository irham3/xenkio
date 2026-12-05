import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    DownloadSimple,
    MagnifyingGlass,
    Checks,
    X,
    Clipboard,
    Table,
    ArrowCounterClockwise,
    ClockCounterClockwise,
} from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Project } from '../types';
import { canFix } from '../lib/results';
import type { DataVerifier } from '../hooks/use-data-verifier';
import { ResultsTable } from './results-table';
import { AuditTrail } from './audit-trail';

export function ResultsStep({ verifier, project }: { verifier: DataVerifier; project: Project }) {
    const {
        view,
        stats,
        setSaved,
        setProject,
        handleCopyTSV,
        exportMatrix,
        downloadCsv,
        handleExportReport,
        handleSyncAll,
        handleFixRow,
        handleUndo,
    } = verifier;
    const {
        filter,
        setFilter,
        searchTerm,
        setSearchTerm,
        activeTab,
        setActiveTab,
        setPage,
        displayedResults,
        totalPages,
        currentPage,
        paginatedResults,
    } = view;

    return (
        <div className="space-y-6 animate-in fade-in duration-700">
            <div className="flex flex-col lg:flex-row gap-6 items-stretch">
                <Card className="flex-1 min-w-0 p-6 flex flex-wrap gap-x-10 gap-y-6 items-center">
                    <div className="shrink-0">
                        <div className="flex items-end gap-3">
                            <span className="text-5xl font-semibold text-ink leading-none">{stats.score}%</span>
                            <div className="flex flex-col">
                                <span className="text-sm font-semibold text-ink leading-none">Cleanse</span>
                                <span className="text-xs font-semibold text-gray-400">score %</span>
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
                            <span className="block text-3xl font-semibold text-amber-600">
                                {stats.missingReference}
                            </span>
                            <span className="text-xs font-semibold text-gray-600">Missing ref</span>
                        </div>
                        <div className="text-center">
                            <span className="block text-3xl font-semibold text-amber-600">{stats.missingTarget}</span>
                            <span className="text-xs font-semibold text-gray-600">Missing target</span>
                        </div>
                        <div className="text-center sm:border-l sm:border-gray-200 sm:pl-6">
                            <span className="block text-3xl font-semibold text-success-600">{stats.fixes}</span>
                            <span className="text-xs font-semibold text-gray-600">Fixed logs</span>
                        </div>
                    </div>
                </Card>

                <div className="flex flex-wrap lg:flex-col gap-3 justify-center">
                    <Button variant="outline" onClick={handleCopyTSV} className="h-11 font-semibold">
                        <Clipboard className="w-5 h-5 mr-2" /> Copy to clipboard
                    </Button>
                    <Button
                        onClick={() => downloadCsv(exportMatrix(), 'verified_data.csv')}
                        className="h-11 font-semibold"
                    >
                        <DownloadSimple className="w-5 h-5 mr-2" weight="duotone" /> Download CSV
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
                            <Checks className="w-4 h-4 mr-2" weight="duotone" /> Comparison view
                        </TabsTrigger>
                        <TabsTrigger value="audit" className="px-4 font-semibold">
                            <ClockCounterClockwise className="w-4 h-4 mr-2" weight="duotone" /> Audit trail (
                            {stats.fixes})
                        </TabsTrigger>
                    </TabsList>

                    <div className="flex gap-4 self-end sm:self-auto">
                        <Button
                            variant="ghost"
                            onClick={() => setSaved((prev) => ({ ...prev, hasRun: false }))}
                            className="h-11 font-semibold text-gray-600 hover:text-ink"
                        >
                            <ArrowCounterClockwise className="w-4 h-4 mr-2" weight="duotone" /> Adjust mapping
                        </Button>
                    </div>
                </div>

                <TabsContent value="verifier" className="space-y-4 outline-none">
                    <div className="panel flex flex-col md:flex-row justify-between items-center p-3 gap-4">
                        <div className="flex flex-wrap items-center gap-3 flex-1 w-full max-w-xl">
                            <div className="relative min-w-48 flex-1">
                                <MagnifyingGlass
                                    className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
                                    weight="duotone"
                                />
                                <Input
                                    className="pl-10 pr-12 font-medium"
                                    placeholder="Search specific records to verify..."
                                    aria-label="Search records"
                                    value={searchTerm}
                                    onChange={(e) => {
                                        setSearchTerm(e.target.value);
                                        setPage(1);
                                    }}
                                />
                                {searchTerm && (
                                    <button
                                        aria-label="Clear search"
                                        onClick={() => {
                                            setSearchTerm('');
                                            setPage(1);
                                        }}
                                        className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-gray-500 hover:text-ink"
                                    >
                                        <X className="w-4 h-4" weight="duotone" />
                                    </button>
                                )}
                            </div>

                            <div className="flex items-center gap-1 p-1 bg-washi-deep rounded-full">
                                <button
                                    aria-pressed={filter === 'all'}
                                    onClick={() => {
                                        setFilter('all');
                                        setPage(1);
                                    }}
                                    className={cn(
                                        'px-5 min-h-11 py-1.5 rounded-full text-xs font-semibold transition',
                                        filter === 'all' ? 'bg-solid text-white' : 'text-gray-700 hover:bg-surface',
                                    )}
                                >
                                    All
                                </button>
                                <button
                                    aria-pressed={filter === 'issues_only'}
                                    onClick={() => {
                                        setFilter('issues_only');
                                        setPage(1);
                                    }}
                                    className={cn(
                                        'px-5 min-h-11 py-1.5 rounded-full text-xs font-semibold transition',
                                        filter === 'issues_only'
                                            ? 'bg-solid text-white'
                                            : 'text-gray-700 hover:bg-surface',
                                    )}
                                >
                                    Issues
                                </button>
                            </div>
                        </div>

                        <div className="flex gap-4 items-center">
                            <div className="hidden xl:flex gap-6 text-xs font-semibold text-gray-600">
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full bg-error-500" /> Mismatch
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full bg-amber-400" /> Partial
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full bg-gray-500" /> Dupe
                                </div>
                            </div>

                            {displayedResults.some(canFix) && (
                                <Button onClick={handleSyncAll} className="h-11 font-semibold">
                                    <Checks className="w-4 h-4 mr-2" weight="duotone" /> Quick fix filtered
                                </Button>
                            )}
                        </div>
                    </div>

                    <ResultsTable
                        project={project}
                        paginatedResults={paginatedResults}
                        currentPage={currentPage}
                        totalPages={totalPages}
                        totalRecords={displayedResults.length}
                        onPageChange={setPage}
                        onFixRow={handleFixRow}
                    />
                </TabsContent>

                <TabsContent value="audit" className="outline-none">
                    <AuditTrail
                        project={project}
                        onClear={() => setProject((p) => ({ ...p, auditLog: [] }))}
                        onUndo={handleUndo}
                    />
                </TabsContent>
            </Tabs>
        </div>
    );
}
