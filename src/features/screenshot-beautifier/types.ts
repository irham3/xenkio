export interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export type FrameId = 'none' | 'macos' | 'windows' | 'browser' | 'phone' | 'laptop';
export type FrameTheme = 'light' | 'dark';
export type SizeId = 'auto' | 'square' | 'portrait' | 'wide' | 'x' | 'linkedin' | 'og';
export type RedactStyle = 'blur' | 'solid';
export type OutputFormat = 'image/png' | 'image/webp' | 'image/jpeg';

export type Background =
    { kind: 'solid'; color: string } | { kind: 'preset'; id: string } | { kind: 'image' } | { kind: 'transparent' };

export interface Settings {
    background: Background;
    size: SizeId;
    frame: FrameId;
    frameTheme: FrameTheme;
    url: string;
    /** Percent of the shorter side. */
    padding: number;
    /** In thousandths of the screenshot's longer side. */
    radius: number;
    /** 0 to 100. */
    shadow: number;
    format: OutputFormat;
    quality: number;
    double: boolean;
}

export type SecretKind = 'email' | 'phone' | 'ip' | 'secret' | 'card' | 'iban' | 'id';

/** A box over the screenshot, in screenshot pixels. */
export interface Box {
    id: string;
    rect: Rect;
    /** What was found, or `null` for a box the person drew. */
    found: { kind: SecretKind; text: string } | null;
    on: boolean;
}
