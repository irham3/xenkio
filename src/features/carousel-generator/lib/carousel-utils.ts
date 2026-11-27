import { CarouselConfig, CarouselImage, INSTAGRAM_SIZES } from '../types';

export const MAX_SLIDES = 20;

const loadImage = (url: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Could not load image'));
        img.src = url;
    });
};

const canvasToJpeg = (canvas: HTMLCanvasElement): Promise<Blob> =>
    new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error('Could not encode slide'))),
            'image/jpeg',
            0.95,
        );
    });

/** Renders every slide at full Instagram resolution and downloads them as a ZIP. */
export async function generateCarouselDownloads(config: CarouselConfig): Promise<void> {
    const { width, height } = INSTAGRAM_SIZES[config.size];
    const sortedImages = [...config.images].sort((a, b) => a.order - b.order);
    const loaded = await Promise.all(
        sortedImages.map(async (data) => ({ data, img: await loadImage(data.url) })),
    );

    const JSZip = (await import('jszip')).default;
    const zip = new JSZip();
    const folder = zip.folder('instagram-carousel') ?? zip;

    // One slide-sized canvas, reused: a full-width canvas can exceed browser size limits
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');
    ctx.imageSmoothingQuality = 'high';

    for (let i = 0; i < config.slideCount; i++) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = config.backgroundColor;
        ctx.fillRect(0, 0, width, height);

        for (const { data, img } of loaded) {
            const finalScale = (data.baseScale || 1) * data.scale;
            // Same transform as the preview: translate to top-left, rotate around it, draw
            ctx.setTransform(1, 0, 0, 1, data.x - i * width, data.y);
            ctx.rotate((data.rotation * Math.PI) / 180);
            ctx.drawImage(img, 0, 0, img.naturalWidth * finalScale, img.naturalHeight * finalScale);
        }

        folder.file(`slide-${String(i + 1).padStart(2, '0')}.jpg`, await canvasToJpeg(canvas));
    }

    const content = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(content);
    const link = document.createElement('a');
    link.href = url;
    link.download = `carousel-${Date.now()}.zip`;
    link.click();
    // Give the browser time to start the download before releasing the blob
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Grid: one image per slide, fitted inside the slide with `gap` padding and centered. */
function placeInGrid(images: CarouselImage[], config: CarouselConfig): CarouselImage[] {
    const { width, height } = INSTAGRAM_SIZES[config.size];
    const availW = Math.max(1, width - config.gap * 2);
    const availH = Math.max(1, height - config.gap * 2);

    return [...images]
        .sort((a, b) => a.order - b.order)
        .map((img, i) => {
            const baseScale = Math.min(availW / img.width, availH / img.height);
            return {
                ...img,
                order: i,
                baseScale,
                scale: 1,
                rotation: 0,
                x: i * width + (width - img.width * baseScale) / 2,
                y: (height - img.height * baseScale) / 2,
            };
        });
}

/** Panorama: the bottom image fills the height and spans as many slides as its aspect ratio needs. */
function placePanorama(images: CarouselImage[], config: CarouselConfig): { images: CarouselImage[]; slideCount: number } {
    const base = [...images].sort((a, b) => a.order - b.order)[0];
    if (!base) return { images, slideCount: Math.max(2, config.slideCount) };

    const { width, height } = INSTAGRAM_SIZES[config.size];
    const slideCount = Math.min(MAX_SLIDES, Math.max(2, Math.round((base.width * height) / base.height / width)));
    const baseScale = Math.max(height / base.height, (slideCount * width) / base.width);
    const placed: CarouselImage = {
        ...base,
        baseScale,
        scale: 1,
        rotation: 0,
        x: (slideCount * width - base.width * baseScale) / 2,
        y: (height - base.height * baseScale) / 2,
    };

    return { images: images.map((img) => (img.id === base.id ? placed : img)), slideCount };
}

export function recalculateLayout(config: CarouselConfig): CarouselConfig {
    if (config.layout === 'grid') {
        return {
            ...config,
            images: placeInGrid(config.images, config),
            slideCount: Math.min(MAX_SLIDES, Math.max(1, config.images.length)),
        };
    }
    if (config.layout === 'split') {
        return { ...config, ...placePanorama(config.images, config) };
    }
    return config;
}
