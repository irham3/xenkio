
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
import { DownloadSimple, UploadSimple, TextT, PenNib, Plus, Trash, Gear, Palette } from '@phosphor-icons/react/dist/ssr';
import { useDropzone } from 'react-dropzone';
import { cn } from '@/lib/utils';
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

    const editingSignature = signatures.find(s => s.id === editingId);

    if (!pdf) {
        return (
            <div className="w-full max-w-4xl mx-auto py-12">
                <div
                    {...getRootProps()}
                    className={cn(
                        "relative border-2 border-dashed rounded-2xl p-16 transition-all duration-300 cursor-pointer bg-white",
                        isDragActive
                            ? "border-primary-500 bg-primary-50"
                            : "border-gray-200 hover:border-primary-400 hover:bg-gray-50"
                    )}
                >
                    <input {...getInputProps()} />
                    <div className="flex flex-col items-center justify-center text-center space-y-6">
                        <div className={cn(
                            "w-20 h-20 rounded-2xl flex items-center justify-center transition-all",
                            isDragActive ? "bg-primary-100" : "bg-gray-100"
                        )}>
                            <UploadSimple className={cn(
                                "w-10 h-10 transition-colors",
                                isDragActive ? "text-primary-600" : "text-gray-400"
                            )}  weight="duotone"/>
                        </div>
                        <div className="space-y-2">
                            <p className="text-xl font-semibold text-gray-900">
                                {isDragActive ? "Drop your PDF here" : "Select PDF file"}
                            </p>
                            <p className="text-gray-500">
                                or drag and drop a PDF file here (max 20MB)
                            </p>
                        </div>
                        <Button size="lg" className="mt-4" type="button" disabled={isLoading}>
                            <Plus className="w-4 h-4 mr-2"  weight="duotone"/>
                            {isLoading ? 'Loading PDF...' : 'Select PDF file'}
                        </Button>
                        {error && (
                            <p role="alert" className="text-sm text-red-600">{error}</p>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col lg:flex-row gap-6 h-auto lg:h-[calc(100vh-250px)] lg:min-h-[750px] mb-32">
            {/* Left Sidebar - Pdf Viewer */}
            <div className="lg:w-2/3 h-[600px] lg:h-full flex flex-col gap-4">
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
            <div className="flex flex-col gap-6 bg-white p-6 rounded-xl border border-gray-200 lg:w-1/3 h-full overflow-y-auto scrollbar-hide shadow-sm">
                <div className="flex items-center justify-between pb-2 border-b">
                    <h3 className="text-lg font-bold text-gray-900">
                        {editingSignature ? 'Edit Signature' : 'Add Signature'}
                    </h3>
                    <Button variant="ghost" size="sm" onClick={reset} className="text-red-500 hover:text-red-600 hover:bg-red-50 h-8 px-2">
                        Reset
                    </Button>
                </div>

                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <Palette className="w-4 h-4"  weight="duotone"/>
                            Signature Color
                        </div>
                        <span className="text-xs text-gray-400">For new/edited signs</span>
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
                                    "w-7 h-7 rounded-full border-2 transition-all",
                                    signatureColor === value ? "border-primary-500 scale-110" : "border-gray-200 hover:scale-105"
                                )}
                                style={{ backgroundColor: value }}
                                title={name}
                            />
                        ))}
                    </div>
                </div>

                {/* Signature Tabs */}
                <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6 space-y-6">
                    <Tabs value={activeTab} onValueChange={(value) => {
                        const mode = SIGN_MODES.find((m) => m === value);
                        if (mode) setActiveTab(mode);
                        setEditingId(null);
                    }} className="w-full">
                        <TabsList className="grid w-full grid-cols-3 h-12 bg-gray-100/50 p-1 rounded-lg">
                            <TabsTrigger value="draw" className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:text-primary-600 data-[state=active]:shadow-sm rounded-md transition-all text-sm font-medium">
                                <PenNib className="w-4 h-4" />
                                Draw
                            </TabsTrigger>
                            <TabsTrigger value="type" className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:text-primary-600 data-[state=active]:shadow-sm rounded-md transition-all text-sm font-medium">
                                <TextT className="w-4 h-4"  weight="duotone"/>
                                Type
                            </TabsTrigger>
                            <TabsTrigger value="upload" className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:text-primary-600 data-[state=active]:shadow-sm rounded-md transition-all text-sm font-medium">
                                <UploadSimple className="w-4 h-4"  weight="duotone"/>
                                Upload
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="draw" className="mt-4 outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <SignatureCanvas
                                key={editingId || 'new-draw'}
                                onSave={(image) => applySignature(image, 'draw')}
                                color={signatureColor}
                                initialImage={editingSignature?.type === 'draw' ? editingSignature.dataUrl : undefined}
                            />
                        </TabsContent>
                        <TabsContent value="type" className="mt-4 outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <TextSignature
                                onSave={(image) => applySignature(image, 'type')}
                                color={signatureColor}
                            />
                        </TabsContent>
                        <TabsContent value="upload" className="mt-4 outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <UploadSignature onSave={(image) => applySignature(image, 'upload')} />
                        </TabsContent>
                    </Tabs>
                </div>

                {signatures.length > 0 && (
                    <div className="space-y-3 mt-2">
                        <div className="flex items-center gap-2 text-sm font-medium text-gray-700 pb-2 border-b">
                            <Gear className="w-4 h-4"  weight="duotone"/>
                            Manage Signatures ({signatures.length})
                        </div>
                        <div className="space-y-2 max-h-56 overflow-y-auto pr-2 no-scrollbar">
                            {signatures.map((sig) => (
                                <div
                                    key={sig.id}
                                    className={cn(
                                        "flex items-center justify-between p-2 rounded-lg border transition-all",
                                        selectedId === sig.id ? "border-primary-500 bg-primary-50 shadow-sm" : "border-gray-100 hover:bg-gray-50"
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
                                        <span className="w-12 h-8 bg-white border rounded flex items-center justify-center p-1 shrink-0">
                                            <Image
                                                src={sig.dataUrl}
                                                alt=""
                                                width={sig.imageWidth}
                                                height={sig.imageHeight}
                                                unoptimized
                                                className="max-w-full max-h-full w-auto h-auto object-contain"
                                            />
                                        </span>
                                        <span className="text-[11px] truncate">
                                            <span className="block font-semibold text-gray-900 capitalize">{sig.type}</span>
                                            <span className="block text-gray-500">Page {sig.pageIndex + 1}</span>
                                        </span>
                                    </button>
                                    <div className="flex items-center gap-1">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7 text-gray-400 hover:text-primary-600 hover:bg-primary-50"
                                            onClick={() => {
                                                setEditingId(sig.id);
                                                setActiveTab(sig.type);
                                                setPageIndex(sig.pageIndex);
                                                selectSignature(sig.id);
                                            }}
                                            aria-label={`Replace signature on page ${sig.pageIndex + 1}`}
                                            title="Edit signature"
                                        >
                                            <PenNib className="w-3.5 h-3.5" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7 text-gray-400 hover:text-red-500 hover:bg-red-50"
                                            onClick={() => removeSignature(sig.id)}
                                            aria-label={`Remove signature on page ${sig.pageIndex + 1}`}
                                            title="Remove"
                                        >
                                            <Trash className="w-3.5 h-3.5"  weight="duotone"/>
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="mt-auto pt-4 border-t space-y-3">
                    {error && (
                        <p role="alert" className="text-sm text-red-600">{error}</p>
                    )}
                    <Button
                        className="w-full h-12 text-base font-semibold bg-primary-600 hover:bg-primary-700 text-white shadow-lg shadow-primary-500/20 transition-all hover:-translate-y-0.5"
                        onClick={download}
                        disabled={signatures.length === 0 || isSaving}
                    >
                        {isSaving ? 'Processing...' : (
                            <>
                                <DownloadSimple className="w-5 h-5 mr-2"  weight="duotone"/>
                                Sign & Download PDF
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
