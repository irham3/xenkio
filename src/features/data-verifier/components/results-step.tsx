import { Choices } from '@/components/tools/spread';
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

    const figures = [
        { label: 'Mismatches', value: stats.mismatch, ink: 'text-error-600' },
        { label: 'Duplicates', value: stats.dupes, ink: 'text-ink' },
        { label: 'Missing ref', value: stats.missingReference, ink: 'text-ink' },
        { label: 'Missing target', value: stats.missingTarget, ink: 'text-ink' },
        { label: 'Fixed logs', value: stats.fixes, ink: 'text-success-700' },
    ];

    return (
        <div className="space-y-7">
            <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
                <p>
                    <span className="block text-6xl leading-none font-semibold text-ink tabular-nums">
                        {stats.score}%
                    </span>
                    <span className="text-gray-600">Cleanse score</span>
                </p>
                <dl className="flex flex-wrap gap-x-7 gap-y-2">
                    {figures.map((figure) => (
                        <div key={figure.label}>
                            <dt className="text-[0.9375rem] text-gray-600">{figure.label}</dt>
                            <dd className={`text-2xl font-semibold tabular-nums ${figure.ink}`}>{figure.value}</dd>
                        </div>
                    ))}
                </dl>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <button
                    type="button"
                    onClick={() => downloadCsv(exportMatrix(), 'verified_data.csv')}
                    className="btn-primary"
                >
                    Download CSV
                </button>
                <button type="button" onClick={handleCopyTSV} className="btn-secondary">
                    Copy to clipboard
                </button>
                <button type="button" onClick={handleExportReport} className="btn-secondary">
                    Issue report
                </button>
                <button
                    type="button"
                    onClick={() => setSaved((prev) => ({ ...prev, hasRun: false }))}
                    className="link-action"
                >
                    Adjust mapping
                </button>
            </div>

            <Choices
                legend="View"
                name="verifier-view"
                value={activeTab === 'audit' ? 'audit' : 'verifier'}
                options={[
                    { value: 'verifier', label: 'Comparison view' },
                    { value: 'audit', label: `Audit trail (${stats.fixes})` },
                ]}
                onChange={setActiveTab}
            />

            {activeTab === 'audit' ? (
                <AuditTrail
                    project={project}
                    onClear={() => setProject((p) => ({ ...p, auditLog: [] }))}
                    onUndo={handleUndo}
                />
            ) : (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                        <input
                            type="search"
                            className="field min-w-48 flex-1"
                            placeholder="Search specific records to verify..."
                            aria-label="Search records"
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setPage(1);
                            }}
                        />
                        <Choices
                            legend="Rows"
                            name="verifier-filter"
                            value={filter === 'issues_only' ? 'issues_only' : 'all'}
                            options={[
                                { value: 'all', label: 'All' },
                                { value: 'issues_only', label: 'Issues' },
                            ]}
                            onChange={(value) => {
                                setFilter(value);
                                setPage(1);
                            }}
                        />
                        {displayedResults.some(canFix) && (
                            <button type="button" onClick={handleSyncAll} className="btn-secondary">
                                Quick fix filtered
                            </button>
                        )}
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
                </div>
            )}
        </div>
    );
}
