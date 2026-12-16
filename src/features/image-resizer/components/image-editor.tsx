import Image from 'next/image';
import ReactCrop, { type Crop, type PixelCrop } from 'react-image-crop';
import { useDropzone } from '@/lib/file-drop';
import { toast } from 'sonner';
import 'react-image-crop/dist/ReactCrop.css';
import { DriveLinkImport } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { UploadSimple, X, Crop as CropIcon } from '@phosphor-icons/react/dist/ssr';
import { ImageState } from '../types';

interface ImageEditorProps {
    imageState: ImageState;
    crop?: Crop;
    setCrop: (crop: Crop) => void;
    setCompletedCrop: (crop: PixelCrop) => void;
    onFileSelect: (file: File) => void;
    onClear: () => void;
    imgRef: React.RefObject<HTMLImageElement | null>;
    isCropping: boolean;
    setIsCropping: (v: boolean) => void;
    previewUrl?: string | null;
}

export function ImageEditor({
    imageState,
    crop,
    setCrop,
    setCompletedCrop,
    onFileSelect,
    onClear,
    imgRef,
    isCropping,
    setIsCropping,
    previewUrl,
}: ImageEditorProps) {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (accepted) => {
            if (accepted[0]) onFileSelect(accepted[0]);
            else toast.error('Please choose a JPG, PNG or WebP image');
        },
        accept: {
            'image/jpeg': ['.jpg', '.jpeg'],
            'image/png': ['.png'],
            'image/webp': ['.webp'],
        },
        multiple: false,
        disabled: !!imageState.src,
    });

    // ReactCrop reports display pixels; store the crop in the image's natural pixels
    const handleCropComplete = (c: PixelCrop) => {
        const img = imgRef.current;
        if (!img || !img.width || !img.height) return;
        const sx = img.naturalWidth / img.width;
        const sy = img.naturalHeight / img.height;
        setCompletedCrop({ unit: 'px', x: c.x * sx, y: c.y * sy, width: c.width * sx, height: c.height * sy });
    };

    if (!imageState.src) {
        return (
            <div className="space-y-4">
                <div
                    {...getRootProps()}
                    className={`dropzone flex min-h-80 cursor-pointer flex-col items-center justify-center p-8 text-center ${isDragActive ? 'border-primary bg-primary-50' : ''}`}
                >
                    <UploadSimple className="mb-4 h-8 w-8 text-brand" weight="bold" />
                    <p className="text-lg font-semibold text-ink mb-1">
                        {isDragActive ? 'Drop the image here' : 'Upload or drop an image'}
                    </p>
                    <p className="text-sm text-gray-600 mb-4">JPG, PNG or WebP</p>
                    <Button variant="outline" className="pointer-events-none">
                        Select file
                    </Button>
                    <input {...getInputProps()} aria-label="Upload image" />
                </div>
                <DriveLinkImport onFile={onFileSelect} />
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex items-center justify-between gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onClear}
                    className="h-11 text-error-600 hover:text-error-600 hover:bg-error-50"
                >
                    <X className="w-4 h-4 mr-2" weight="bold" />
                    Clear
                </Button>

                <Button
                    variant={isCropping ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => {
                        if (!isCropping && !crop) {
                            setCrop({ unit: '%', x: 0, y: 0, width: 100, height: 100 });
                        }
                        setIsCropping(!isCropping);
                    }}
                    className="h-11 gap-2"
                >
                    <CropIcon weight="bold" className="w-4 h-4" />
                    {isCropping ? 'Done' : 'Crop image'}
                </Button>
            </div>

            {/* Editor Area */}
            <div className="relative bg-washi-deep rounded-xl overflow-hidden min-h-80 lg:min-h-100 flex items-center justify-center p-4">
                {isCropping ? (
                    <ReactCrop
                        crop={crop}
                        onChange={(_, percentCrop) => setCrop(percentCrop)}
                        onComplete={handleCropComplete}
                        aspect={undefined} // Free crop by default
                        className="max-h-[600px]"
                    >
                        <Image
                            ref={imgRef}
                            alt="Image being cropped"
                            src={imageState.src}
                            width={imageState.originalWidth}
                            height={imageState.originalHeight}
                            unoptimized
                            loading="eager"
                            style={{
                                width: 'auto',
                                height: 'auto',
                                maxHeight: '600px',
                                maxWidth: '100%',
                                objectFit: 'contain',
                            }}
                        />
                    </ReactCrop>
                ) : (
                    <div className="relative max-h-[600px] w-full flex items-center justify-center">
                        <Image
                            src={previewUrl || imageState.src}
                            alt="Resized preview"
                            width={imageState.originalWidth}
                            height={imageState.originalHeight}
                            unoptimized
                            className="max-h-[600px] max-w-full w-auto h-auto object-contain rounded-md shadow-soft"
                        />
                        {/* Hidden img ref for resizing operations even when not cropping */}
                        <Image
                            ref={imgRef}
                            src={imageState.src}
                            width={imageState.originalWidth}
                            height={imageState.originalHeight}
                            unoptimized
                            className="hidden"
                            alt=""
                            aria-hidden="true"
                        />
                    </div>
                )}
            </div>

            <p className="text-center text-xs text-gray-600">
                Original: {imageState.originalWidth} x {imageState.originalHeight}px
            </p>
        </div>
    );
}
