"use client"

import { UploadSimple, FileText, Gear } from '@phosphor-icons/react/dist/ssr';
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { LoadingStrategy } from "../types"

interface DocumentUploaderProps {
    isDragActive: boolean
    openDialog: () => void
    strategy: LoadingStrategy
    onStrategyChange: (strategy: LoadingStrategy) => void
}

export function DocumentUploader({ isDragActive, openDialog, strategy, onStrategyChange }: DocumentUploaderProps) {
    return (
        <div className="w-full space-y-4">
            <div
                onClick={openDialog}
                className={cn("dropzone cursor-pointer px-6 py-12", isDragActive && "border-primary bg-primary-50")}
            >
                <div className="flex flex-col items-center justify-center text-center gap-4">
                    <UploadSimple className="size-10 text-primary" weight="duotone"/>
                    <div className="space-y-2">
                        <h2 className="text-lg font-semibold text-ink">
                            {isDragActive ? "Drop your document here" : "Select document to convert"}
                        </h2>
                        <p className="text-gray-600">
                            or drag and drop your file here (PDF, DOCX, XLSX, PPTX, HTML, CSV and more)
                        </p>
                    </div>
                    {/* The click bubbles to the drop area, which opens the file dialog once. */}
                    <Button size="lg" type="button">
                        <FileText className="w-4 h-4 mr-2"  weight="duotone"/>
                        Choose file
                    </Button>
                </div>
            </div>

            <div className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center space-x-3">
                    <Gear className="size-5 shrink-0 text-gray-600" />
                    <div>
                        <h2 className="text-sm font-semibold text-ink">Dependency loading strategy</h2>
                        <p className="text-xs text-gray-600">
                            {strategy === 'preload' 
                                ? "Downloads MarkItDown up front. Needed for EPUB and ZIP." 
                                : "Downloads a small parser per format when needed."}
                        </p>
                    </div>
                </div>
                <select 
                    aria-label="Dependency loading strategy"
                    value={strategy}
                    onChange={(e) => onStrategyChange(e.target.value === 'lazy' ? 'lazy' : 'preload')}
                    className="field text-sm sm:w-auto"
                >
                    <option value="preload">Preload all (recommended)</option>
                    <option value="lazy">Lazy load (bandwidth saver)</option>
                </select>
            </div>
        </div>
    )
}
