
"use client"

import { ZipDownloadProgress, ZipFileEntry } from "../types"
import { displayName, formatSize } from "../lib/zip-utils"
import { File, Folder, DownloadSimple, MagnifyingGlass, HardDrive, Trash, ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import { Button } from "@/components/ui/button"
import { useState, useMemo } from "react"
import { cn } from "@/lib/utils"

interface ZipFileListProps {
    files: ZipFileEntry[];
    zipName: string;
    progress: ZipDownloadProgress | null;
    onDownload: (entries: ZipFileEntry[]) => void;
    onReset: () => void;
}

// Rendering every row of a very large archive would freeze the page.
const PAGE_SIZE = 500;
// Above this many files, "download all" asks before filling the downloads folder.
const CONFIRM_FILE_COUNT = 20;

export function ZipFileList({ files, zipName, progress, onDownload, onReset }: ZipFileListProps) {
    const [search, setSearch] = useState("")
    const [limit, setLimit] = useState(PAGE_SIZE)

    const filteredFiles = useMemo(() => {
        return files.filter(f => f.path.toLowerCase().includes(search.toLowerCase()))
    }, [files, search])

    const matches = filteredFiles.filter(f => !f.isDirectory)
    const fileCount = files.filter(f => !f.isDirectory).length
    const totalSize = files.reduce((sum, f) => sum + (f.size ?? 0), 0)

    const downloadAll = () => {
        const size = formatSize(matches.reduce((sum, f) => sum + (f.size ?? 0), 0))
        if (
            matches.length > CONFIRM_FILE_COUNT &&
            !window.confirm(`This starts ${matches.length} separate downloads (${size}). Your browser may ask you to allow them. Continue?`)
        ) {
            return;
        }
        onDownload(matches);
    }

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 border-b border-gray-200 p-4 md:flex-row md:items-center">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            onClick={onReset}
                            aria-label="Open another archive"
                            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-700 transition-colors hover:bg-washi-deep hover:text-ink"
                        >
                            <ArrowLeft className="w-5 h-5"  weight="duotone"/>
                        </button>
                        <div className="min-w-0">
                            <h2 className="font-semibold text-ink truncate max-w-[200px] md:max-w-xs" title={zipName}>
                                {zipName}
                            </h2>
                            <p className="font-mono text-xs text-gray-600">{fileCount} files, {formatSize(totalSize)} uncompressed</p>
                        </div>
                    </div>

                    <div className="group relative flex flex-1 md:max-w-md">
                        <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-primary transition-colors"  weight="duotone"/>
                        <input
                            type="search"
                            aria-label="Search files by name"
                            placeholder="Search files inside zip..."
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value)
                                setLimit(PAGE_SIZE)
                            }}
                            className="field pl-10 text-sm"
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            onClick={downloadAll}
                            disabled={progress !== null || matches.length === 0}
                            className="flex-1 md:flex-none"
                        >
                            <DownloadSimple className="w-4 h-4 mr-2"  weight="duotone"/>
                            <span aria-live="polite">
                                {progress
                                    ? `Extracting ${progress.done + 1} of ${progress.total}`
                                    : search ? `Download matches (${matches.length})` : "Download all"}
                            </span>
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onReset}
                            aria-label="Close archive"
                            className="shrink-0 text-gray-600 hover:bg-red-50 hover:text-red-600"
                        >
                            <Trash className="w-4 h-4"  weight="duotone"/>
                        </Button>
                    </div>
                </div>

                {/* File List */}
                <div className="max-h-[600px] overflow-auto scrollbar-themed">
                    <div className="divide-y divide-gray-200">
                        {filteredFiles.length > 0 ? (
                            filteredFiles.slice(0, limit).map((file) => (
                                <div
                                    key={file.path}
                                    className={cn(
                                        "group/file flex items-center justify-between gap-3 px-4 py-2 transition-colors hover:bg-washi-deep",
                                        file.isDirectory ? "bg-washi" : "bg-white"
                                    )}
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        {file.isDirectory
                                            ? <Folder className="size-6 shrink-0 text-amber-600" weight="duotone" />
                                            : <File className="size-6 shrink-0 text-primary" weight="duotone" />}
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-ink truncate" title={displayName(file.path)}>
                                                {displayName(file.path)}
                                            </p>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                {file.size !== undefined && (
                                                    <span className="font-mono text-xs text-gray-600">
                                                        {formatSize(file.size)}
                                                    </span>
                                                )}
                                                {file.isDirectory && (
                                                    <span className="text-xs text-gray-600">
                                                        Directory
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {!file.isDirectory && (
                                        <button
                                            onClick={() => onDownload([file])}
                                            disabled={progress !== null}
                                            aria-label={`Download ${file.name}`}
                                            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-700 transition-colors hover:bg-primary-50 hover:text-primary disabled:cursor-wait md:opacity-0 md:group-hover/file:opacity-100 md:focus-visible:opacity-100"
                                            title="Download this file"
                                        >
                                            <DownloadSimple className="w-4 h-4"  weight="duotone"/>
                                        </button>
                                    )}
                                </div>
                            ))
                        ) : (
                            <div className="py-20 flex flex-col items-center justify-center text-center space-y-4">
                                <HardDrive className="size-10 text-gray-500" weight="duotone"/>
                                <div className="space-y-1">
                                    <p className="font-semibold text-ink">No files found</p>
                                    <p className="text-sm text-gray-600">Try searching for something else</p>
                                </div>
                            </div>
                        )}
                        {filteredFiles.length > limit && (
                            <button
                                onClick={() => setLimit(limit + PAGE_SIZE)}
                                className="w-full p-4 text-sm font-semibold text-primary hover:bg-washi-deep cursor-pointer"
                            >
                                Show more ({filteredFiles.length - limit} hidden)
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
