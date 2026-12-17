// Post-processing for OpenCV YuNet (face_detection_yunet_2023mar.onnx), ported from
// OpenCV's FaceDetectorYN (Apache-2.0, Copyright OpenCV authors); modified. Pure functions so they run in a browser or in Node.

export const YUNET_INPUT_SIZE = 640;
const STRIDES = [8, 16, 32] as const;

export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
    score: number;
}

export type YunetOutputs = Record<string, { data: ArrayLike<number> }>;

function output(outputs: YunetOutputs, name: string): ArrayLike<number> {
    const tensor = outputs[name];
    if (!tensor) throw new Error(`YuNet output "${name}" is missing`);
    return tensor.data;
}

/** Decodes raw YuNet outputs into boxes in input-tensor pixels (0..640). */
export function decodeYunet(outputs: YunetOutputs, scoreThreshold: number): Box[] {
    const boxes: Box[] = [];
    for (const stride of STRIDES) {
        const cols = YUNET_INPUT_SIZE / stride;
        const cls = output(outputs, `cls_${stride}`);
        const obj = output(outputs, `obj_${stride}`);
        const bbox = output(outputs, `bbox_${stride}`);

        for (let idx = 0; idx < cls.length; idx++) {
            const clsScore = Math.min(1, Math.max(0, cls[idx]));
            const objScore = Math.min(1, Math.max(0, obj[idx]));
            const score = Math.sqrt(clsScore * objScore);
            if (score < scoreThreshold) continue;

            const row = Math.floor(idx / cols);
            const col = idx % cols;
            const cx = (col + bbox[idx * 4]) * stride;
            const cy = (row + bbox[idx * 4 + 1]) * stride;
            const width = Math.exp(bbox[idx * 4 + 2]) * stride;
            const height = Math.exp(bbox[idx * 4 + 3]) * stride;
            boxes.push({ x: cx - width / 2, y: cy - height / 2, width, height, score });
        }
    }
    return boxes;
}

function overlaps(a: Box, b: Box, iouThreshold: number): boolean {
    const x1 = Math.max(a.x, b.x);
    const y1 = Math.max(a.y, b.y);
    const x2 = Math.min(a.x + a.width, b.x + b.width);
    const y2 = Math.min(a.y + a.height, b.y + b.height);
    const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
    if (inter === 0) return false;
    const areaA = a.width * a.height;
    const areaB = b.width * b.height;
    // Containment also counts: a zoomed-in tile can mistake part of a big face for a face.
    return inter / (areaA + areaB - inter) >= iouThreshold || inter / Math.min(areaA, areaB) >= 0.7;
}

/** Greedy non-maximum suppression, highest score first. */
export function nms(boxes: Box[], iouThreshold: number): Box[] {
    const kept: Box[] = [];
    for (const box of [...boxes].sort((a, b) => b.score - a.score)) {
        if (!kept.some((k) => overlaps(k, box, iouThreshold))) kept.push(box);
    }
    return kept;
}

/**
 * Converts RGBA pixels of a 640x640 canvas to the NCHW BGR float tensor YuNet expects
 * (raw 0..255 values, no normalisation).
 */
export function rgbaToYunetTensor(rgba: ArrayLike<number>): Float32Array {
    const plane = YUNET_INPUT_SIZE * YUNET_INPUT_SIZE;
    const tensor = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) {
        tensor[i] = rgba[i * 4 + 2];
        tensor[plane + i] = rgba[i * 4 + 1];
        tensor[2 * plane + i] = rgba[i * 4];
    }
    return tensor;
}

/** Tiles for one photo: one YuNet run each, about 8 ms on a laptop processor plus drawing the tile. */
const PHOTO_MAX_TILES = 64;

/** Tiles along one side, stepping by three quarters of a tile. */
function axisTiles(length: number, tileSize: number): number {
    return length <= tileSize ? 1 : Math.ceil((length - tileSize) / (tileSize * 0.75)) + 1;
}

export interface Tile {
    x: number;
    y: number;
    size: number;
}

/**
 * Square regions to scan: the whole image, plus overlapping tiles on large images so
 * faces only a few dozen pixels wide still reach the detector at a usable size.
 */
export function planTiles(width: number, height: number, maxTiles = PHOTO_MAX_TILES): Tile[] {
    const tiles: Tile[] = [{ x: 0, y: 0, size: Math.max(width, height) }];
    if (Math.max(width, height) <= YUNET_INPUT_SIZE * 1.25) return tiles;

    // Native-size tiles: shrinking a 1000 px group photo to 640 dropped a 28 px face to a 0.50 score, under the
    // threshold, while at native size every face scored 0.85 or more. Huge pictures get larger tiles, so a photo
    // scan stays under a second.
    let tileSize = YUNET_INPUT_SIZE;
    while (axisTiles(width, tileSize) * axisTiles(height, tileSize) > maxTiles) tileSize *= 1.25;

    const step = tileSize * 0.75;
    for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
            tiles.push({
                x: Math.min(x, Math.max(0, width - tileSize)),
                y: Math.min(y, Math.max(0, height - tileSize)),
                size: tileSize,
            });
            if (x + tileSize >= width) break;
        }
        if (y + tileSize >= height) break;
    }
    return tiles;
}
