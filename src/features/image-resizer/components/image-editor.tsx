import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { ImageResizerScene } from './image-resizer-scene';
import Image from 'next/image';
import ReactCrop, { type Crop, type PixelCrop } from 'react-image-crop';
import { useDropzone } from '@/lib/file-drop';
import { toast } from 'sonner';
import 'react-image-crop/dist/ReactCrop.css';
import { Crop as CropIcon } from '@phosphor-icons/react/dist/ssr';
import { ImageState } from '../types';

interface ImageEditorProps {
    imageState: ImageState;
    crop?: Crop;
    setCrop: (crop: Crop) => void;
    setCompletedCrop: (crop: PixelCrop) => void;
    onFileSelect: (file: File) => void;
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
    imgRef,
    isCropping,
    setIsCropping,
    previewUrl,
}: ImageEditorProps) {
    const dropzone = useDropzone({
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
    const replace = useDropzone({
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
            <StartSheet
                dropzone={dropzone}
                title="Drop an image to resize"
                hint="JPG, PNG or WebP. Set the size in pixels, crop first if you like"
                action="Choose an image"
                inputLabel="Upload image"
                scene={<ImageResizerScene />}
                onFiles={([file]) => onFileSelect(file)}
                sample={{ label: 'Try a NASA photo', files: ['photo'] }}
            />
        );
    }

    return (
        <div className="space-y-4">
            {/* Editor Area */}
            <div className="relative flex min-h-80 items-center justify-center overflow-hidden">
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

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <button
                    type="button"
                    onClick={() => {
                        if (!isCropping && !crop) {
                            setCrop({ unit: '%', x: 0, y: 0, width: 100, height: 100 });
                        }
                        setIsCropping(!isCropping);
                    }}
                    className="btn-secondary"
                >
                    <CropIcon weight="bold" className="size-4" aria-hidden="true" />
                    {isCropping ? 'Done' : 'Crop image'}
                </button>
                <AddFiles dropzone={replace} label="Choose another image" />
                <p className="text-gray-600 tabular-nums">
                    Original: {imageState.originalWidth} × {imageState.originalHeight} px
                </p>
            </div>
        </div>
    );
}
