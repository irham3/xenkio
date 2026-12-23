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
import { DownloadSimple, PenNib, Trash } from '@phosphor-icons/react/dist/ssr';
import { useDropzone } from '@/lib/file-drop';
import { cn } from '@/lib/utils';
import { ErrorSlip } from '@/components/tools/spread';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { SignScene } from './sign-scene';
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

    const dropzone = useDropzone({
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
            <div className="space-y-3">
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a PDF here"
                    hint="Draw, type or upload your signature and place it on any page"
                    action={isLoading ? 'Opening the PDF' : 'Choose a PDF'}
                    disabled={isLoading}
                    onFiles={([file]) => file && openFile(file)}
                    sample={{ label: 'Try a sample contract', files: ['contract'] }}
                    scene={<SignScene />}
                />
                {error && <ErrorSlip>{error}</ErrorSlip>}
            </div>
        );
    }

    return (
        <div className="grid items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="tool-stage min-w-0 space-y-3">
                <p className="break-words text-ink">
                    <span className="text-xl font-semibold">{pdf.file.name}</span>
                </p>
                <div className="h-[600px] min-[54rem]:h-[min(70vh,48rem)] min-[54rem]:min-h-[36rem]">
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
                <AddFiles dropzone={dropzone} label="Choose another PDF" disabled={isLoading || isSaving} />
            </div>

            <div className="tool-side space-y-5">
                <h2 className="text-xl font-semibold text-ink">
                    {editingSignature ? 'Edit signature' : 'Add signature'}
                </h2>

                <div className="space-y-3">
                    <p className="text-ink">
                        <span className="font-medium">Ink colour</span>{' '}
                        <span className="text-[0.9375rem] text-gray-600">for new and edited signatures</span>
                    </p>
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
                            <TabsTrigger value="draw">Draw</TabsTrigger>
                            <TabsTrigger value="type">Type</TabsTrigger>
                            <TabsTrigger value="upload">Upload</TabsTrigger>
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
                    <div className="border-t border-dashed border-gray-300 pt-4">
                        <h2 className="text-xl font-semibold text-ink">Signatures placed ({signatures.length})</h2>
                        <div className="max-h-56 divide-y divide-dashed divide-gray-300 overflow-y-auto">
                            {signatures.map((sig) => (
                                <div
                                    key={sig.id}
                                    className={cn(
                                        'flex items-center justify-between py-2',
                                        selectedId === sig.id && 'font-semibold',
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
                                        <span className="theme-fixed flex h-9 w-14 shrink-0 items-center justify-center bg-white p-1 shadow-soft">
                                            <Image
                                                src={sig.dataUrl}
                                                alt=""
                                                width={sig.imageWidth}
                                                height={sig.imageHeight}
                                                unoptimized
                                                className="max-w-full max-h-full w-auto h-auto object-contain"
                                            />
                                        </span>
                                        <span className="truncate">
                                            <span className="block text-ink capitalize">{sig.type}</span>
                                            <span className="block text-[0.9375rem] font-normal text-gray-600">
                                                Page {sig.pageIndex + 1}
                                            </span>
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

                <div className="tool-action space-y-3 border-t border-dashed border-gray-300 pt-5">
                    {error && <ErrorSlip>{error}</ErrorSlip>}
                    <button
                        type="button"
                        className="btn-primary min-h-12 w-full"
                        onClick={download}
                        disabled={signatures.length === 0 || isSaving}
                    >
                        <DownloadSimple className="size-5" weight="bold" aria-hidden="true" />
                        {isSaving ? 'Processing' : 'Sign and download PDF'}
                    </button>
                </div>
            </div>
        </div>
    );
}
