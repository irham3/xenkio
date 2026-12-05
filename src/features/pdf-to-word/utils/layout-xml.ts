/** WordprocessingML builders and pixel maths for the exact-layout converter. Pure: no pdf.js, no DOM. */

export interface TextItem {
    text: string;
    /** Left edge and baseline, in points from the page's top-left corner. */
    x: number;
    base: number;
    size: number;
    /** Width in the PDF. */
    w: number;
    color: string;
    family: string;
    bold: boolean;
    italic: boolean;
    /** Form fields only: 0 left, 1 centre, 2 right inside a box of this width. */
    align?: number;
    boxW?: number;
}

export type Measure = (item: Pick<TextItem, 'text' | 'size' | 'family' | 'bold' | 'italic'>) => number;

export interface Box {
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface Shape {
    /** Path commands in page points; ops follow pdf.js DrawOPS (0 move, 1 line, 2 cubic, 3 quad, 4 close). */
    cmds: { op: number; pts: number[][] }[];
    doFill: boolean;
    doStroke: boolean;
    fill: string;
    stroke: string;
    fa: number;
    sa: number;
    lw: number;
    dash: number[] | null;
    cap: number;
    join: number;
}

export const DRAW = { moveTo: 0, lineTo: 1, curveTo: 2, quadraticCurveTo: 3, closePath: 4 } as const;

// Word writes z-order values in this range; small ones can be ignored when pictures and shapes mix.
export const Z_BASE = 251658240;
export const Z_SHAPE = Z_BASE + 100;
const Z_IMAGE = Z_BASE + 10000;
const Z_TEXT = Z_BASE + 100000;

const ASCENT: Record<string, number> = {
    'Arial Narrow': 0.905,
    Arial: 0.905,
    'Times New Roman': 0.891,
    'Courier New': 0.833,
};
const LINE_H = 1.25;
const MERGE_GAP = 0.35;

export const NS =
    'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const tw = (pt: number) => Math.round(pt * 20);
export const emu = (pt: number) => Math.round(pt * 12700);
export const hex2 = (v: number) => Math.round(v).toString(16).padStart(2, '0');

/** Fills the fixed head of every floating object: position, size and the page-relative anchor. */
function anchor(id: number, name: string, z: number, behind: boolean, box: Box, uri: string, content: string): string {
    return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${z}" behindDoc="${behind ? 1 : 0}" locked="${behind ? 1 : 0}" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${emu(box.x)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${emu(box.y)}</wp:posOffset></wp:positionV><wp:extent cx="${emu(box.w)}" cy="${emu(box.h)}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${id}" name="${name}"/><wp:cNvGraphicFramePr/><a:graphic><a:graphicData uri="${uri}">${content}</a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>`;
}

const PIC_URI = 'http://schemas.openxmlformats.org/drawingml/2006/picture';
const WPS_URI = 'http://schemas.microsoft.com/office/word/2010/wordprocessingShape';

function pictureXml(id: number, name: string, rid: string, z: number, behind: boolean, box: Box): string {
    const size = `<a:ext cx="${emu(box.w)}" cy="${emu(box.h)}"/>`;
    return anchor(
        id,
        name,
        z,
        behind,
        box,
        PIC_URI,
        `<pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/>${size}</a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>`,
    );
}

/** The page raster of whatever is not a shape, picture or text; transparent, so it sits right on the page. */
export const lineArtXml = (id: number, rid: string, w: number, h: number) =>
    pictureXml(id, `Page ${id} line art`, rid, Z_BASE + id, false, { x: 0, y: 0, w, h });

/** A white rectangle in the page header: keeps the page white when Word is in dark mode. */
export const whitePageXml = (id: number, rid: string, w: number, h: number) =>
    pictureXml(id, `Page ${id} background`, rid, Z_BASE + id, true, { x: 0, y: 0, w, h });

export const imageXml = (id: number, rid: string, box: Box) =>
    pictureXml(id, `Image ${id}`, rid, Z_IMAGE + id, false, box);

function runXml(
    r: TextItem | (Pick<TextItem, 'text' | 'size' | 'family' | 'bold' | 'italic'> & { color: string }),
    spacingPt: number,
): string {
    const half = Math.round(r.size * 2);
    return `<w:r><w:rPr><w:rFonts w:ascii="${r.family}" w:hAnsi="${r.family}" w:cs="${r.family}"/>${r.bold ? '<w:b/>' : ''}${r.italic ? '<w:i/>' : ''}<w:color w:val="${r.color}"/><w:spacing w:val="${tw(spacingPt)}"/><w:sz w:val="${half}"/><w:szCs w:val="${half}"/></w:rPr><w:t xml:space="preserve">${esc(r.text)}</w:t></w:r>`;
}

/** One text line becomes one borderless, transparent text box anchored to the page. */
export function textBoxXml(rawLine: TextItem[], measure: Measure, id: number): string {
    // A wider fallback font would run into rules and neighbours, and some viewers ignore character spacing:
    // shrink the size (never grow it) until the run fits the PDF width, then let spacing fix the remainder.
    const line = rawLine.map((r) => {
        const m = measure(r);
        return m > r.w * 1.02 ? { ...r, size: Math.max(r.size * 0.8, Math.floor((r.size * r.w * 2) / m) / 2) } : r;
    });
    const first = line[0];
    const last = line[line.length - 1];
    const size = Math.max(...line.map((r) => r.size));
    const left = first.x;
    const width = (last.x + last.w - left) * 1.05 + 8;
    const top = Math.max(0, first.base - (ASCENT[first.family] ?? 0.905) * size);
    const shift = first.align ? ((first.boxW ?? first.w) - first.w) * (first.align === 1 ? 0.5 : 1) : 0;
    const runs: string[] = [];
    line.forEach((r, i) => {
        if (i > 0) {
            const prev = line[i - 1];
            const gap = r.x - (prev.x + prev.w);
            if (gap > 0.05 * size)
                runs.push(runXml({ ...r, text: ' ', color: '000000' }, gap - measure({ ...r, text: ' ' })));
        }
        const sp = (r.w - measure(r)) / [...r.text].length;
        runs.push(runXml(r, Math.max(-0.3 * r.size, Math.min(0.6 * r.size, sp))));
    });
    const box = { x: left + shift, y: top, w: width, h: size * LINE_H };
    return anchor(
        id,
        `Text ${id}`,
        Z_TEXT + id,
        false,
        box,
        WPS_URI,
        `<wps:wsp><wps:cNvSpPr txBox="1"/><wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu(box.w)}" cy="${emu(box.h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></wps:spPr><wps:txbx><w:txbxContent><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr>${runs.join('')}</w:p></w:txbxContent></wps:txbx><wps:bodyPr wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t"><a:noAutofit/></wps:bodyPr></wps:wsp>`,
    );
}

const alpha = (v: number) => (v < 1 ? `<a:alpha val="${Math.round(v * 100000)}"/>` : '');

function dashXml(dash: number[] | null, lw: number): string {
    if (!dash || lw <= 0) return '';
    const pct = (v: number) => Math.round((v / lw) * 100000);
    const pairs: string[] = [];
    for (let k = 0; k < Math.ceil(dash.length / 2); k++) {
        const on = dash[k * 2];
        pairs.push(`<a:ds d="${pct(on)}" sp="${pct(dash[k * 2 + 1] ?? on)}"/>`);
    }
    return `<a:custDash>${pairs.join('')}</a:custDash>`;
}

/** One path as a native Word shape (custom geometry): it can be selected, recoloured and moved on its own. */
export function shapeXml(sh: Shape, id: number, z: number): string {
    const flat = sh.cmds.flatMap((c) => c.pts);
    if (!flat.length) return '';
    const x0 = Math.min(...flat.map((p) => p[0]));
    const y0 = Math.min(...flat.map((p) => p[1]));
    const w = Math.max(...flat.map((p) => p[0])) - x0;
    const h = Math.max(...flat.map((p) => p[1])) - y0;
    const pt = (p: number[]) => `<a:pt x="${emu(p[0] - x0)}" y="${emu(p[1] - y0)}"/>`;
    const path = sh.cmds
        .map((c) => {
            if (c.op === DRAW.moveTo) return `<a:moveTo>${pt(c.pts[0])}</a:moveTo>`;
            if (c.op === DRAW.lineTo) return `<a:lnTo>${pt(c.pts[0])}</a:lnTo>`;
            if (c.op === DRAW.curveTo) return `<a:cubicBezTo>${c.pts.map(pt).join('')}</a:cubicBezTo>`;
            if (c.op === DRAW.quadraticCurveTo) return `<a:quadBezTo>${c.pts.map(pt).join('')}</a:quadBezTo>`;
            return '<a:close/>';
        })
        .join('');
    const fill = sh.doFill
        ? `<a:solidFill><a:srgbClr val="${sh.fill}">${alpha(sh.fa)}</a:srgbClr></a:solidFill>`
        : '<a:noFill/>';
    const join = sh.join === 1 ? '<a:round/>' : sh.join === 2 ? '<a:bevel/>' : '<a:miter lim="800000"/>';
    const cap = ['flat', 'rnd', 'sq'][sh.cap] ?? 'flat';
    const line = sh.doStroke
        ? `<a:ln w="${emu(Math.max(sh.lw, 0.1))}" cap="${cap}"><a:solidFill><a:srgbClr val="${sh.stroke}">${alpha(sh.sa)}</a:srgbClr></a:solidFill>${dashXml(sh.dash, sh.lw)}${join}</a:ln>`
        : '<a:ln><a:noFill/></a:ln>';
    const size = `<a:ext cx="${emu(w)}" cy="${emu(h)}"/>`;
    return anchor(
        id,
        `Shape ${id}`,
        z,
        false,
        { x: x0, y: y0, w, h },
        WPS_URI,
        `<wps:wsp><wps:cNvSpPr/><wps:spPr><a:xfrm><a:off x="0" y="0"/>${size}</a:xfrm><a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/><a:pathLst><a:path w="${Math.max(1, emu(w))}" h="${Math.max(1, emu(h))}"${sh.doFill ? '' : ' fill="none"'}>${path}</a:path></a:pathLst></a:custGeom>${fill}${line}</wps:spPr><wps:bodyPr/></wps:wsp>`,
    );
}

/** Reading order: top to bottom, then left to right; neighbours on one baseline share a line. */
export function groupLines(items: TextItem[]): TextItem[][] {
    const sorted = [...items].sort((a, b) => a.base - b.base || a.x - b.x);
    const lines: TextItem[][] = [];
    for (const it of sorted) {
        const row = lines[lines.length - 1];
        const prev = row?.[row.length - 1];
        if (
            prev &&
            Math.abs(prev.base - it.base) < 0.3 * it.size &&
            it.x - (prev.x + prev.w) < MERGE_GAP * it.size &&
            it.x >= prev.x
        )
            row.push(it);
        else lines.push([it]);
    }
    return lines;
}

/** White-backed pixels -> pixels whose white is transparent (colour-to-alpha); identical on a white page. */
export function whiteToAlpha(rgba: Uint8ClampedArray): Uint8ClampedArray<ArrayBuffer> {
    const out = new Uint8ClampedArray(rgba.length);
    for (let i = 0; i < rgba.length; i += 4) {
        const r = rgba[i],
            g = rgba[i + 1],
            b = rgba[i + 2];
        const a = Math.max(255 - r, 255 - g, 255 - b) / 255;
        if (a === 0) continue;
        out[i] = Math.round(255 - (255 - r) / a);
        out[i + 1] = Math.round(255 - (255 - g) / a);
        out[i + 2] = Math.round(255 - (255 - b) / a);
        out[i + 3] = Math.round(a * 255);
    }
    return out;
}

/**
 * The same drawing rendered over white and over black gives its alpha and true colour per pixel.
 * `opaque` is true when nothing is see-through, so the picture can be stored as JPEG.
 */
export function solveAlpha(
    onWhite: Uint8ClampedArray,
    onBlack: Uint8ClampedArray,
): { rgba: Uint8ClampedArray<ArrayBuffer>; seen: boolean; opaque: boolean } {
    const rgba = new Uint8ClampedArray(onWhite.length);
    let seen = false;
    let opaque = true;
    for (let i = 0; i < onWhite.length; i += 4) {
        const diff = onWhite[i] - onBlack[i] + (onWhite[i + 1] - onBlack[i + 1]) + (onWhite[i + 2] - onBlack[i + 2]);
        const a = Math.max(0, Math.min(1, 1 - diff / 765));
        if (a > 0.02) seen = true;
        if (a < 0.98) opaque = false;
        if (a === 0) continue;
        rgba[i] = Math.min(255, Math.round(onBlack[i] / a));
        rgba[i + 1] = Math.min(255, Math.round(onBlack[i + 1] / a));
        rgba[i + 2] = Math.min(255, Math.round(onBlack[i + 2] / a));
        rgba[i + 3] = Math.round(a * 255);
    }
    return { rgba, seen, opaque };
}
