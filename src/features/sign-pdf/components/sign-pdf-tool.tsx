import React from 'react';
import Image from 'next/image';
import { toast } from 'sonner';
import { useSignPdf } from '../hooks/use-sign-pdf';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SignatureCanvas } from './signature-canvas';
import { TextSignature } from './text-signature';
import { UploadSignature } from './upload-signature';
import { PdfViewer } from './pdf-viewer';
import {
    DownloadSimple,
    UploadSimple,
    TextT,
    PenNib,
    Plus,
    Trash,
    Gear,
    Palette,
} from '@phosphor-icons/react/dist/ssr';
import { useDropzone } from '@/lib/file-drop';
import { cn } from '@/lib/utils';
import { DriveLinkImport } from '@/components/shared';
import { SIGN_MODES, type SignMode } from '../types';
import { COLORS } from '../constants';

export function SignPdfTool() {
    const {
        pdf,
        error,
        isLoading,
        isSaving,
        signatures,
        selectedId,
        editingId,
        pageIndex,
        openFile,
        reset,
        applySignature,
        updateSignature,
        removeSignature,
        selectSignature,
        setEditingId,
        setPageIndex,
        download,
    } = useSignPdf();

    const [signatureColor, setSignatureColor] = React.useState(COLORS.black);
    const [activeTab, setActiveTab] = React.useState<SignMode>('draw');

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (acceptedFiles: File[]) => {
            if (acceptedFiles[0]) openFile(acceptedFiles[0]);
        },
        onDropRejected: () => toast.error('Choose a single PDF file.'),
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
    });

    const editingSignature = signatures.find((s) => s.id === editingId);

    if (!pdf) {
        return (
            <div className="mx-auto w-full max-w-4xl">
                <div
                    {...getRootProps()}
                    className={cn('dropzone cursor-pointer px-6 py-12', isDragActive && 'border-primary bg-primary-50')}
                >
                    <input {...getInputProps()} />
                    <div className="flex flex-col items-center justify-center text-center gap-4">
                        <UploadSimple className="size-10 text-brand" weight="bold" />
                        <div className="space-y-2">
                            <p className="text-lg font-semibold text-ink">
                                {isDragActive ? 'Drop your PDF here' : 'Select PDF file'}
                            </p>
                            <p className="text-gray-600">or drag and drop it here</p>
                        </div>
                        <Button size="lg" type="button" disabled={isLoading}>
                            <Plus className="w-4 h-4 mr-2" weight="bold" />
                            {isLoading ? 'Loading PDF...' : 'Select PDF file'}
                        </Button>
                        {error && (
                            <p role="alert" className="text-sm text-error-600">
                                {error}
                            </p>
                        )}
                    </div>
                </div>
                <DriveLinkImport onFile={openFile} disabled={isLoading} />
            </div>
        );
    }

    return (
        <div className="flex h-auto flex-col gap-4 lg:h-[calc(100vh-8rem)] lg:min-h-[750px] lg:flex-row">
            {/* Left Sidebar - Pdf Viewer */}
            <div className="flex h-[600px] min-w-0 flex-col gap-4 lg:h-full lg:w-2/3">
                <PdfViewer
                    pdf={pdf}
                    pageIndex={pageIndex}
                    signatures={signatures}
                    selectedId={selectedId}
                    onPageChange={setPageIndex}
                    onUpdate={updateSignature}
                    onRemove={removeSignature}
                    onSelect={selectSignature}
                />
            </div>

            {/* Right Sidebar - Tools */}
            <div className="panel scrollbar-hide flex h-full flex-col gap-6 overflow-y-auto p-5 lg:w-1/3">
                <div className="flex items-center justify-between pb-2 border-b">
                    <h2 className="text-lg font-semibold text-ink">
                        {editingSignature ? 'Edit signature' : 'Add signature'}
                    </h2>
                    <Button
                        variant="ghost"
                        onClick={reset}
                        className="text-error-600 hover:text-error-600 hover:bg-error-50"
                    >
                        Reset
                    </Button>
                </div>

                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <Palette className="w-4 h-4" weight="bold" />
                            Signature color
                        </div>
                        <span className="text-xs text-gray-600">New and edited only</span>
                    </div>
                    <div className="flex gap-2">
                        {Object.entries(COLORS).map(([name, value]) => (
                            <button
                                key={name}
                                type="button"
                                aria-label={`${name} ink`}
                                aria-pressed={signatureColor === value}
                                onClick={() => setSignatureColor(value)}
                                className={cn(
                                    'size-11 rounded-full border-2 border-white transition-shadow',
                                    signatureColor === value
                                        ? 'ring-2 ring-primary ring-offset-1'
                                        : 'ring-1 ring-gray-300',
                                )}
                                style={{ backgroundColor: value }}
                                title={name}
                            />
                        ))}
                    </div>
                </div>

                {/* Signature Tabs */}
                <div>
                    <Tabs
                        value={activeTab}
                        onValueChange={(value) => {
                            const mode = SIGN_MODES.find((m) => m === value);
                            if (mode) setActiveTab(mode);
                            setEditingId(null);
                        }}
                        className="w-full"
                    >
                        <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="draw" className="gap-2">
                                <PenNib weight="bold" className="w-4 h-4" />
                                Draw
                            </TabsTrigger>
                            <TabsTrigger value="type" className="gap-2">
                                <TextT className="w-4 h-4" weight="bold" />
                                Type
                            </TabsTrigger>
                            <TabsTrigger value="upload" className="gap-2">
                                <UploadSimple className="w-4 h-4" weight="bold" />
                                Upload
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="draw" className="mt-4 outline-none">
                            <SignatureCanvas
                                key={editingId || 'new-draw'}
                                onSave={(image) => applySignature(image, 'draw')}
                                color={signatureColor}
                                initialImage={editingSignature?.type === 'draw' ? editingSignature.dataUrl : undefined}
                            />
                        </TabsContent>
                        <TabsContent value="type" className="mt-4 outline-none">
                            <TextSignature onSave={(image) => applySignature(image, 'type')} color={signatureColor} />
                        </TabsContent>
                        <TabsContent value="upload" className="mt-4 outline-none">
                            <UploadSignature onSave={(image) => applySignature(image, 'upload')} />
                        </TabsContent>
                    </Tabs>
                </div>

                {signatures.length > 0 && (
                    <div className="space-y-3 mt-2">
                        <div className="flex items-center gap-2 text-sm font-medium text-gray-700 pb-2 border-b">
                            <Gear className="w-4 h-4" weight="bold" />
                            Manage signatures ({signatures.length})
                        </div>
                        <div className="space-y-2 max-h-56 overflow-y-auto pr-2 no-scrollbar">
                            {signatures.map((sig) => (
                                <div
                                    key={sig.id}
                                    className={cn(
                                        'flex items-center justify-between p-2 rounded-xl border transition-colors',
                                        selectedId === sig.id
                                            ? 'border-primary bg-primary-50'
                                            : 'border-gray-200 hover:bg-washi-deep',
                                    )}
                                >
                                    <button
                                        type="button"
                                        className="flex flex-1 items-center gap-3 overflow-hidden text-left cursor-pointer"
                                        aria-pressed={selectedId === sig.id}
                                        onClick={() => {
                                            setPageIndex(sig.pageIndex);
                                            selectSignature(sig.id);
                                        }}
                                    >
                                        <span className="w-12 h-8 bg-surface border rounded flex items-center justify-center p-1 shrink-0">
                                            <Image
                                                src={sig.dataUrl}
                                                alt=""
                                                width={sig.imageWidth}
                                                height={sig.imageHeight}
                                                unoptimized
                                                className="max-w-full max-h-full w-auto h-auto object-contain"
                                            />
                                        </span>
                                        <span className="truncate text-xs">
                                            <span className="block font-semibold text-ink capitalize">{sig.type}</span>
                                            <span className="block text-gray-600">Page {sig.pageIndex + 1}</span>
                                        </span>
                                    </button>
                                    <div className="flex items-center gap-1">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-11 text-gray-600 hover:text-brand hover:bg-primary-50"
                                            onClick={() => {
                                                setEditingId(sig.id);
                                                setActiveTab(sig.type);
                                                setPageIndex(sig.pageIndex);
                                                selectSignature(sig.id);
                                            }}
                                            aria-label={`Replace signature on page ${sig.pageIndex + 1}`}
                                            title="Edit signature"
                                        >
                                            <PenNib weight="bold" className="w-3.5 h-3.5" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-11 text-gray-600 hover:text-error-600 hover:bg-error-50"
                                            onClick={() => removeSignature(sig.id)}
                                            aria-label={`Remove signature on page ${sig.pageIndex + 1}`}
                                            title="Remove"
                                        >
                                            <Trash className="w-3.5 h-3.5" weight="bold" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="mt-auto pt-4 border-t space-y-3">
                    {error && (
                        <p role="alert" className="text-sm text-error-600">
                            {error}
                        </p>
                    )}
                    <Button
                        className="h-12 w-full text-base"
                        onClick={download}
                        disabled={signatures.length === 0 || isSaving}
                    >
                        {isSaving ? (
                            'Processing...'
                        ) : (
                            <>
                                <DownloadSimple className="w-5 h-5 mr-2" weight="bold" />
                                Sign and download PDF
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
