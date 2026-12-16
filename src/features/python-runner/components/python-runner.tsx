'use client';

import { useEffect, useRef, useState } from 'react';
import { DownloadSimple, FolderOpen, Play, Plus, Stop } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { Button } from '@/components/ui/button';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useLeaveGuard } from '@/lib/leave-guard';
import { downloadBlob } from '@/features/merge-pdf/lib/pdf-utils';
import { PythonKernel } from '../lib/kernel';
import {
    appendOutput,
    newCell,
    newNotebook,
    parseNotebook,
    serializeNotebook,
    type Cell,
    type Notebook,
} from '../lib/notebook';
import { NotebookCell } from './notebook-cell';

const EXAMPLE = 'import sys\n\nprint(sys.version)\nsum(range(101))';

const starter = (): Notebook => newNotebook([{ ...newCell('code', EXAMPLE), key: 'first' }]);

export function PythonRunner() {
    const [notebook, setNotebook] = useState(starter);
    const [name, setName] = useState('notebook.ipynb');
    const [running, setRunning] = useState<string | null>(null);
    const [status, setStatus] = useState('');
    const [error, setError] = useState('');
    const [dirty, setDirty] = useState(false);
    const kernel = useRef<PythonKernel | null>(null);
    const count = useRef(0);
    const ready = useDownloaded('python-runner');
    const busy = running !== null;

    useEffect(() => () => kernel.current?.stop(), []);
    useLeaveGuard(dirty || busy, () => kernel.current?.stop(), {
        title: 'Leave this notebook?',
        description: 'Changes you have not downloaded and every Python variable are lost.',
        leave: 'Leave',
        stay: 'Stay',
    });

    const updateCell = (key: string, change: (cell: Cell) => Cell) =>
        setNotebook((current) => ({
            ...current,
            cells: current.cells.map((cell) => (cell.key === key ? change(cell) : cell)),
        }));

    const run = async (cells: Cell[]) => {
        const python = (kernel.current ??= new PythonKernel());
        setDirty(true);
        for (const cell of cells) {
            const number = ++count.current;
            setRunning(cell.key);
            updateCell(cell.key, (current) => ({ ...current, outputs: [], executionCount: null }));
            const result = await python.run(cell.source, number, {
                status: setStatus,
                output: (output) =>
                    updateCell(cell.key, (current) => ({
                        ...current,
                        outputs: appendOutput(current.outputs, output),
                    })),
            });
            updateCell(cell.key, (current) => ({ ...current, executionCount: number }));
            if (result === 'stopped') setError('Stopped. Python restarts on the next run, without its variables.');
            if (result !== 'ok') break;
        }
        setRunning(null);
        setStatus('');
    };

    const start = (cells: Cell[]) => {
        setError('');
        void run(cells);
    };

    const open = async (file: File) => {
        setError('');
        try {
            const text = await file.text();
            const isScript = file.name.toLowerCase().endsWith('.py');
            const opened = isScript ? newNotebook([newCell('code', text)]) : parseNotebook(text);
            kernel.current?.stop();
            count.current = 0;
            setNotebook(opened);
            setName(isScript ? file.name.replace(/\.py$/i, '.ipynb') : file.name);
            setDirty(false);
        } catch (problem) {
            setError(problem instanceof Error ? problem.message : 'This file could not be opened.');
        }
    };

    const add = (type: 'code' | 'markdown') => {
        setNotebook((current) => ({ ...current, cells: [...current.cells, newCell(type)] }));
        setDirty(true);
    };

    const save = () => {
        downloadBlob(new Blob([serializeNotebook(notebook)], { type: 'application/x-ipynb+json' }), name);
        setDirty(false);
    };

    const code = notebook.cells.filter((cell) => cell.type === 'code');

    return (
        <div className="w-full space-y-4">
            <DownloadRows ids={['python-runner']} />
            <p className="text-sm text-gray-600">
                Libraries such as numpy, pandas and matplotlib download from jsDelivr the first time your code imports
                them. Code you run can use the network, so read a notebook from someone else before running it.
            </p>

            <div className="flex flex-wrap items-center gap-2">
                <label className="btn-secondary min-h-11 cursor-pointer text-sm focus-within:outline-2">
                    <FolderOpen className="mr-2 size-4" weight="bold" />
                    Open .ipynb or .py
                    <input
                        type="file"
                        accept=".ipynb,.py"
                        className="sr-only"
                        disabled={busy}
                        onChange={(event) => {
                            const file = event.target.files?.[0];
                            event.target.value = '';
                            if (file && (!dirty || window.confirm('Replace the notebook you have not downloaded?')))
                                void open(file);
                        }}
                    />
                </label>
                <Button
                    type="button"
                    className="min-h-11"
                    disabled={!ready || busy || !code.length}
                    onClick={() => start(code)}
                >
                    <Play className="mr-2 size-4" weight="fill" />
                    Run all
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    disabled={!busy}
                    onClick={() => kernel.current?.stop()}
                >
                    <Stop className="mr-2 size-4" weight="fill" />
                    Stop
                </Button>
                <Button type="button" variant="outline" className="min-h-11" onClick={save}>
                    <DownloadSimple className="mr-2 size-4" weight="bold" />
                    Download .ipynb
                </Button>
            </div>

            <p role="status" className="min-h-5 text-sm text-gray-600">
                {status}
            </p>
            {error && (
                <p role="alert" className="text-sm text-red-700 dark:text-red-400">
                    {error}
                </p>
            )}

            <ol className="space-y-3">
                {notebook.cells.map((cell, index) => (
                    <NotebookCell
                        key={cell.key}
                        cell={cell}
                        label={`${cell.type === 'code' ? 'Code' : 'Text'} cell ${index + 1}`}
                        running={running === cell.key}
                        canRun={ready && !busy}
                        onRun={() => start([cell])}
                        onChange={(source) => {
                            updateCell(cell.key, (current) => ({ ...current, source }));
                            setDirty(true);
                        }}
                        onRemove={() => {
                            setNotebook((current) => ({
                                ...current,
                                cells: current.cells.filter((other) => other.key !== cell.key),
                            }));
                            setDirty(true);
                        }}
                    />
                ))}
            </ol>

            <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" className="min-h-11" onClick={() => add('code')}>
                    <Plus className="mr-2 size-4" weight="bold" />
                    Code cell
                </Button>
                <Button type="button" variant="outline" className="min-h-11" onClick={() => add('markdown')}>
                    <Plus className="mr-2 size-4" weight="bold" />
                    Text cell
                </Button>
            </div>
        </div>
    );
}
