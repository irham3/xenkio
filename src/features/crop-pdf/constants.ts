// ============================================================================
// Paper size presets (dimensions in PDF points: 1 inch = 72 points)
// ============================================================================
interface CropPreset {
    id: string;
    label: string;
    /** Width in points (portrait). null = free crop */
    width: number | null;
    /** Height in points (portrait). null = free crop */
    height: number | null;
    group: 'paper' | 'ratio' | 'special';
}

export const CROP_PRESETS: CropPreset[] = [
    { id: 'free', label: 'Free crop', width: null, height: null, group: 'special' },
    // ISO Paper sizes
    { id: 'a3', label: 'A3 (297×420 mm)', width: 841.89, height: 1190.55, group: 'paper' },
    { id: 'a4', label: 'A4 (210×297 mm)', width: 595.28, height: 841.89, group: 'paper' },
    { id: 'a5', label: 'A5 (148×210 mm)', width: 419.53, height: 595.28, group: 'paper' },
    { id: 'a6', label: 'A6 (105×148 mm)', width: 297.64, height: 419.53, group: 'paper' },
    // US Paper Sizes
    { id: 'letter', label: 'US Letter (8.5×11")', width: 612, height: 792, group: 'paper' },
    { id: 'legal', label: 'US Legal (8.5×14")', width: 612, height: 1008, group: 'paper' },
    // JIS
    { id: 'b5', label: 'B5 (176×250 mm)', width: 498.90, height: 708.66, group: 'paper' },
    // Common Ratios
    { id: 'square', label: 'Square (1:1)', width: 1, height: 1, group: 'ratio' },
    { id: '16-9', label: 'Widescreen (16:9)', width: 16, height: 9, group: 'ratio' },
    { id: '4-3', label: 'Standard (4:3)', width: 4, height: 3, group: 'ratio' },
    { id: '3-2', label: 'Photo (3:2)', width: 3, height: 2, group: 'ratio' },
];
