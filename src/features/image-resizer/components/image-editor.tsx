import Image from 'next/image';
import ReactCrop, { type Crop, type PixelCrop } from 'react-image-crop';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';
import 'react-image-crop/dist/ReactCrop.css';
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
    previewUrl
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
            <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-xl p-12 flex flex-col items-center justify-center cursor-pointer hover:border-primary-500 hover:bg-primary-50 transition-all duration-200 group h-[400px] ${isDragActive ? 'border-primary-500 bg-primary-50' : 'border-gray-200'}`}
            >
                <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center mb-4 group-hover:bg-primary-100 transition-colors">
                    <UploadSimple className="w-8 h-8 text-gray-400 group-hover:text-primary-600"  weight="duotone"/>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">{isDragActive ? 'Drop the image here' : 'Upload or drop an image'}</h3>
                <p className="text-sm text-gray-500 mb-4">JPG, PNG or WEBP</p>
                <Button variant="outline" className="pointer-events-none">
                    Select File
                </Button>
                <input {...getInputProps()} aria-label="Upload image" />
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex items-center justify-between bg-white p-2 rounded-xl border border-gray-100 shadow-sm">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onClear}
                    className="h-9 text-error-500 hover:text-error-600 hover:bg-error-50 px-3 rounded-lg transition-colors"
                >
                    <X className="w-4 h-4 mr-2"  weight="duotone"/>
                    Clear
                </Button>

                <Button
                    variant={isCropping ? "default" : "secondary"}
                    size="sm"
                    onClick={() => {
                        if (!isCropping && !crop) {
                            setCrop({ unit: '%', x: 0, y: 0, width: 100, height: 100 });
                        }
                        setIsCropping(!isCropping);
                    }}
                    className={`h-9 gap-2 px-4 rounded-lg shadow-sm transition-all ${isCropping ? 'bg-primary-600 hover:bg-primary-700' : ''}`}
                >
                    <CropIcon className="w-4 h-4" />
                    {isCropping ? 'Done' : 'Crop Image'}
                </Button>
            </div>

            {/* Editor Area */}
            <div className="relative bg-gray-900/5 rounded-xl border border-gray-200 overflow-hidden min-h-[400px] flex items-center justify-center p-4">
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
                            style={{ width: 'auto', height: 'auto', maxHeight: '600px', maxWidth: '100%', objectFit: 'contain' }}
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
                            className="max-h-[600px] max-w-full w-auto h-auto object-contain rounded-md shadow-sm"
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

            <p className="text-center text-xs text-gray-500">
                Original: {imageState.originalWidth} x {imageState.originalHeight}px
            </p>
        </div>
    );
}
