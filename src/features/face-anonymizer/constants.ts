export const DEFAULT_BLUR_INTENSITY = 12;
export const DEFAULT_PIXELATE_INTENSITY = 10;
export const MIN_INTENSITY = 1;
export const MAX_BLUR_INTENSITY = 30;
export const MAX_PIXELATE_INTENSITY = 20;
// Detail kept across the longer side of a face, from the lightest setting to the strongest.
// Few enough samples that a face cannot be recognised, whatever its size in the photo.
export const BLUR_SAMPLES = { lightest: 10, strongest: 3 };
export const PIXEL_BLOCKS = { lightest: 14, strongest: 4 };
export const FACE_PADDING_RATIO = 0.15;
export const MAX_DISPLAY_WIDTH = 900;
export const MAX_DISPLAY_HEIGHT = 600;

export const MAX_PADDING_PERCENT = 60;

export const SUPPORTED_VIDEO_TYPES = {
    'video/mp4': ['.mp4', '.m4v'],
    'video/quicktime': ['.mov'],
    'video/webm': ['.webm'],
    'video/x-matroska': ['.mkv'],
};

export const SUPPORTED_IMAGE_TYPES = {
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'image/webp': ['.webp'],
};
