import { type Cue, wordGroups } from './cues';

/** How captions look: a subtitle on a dark box, outlined text, or big words a few at a time for short videos. */
export type Look = 'box' | 'outline' | 'words';
export type Placement = 'bottom' | 'middle' | 'top';

export interface CaptionStyle {
    look: Look;
    /** Text size as a share of the video height, in percent. */
    size: number;
    placement: Placement;
    /** Text colour as #rrggbb. */
    color: string;
}

export const LOOKS: { id: Look; label: string; hint: string }[] = [
    { id: 'box', label: 'Subtitle', hint: 'Full lines on a dark box' },
    { id: 'outline', label: 'Outline', hint: 'Full lines, black outline' },
    { id: 'words', label: 'Big words', hint: 'A few words at a time, for shorts' },
];

export const PLACEMENTS: { id: Placement; label: string }[] = [
    { id: 'bottom', label: 'Bottom' },
    { id: 'middle', label: 'Middle' },
    { id: 'top', label: 'Top' },
];

export const COLORS: { value: string; label: string }[] = [
    { value: '#ffffff', label: 'White' },
    { value: '#ffe14d', label: 'Yellow' },
    { value: '#5ce1ff', label: 'Cyan' },
];

export const SIZE_LIMITS = { min: 3, max: 10, step: 0.5 } as const;

/** Size that reads well for each look before the user changes it. */
export const DEFAULT_SIZE: Record<Look, number> = { box: 5, outline: 5.5, words: 7.5 };

export const DEFAULT_STYLE: CaptionStyle = {
    look: 'box',
    size: DEFAULT_SIZE.box,
    placement: 'bottom',
    color: '#ffffff',
};

/** Family name inside the caption font file served at /fonts/captions/captions.ttf. */
export const CAPTION_FONT = 'Xenkio Captions';
/**
 * libass sizes a font by its whole line (Windows ascent plus descent), not by its em, so the text it draws is
 * smaller than the size it is given. The preview multiplies by this to match: unitsPerEm / (ascent + descent).
 */
export const EM_PER_SIZE = 1000 / (998 + 295);

/** Gap from the top or bottom edge, and from the sides, as shares of the video. */
export const EDGE_MARGIN = 0.08;
export const SIDE_MARGIN = 0.06;

/** Captions to draw for this look: the cues themselves, or their word groups. */
export const shownCues = (cues: Cue[], look: Look): Cue[] => (look === 'words' ? wordGroups(cues) : cues);

/** The text as drawn: big words are upper case in the language of the video. */
export const shownText = (text: string, look: Look, language: string): string =>
    look === 'words' ? text.toLocaleUpperCase(language) : text;

function assTime(seconds: number): string {
    const cs = Math.max(0, Math.round(seconds * 100));
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${Math.floor(cs / 360000)}:${pad(Math.floor(cs / 6000) % 60)}:${pad(Math.floor(cs / 100) % 60)}.${pad(cs % 100)}`;
}

/** #rrggbb and an opacity from 0 to 1 as an ASS colour, &HAABBGGRR, where alpha 00 is opaque. */
function assColor(hex: string, opacity = 1): string {
    const [r, g, b] = [1, 3, 5].map((i) => hex.slice(i, i + 2).toUpperCase());
    const alpha = Math.round((1 - opacity) * 255)
        .toString(16)
        .padStart(2, '0')
        .toUpperCase();
    return `&H${alpha}${b}${g}${r}`;
}

/** Text the user typed, made safe for ASS: braces would start style overrides, a backslash an escape. */
const assText = (text: string) =>
    text.replace(/\\/g, '/').replace(/\{/g, '(').replace(/\}/g, ')').replace(/\n/g, '\\N');

const ALIGNMENT: Record<Placement, number> = { bottom: 2, middle: 5, top: 8 };

/** An Advanced SubStation script that draws `cues` in `style` on a video of this size, for libass to burn in. */
export function toAss(cues: Cue[], style: CaptionStyle, width: number, height: number, language: string): string {
    const fontSize = Math.round((height * style.size) / 100);
    const box = style.look === 'box';
    const outline = box
        ? Math.round(fontSize * 0.22)
        : Math.max(1, Math.round(fontSize * (style.look === 'words' ? 0.1 : 0.08)));
    const shadow = box ? 0 : Math.max(1, Math.round(fontSize * 0.04));
    const fields = [
        'Default',
        CAPTION_FONT,
        fontSize,
        assColor(style.color),
        assColor(style.color),
        // An opaque-box border (style 3) is drawn in the outline colour
        assColor('#000000', box ? 0.62 : 1),
        assColor('#000000', box ? 0 : 0.5),
        0,
        0,
        0,
        0,
        100,
        100,
        0,
        0,
        box ? 3 : 1,
        outline,
        shadow,
        ALIGNMENT[style.placement],
        Math.round(width * SIDE_MARGIN),
        Math.round(width * SIDE_MARGIN),
        Math.round(height * EDGE_MARGIN),
        1,
    ];
    const events = shownCues(cues, style.look).map(
        (cue) =>
            `Dialogue: 0,${assTime(cue.start)},${assTime(cue.end)},Default,,0,0,0,,${assText(shownText(cue.text, style.look, language))}`,
    );
    return [
        '[Script Info]',
        'ScriptType: v4.00+',
        `PlayResX: ${width}`,
        `PlayResY: ${height}`,
        'WrapStyle: 0',
        'ScaledBorderAndShadow: yes',
        '',
        '[V4+ Styles]',
        'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
        `Style: ${fields.join(',')}`,
        '',
        '[Events]',
        'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
        ...events,
        '',
    ].join('\n');
}
