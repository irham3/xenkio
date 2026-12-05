/**
 * Exact-layout PDF to Word, fully in the browser. Per page:
 *  - every ordinary path (rules, boxes, bars) becomes a native Word shape,
 *  - pictures and complex vector drawings (a signature) become their own floating pictures,
 *  - each text line becomes a transparent text box, and filled form fields are rebuilt as text,
 *  - whatever is left (gradients, patterns) is a transparent line-art picture behind them.
 */
import JSZip from 'jszip';
import { getPdfjs } from '@/lib/pdf-worker';
import {
    DRAW,
    NS,
    Z_SHAPE,
    hex2,
    imageXml,
    lineArtXml,
    groupLines,
    shapeXml,
    solveAlpha,
    textBoxXml,
    tw,
    whitePageXml,
    whiteToAlpha,
    type Box,
    type Measure,
    type Shape,
    type TextItem,
} from './layout-xml';

type PdfjsModule = typeof import('pdfjs-dist');
type Page = import('pdfjs-dist').PDFPageProxy;
type Viewport = import('pdfjs-dist').PageViewport;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Args = any;
interface OpList {
    fnArray: number[];
    argsArray: Args[];
}
type OpFilter = ((index: number) => boolean) | undefined;

export interface LayoutResult {
    blob: Blob;
    pageCount: number;
    /** Pages whose only content is a picture: nothing on them is editable text. */
    picturePages: number;
}

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const MAX_PIXELS = 16_000_000;
const MAX_SCALE = 2;
const MAX_OBJECTS = 24;
const MIN_OBJECT_PT = 8;
const MAX_SHAPES = 3000;
// A signature, logo or stamp drawn as vector ink is one path with hundreds of values; rules, boxes and bars have a dozen.
const MIN_COMPLEX_PATH_VALUES = 100;

type Surface = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D };

function newSurface(width: number, height: number): Surface {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(width));
    canvas.height = Math.max(1, Math.ceil(height));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas is not available.');
    return { canvas, ctx };
}

const release = (s: Surface) => {
    s.canvas.width = 0;
    s.canvas.height = 0;
};

const canvasBytes = (canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Uint8Array> =>
    new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) =>
                blob
                    ? blob.arrayBuffer().then((b) => resolve(new Uint8Array(b)), reject)
                    : reject(new Error('Could not encode an image.')),
            type,
            quality,
        );
    });

function pixelsToPng(rgba: Uint8ClampedArray, width: number, height: number): Promise<Uint8Array> {
    const s = newSurface(width, height);
    s.ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
    return canvasBytes(s.canvas, 'image/png').finally(() => release(s));
}

export async function convertLayout(
    data: Uint8Array,
    signal: AbortSignal,
    onProgress: (fraction: number) => void,
): Promise<LayoutResult> {
    const pdfjs: PdfjsModule = await getPdfjs();
    const { OPS, Util, AnnotationMode } = pdfjs;
    const opIds = (names: (keyof typeof OPS)[]) => new Set(names.map((n) => OPS[n]));

    const TEXT_OPS = opIds(['showText', 'showSpacedText', 'nextLineShowText', 'nextLineSetSpacingShowText']);
    const IMAGE_OPS = opIds(['paintInlineImageXObject', 'paintImageXObject', 'paintImageMaskXObject']);
    const PATH_PAINT = opIds([
        'stroke',
        'closeStroke',
        'fill',
        'eoFill',
        'fillStroke',
        'eoFillStroke',
        'closeFillStroke',
        'closeEOFillStroke',
    ]);
    const FILL_OPS = opIds(['fill', 'eoFill', 'fillStroke', 'eoFillStroke', 'closeFillStroke', 'closeEOFillStroke']);
    const STROKE_OPS = opIds([
        'stroke',
        'closeStroke',
        'fillStroke',
        'eoFillStroke',
        'closeFillStroke',
        'closeEOFillStroke',
    ]);
    const PAINT_OPS = opIds([
        'stroke',
        'closeStroke',
        'fill',
        'eoFill',
        'fillStroke',
        'eoFillStroke',
        'closeFillStroke',
        'closeEOFillStroke',
        'shadingFill',
        'paintInlineImageXObject',
        'paintInlineImageXObjectGroup',
        'paintImageXObject',
        'paintImageXObjectRepeat',
        'paintImageMaskXObject',
        'paintImageMaskXObjectGroup',
        'paintImageMaskXObjectRepeat',
        'paintSolidColorImageMask',
        'showText',
        'showSpacedText',
        'nextLineShowText',
        'nextLineSetSpacingShowText',
    ]);

    // pdf.js misplaces form widgets when one page is rendered twice, so each render path gets its own document.
    const open = (): ReturnType<PdfjsModule['getDocument']> => pdfjs.getDocument({ data: data.slice(), verbosity: 0 });
    const tasks = [open(), open()];
    try {
        const [pdfBare, pdfFull] = await Promise.all(tasks.map((t) => t.promise));

        const paint = async (
            page: Page,
            viewport: Viewport,
            filter: OpFilter,
            background = '#ffffff',
        ): Promise<Surface> => {
            const s = newSurface(viewport.width, viewport.height);
            await page.render({
                canvas: s.canvas,
                viewport,
                background,
                annotationMode: AnnotationMode.DISABLE, // widgets are rebuilt as text, not baked in
                operationsFilter: filter,
            }).promise;
            return s;
        };

        /**
         * The operator list render() really executes: getOperatorList() asks for a different intent, so its
         * indices do not line up with operationsFilter.
         * shortcut: reads pdf.js private _intentStates; pin pdfjs-dist or strip content at stream level instead.
         */
        const renderList = async (page: Page, viewport: Viewport): Promise<OpList> => {
            release(await paint(page, viewport, () => false)); // loads the list without drawing
            const states: unknown = Reflect.get(page, '_intentStates');
            if (states instanceof Map) {
                for (const [key, state] of states) {
                    if (parseInt(String(key), 10) & 256) continue; // OPLIST flag
                    const list: unknown = state?.operatorList;
                    if (list && typeof list === 'object' && 'fnArray' in list) return list as OpList;
                }
            }
            throw new Error('This pdf.js build does not expose its operator list.');
        };

        const corners = (x0: number, y0: number, x1: number, y1: number, m: number[]): number[][] =>
            [
                [x0, y0],
                [x1, y0],
                [x0, y1],
                [x1, y1],
            ].map(([x, y]) => {
                const p = [x, y];
                Util.applyTransform(p, m); // in place
                return p;
            });

        /** Pictures and complex vector drawings, as boxes in points from the top-left corner. */
        const findObjects = (list: OpList, view: Viewport): (Box & { index: number })[] => {
            const stack: number[][] = [];
            let ctm = [1, 0, 0, 1, 0, 0];
            const found: (Box & { index: number })[] = [];
            const add = (index: number, pts: number[][], pad: number) => {
                const xs = pts.map((q) => q[0]);
                const ys = pts.map((q) => q[1]);
                const box = {
                    index,
                    x: Math.min(...xs) - pad,
                    y: Math.min(...ys) - pad,
                    w: Math.max(...xs) - Math.min(...xs) + 2 * pad,
                    h: Math.max(...ys) - Math.min(...ys) + 2 * pad,
                };
                if (box.w >= MIN_OBJECT_PT && box.h >= MIN_OBJECT_PT) found.push(box);
            };
            list.fnArray.forEach((fn, i) => {
                const a = list.argsArray[i];
                if (fn === OPS.save || fn === OPS.beginGroup) stack.push(ctm);
                else if (fn === OPS.restore || fn === OPS.endGroup || fn === OPS.paintFormXObjectEnd)
                    ctm = stack.pop() ?? ctm;
                else if (fn === OPS.transform) ctm = Util.transform(ctm, a);
                else if (fn === OPS.paintFormXObjectBegin) {
                    stack.push(ctm);
                    if (a?.[0]) ctm = Util.transform(ctm, a[0]);
                } else if (IMAGE_OPS.has(fn)) {
                    add(i, corners(0, 0, 1, 1, Util.transform(view.transform, ctm)), 0);
                } else if (
                    fn === OPS.constructPath &&
                    PATH_PAINT.has(a[0]) &&
                    (a[1] as number[][]).reduce((n, d) => n + d.length, 0) >= MIN_COMPLEX_PATH_VALUES
                ) {
                    const [x0, y0, x1, y1] = a[2];
                    add(i, corners(x0, y0, x1, y1, Util.transform(view.transform, ctm)), 1);
                }
            });
            return found.length <= MAX_OBJECTS ? found : [];
        };

        const rgb = (v: unknown) =>
            typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.slice(1).toUpperCase() : '000000';

        /** Every ordinary path the page paints, with its colours and stroke style, in page points. */
        const findShapes = (list: OpList, view: Viewport, skip: Set<number>): (Shape & { index: number })[] => {
            const fresh = () => ({
                ctm: [1, 0, 0, 1, 0, 0],
                fill: '000000',
                stroke: '000000',
                lw: 1,
                dash: null as number[] | null,
                cap: 0,
                join: 0,
                fa: 1,
                sa: 1,
                fillPat: false,
                strokePat: false,
            });
            let st = fresh();
            const stack: (typeof st)[] = [];
            const shapes: (Shape & { index: number })[] = [];
            list.fnArray.forEach((fn, i) => {
                const a = list.argsArray[i];
                if (fn === OPS.save || fn === OPS.beginGroup) stack.push({ ...st });
                else if (fn === OPS.restore || fn === OPS.endGroup || fn === OPS.paintFormXObjectEnd)
                    st = stack.pop() ?? st;
                else if (fn === OPS.transform) st.ctm = Util.transform(st.ctm, a);
                else if (fn === OPS.paintFormXObjectBegin) {
                    stack.push({ ...st });
                    if (a?.[0]) st.ctm = Util.transform(st.ctm, a[0]);
                } else if (fn === OPS.setFillRGBColor) {
                    st.fill = rgb(a[0]);
                    st.fillPat = false;
                } else if (fn === OPS.setStrokeRGBColor) {
                    st.stroke = rgb(a[0]);
                    st.strokePat = false;
                } else if (fn === OPS.setFillColorN) st.fillPat = true;
                else if (fn === OPS.setStrokeColorN) st.strokePat = true;
                else if (fn === OPS.setLineWidth) st.lw = a[0];
                else if (fn === OPS.setLineCap) st.cap = a[0];
                else if (fn === OPS.setLineJoin) st.join = a[0];
                else if (fn === OPS.setDash) st.dash = a[0]?.length ? a[0] : null;
                else if (fn === OPS.setGState) {
                    for (const [k, v] of a[0] as [string, Args][]) {
                        if (k === 'ca') st.fa = v;
                        else if (k === 'CA') st.sa = v;
                        else if (k === 'LW') st.lw = v;
                        else if (k === 'D') st.dash = v[0]?.length ? v[0] : null;
                    }
                } else if (fn === OPS.constructPath && PATH_PAINT.has(a[0]) && !skip.has(i)) {
                    const paintOp: number = a[0];
                    // Pattern paints stay in the line art.
                    if ((FILL_OPS.has(paintOp) && st.fillPat) || (STROKE_OPS.has(paintOp) && st.strokePat)) return;
                    const m = Util.transform(view.transform, st.ctm);
                    const cmds: Shape['cmds'] = [];
                    for (const d of a[1] as number[][]) {
                        for (let k = 0; k < d.length;) {
                            const op = d[k++];
                            const n =
                                op === DRAW.curveTo
                                    ? 6
                                    : op === DRAW.quadraticCurveTo
                                      ? 4
                                      : op === DRAW.closePath
                                        ? 0
                                        : 2;
                            const pts: number[][] = [];
                            for (let q = 0; q < n; q += 2) {
                                const p = [d[k + q], d[k + q + 1]];
                                Util.applyTransform(p, m);
                                pts.push(p);
                            }
                            k += n;
                            cmds.push({ op, pts });
                        }
                    }
                    const scale = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
                    shapes.push({
                        index: i,
                        cmds,
                        doFill: FILL_OPS.has(paintOp),
                        doStroke: STROKE_OPS.has(paintOp),
                        fill: st.fill,
                        stroke: st.stroke,
                        fa: st.fa,
                        sa: st.sa,
                        lw: st.lw * scale,
                        dash: st.dash && st.dash.map((v) => v * scale),
                        cap: st.cap,
                        join: st.join,
                    });
                }
            });
            return shapes.length <= MAX_SHAPES ? shapes : [];
        };

        /** Everything the page draws is skipped except clipping and state, so one object renders alone. */
        const objectOnly = (list: OpList, target: number) => (i: number) => {
            if (i === target) return true;
            const fn = list.fnArray[i];
            if (PAINT_OPS.has(fn)) return false;
            if (fn === OPS.constructPath) return list.argsArray[i][0] === OPS.endPath;
            return true;
        };

        /** One object, cropped from its own render; alpha is solved from a white and a black render. */
        const objectFile = async (
            page: Page,
            big: Viewport,
            scale: number,
            list: OpList,
            box: Box & { index: number },
        ) => {
            const filter = objectOnly(list, box.index);
            const onWhite = await paint(page, big, filter, '#ffffff');
            const onBlack = await paint(page, big, filter, '#000000');
            try {
                const x0 = Math.max(0, Math.floor(box.x * scale));
                const y0 = Math.max(0, Math.floor(box.y * scale));
                const w = Math.min(onWhite.canvas.width - x0, Math.ceil(box.w * scale));
                const h = Math.min(onWhite.canvas.height - y0, Math.ceil(box.h * scale));
                if (w < 1 || h < 1) return null;
                const solved = solveAlpha(
                    onWhite.ctx.getImageData(x0, y0, w, h).data,
                    onBlack.ctx.getImageData(x0, y0, w, h).data,
                );
                if (!solved.seen) return null;
                const out = newSurface(w, h);
                out.ctx.putImageData(new ImageData(solved.rgba, w, h), 0, 0);
                try {
                    return solved.opaque
                        ? { ext: 'jpg', data: await canvasBytes(out.canvas, 'image/jpeg', 0.9) }
                        : { ext: 'png', data: await canvasBytes(out.canvas, 'image/png') };
                } finally {
                    release(out);
                }
            } finally {
                release(onWhite);
                release(onBlack);
            }
        };

        /** Name, weight and slant of the font a text item uses, mapped to a family every Word install has. */
        const fontStyle = (page: Page, fontName: string, styles: Record<string, { fontFamily?: string }>) => {
            let name = '';
            try {
                const font: unknown = page.commonObjs.get(fontName);
                if (font && typeof font === 'object' && 'name' in font && typeof font.name === 'string')
                    name = font.name;
            } catch {
                // Not resolved: fall back to the generic family pdf.js reports.
            }
            name = name.replace(/^[A-Z]{6}\+/, '');
            const generic = styles[fontName]?.fontFamily ?? '';
            const mono = /courier|mono|consolas/i.test(name) || generic === 'monospace';
            const serif =
                !/sans|arial|helvet/i.test(name) &&
                (/times|serif|georgia|garamond|minion|palatino|cambria|roman/i.test(name) ||
                    (!name && generic === 'serif'));
            const narrow = /cn\b|cond|narrow/i.test(name) && !mono && !serif;
            return {
                family: mono ? 'Courier New' : serif ? 'Times New Roman' : narrow ? 'Arial Narrow' : 'Arial',
                bold: /bold|black|blk|heavy|demi|[-_]bd|extrabd/i.test(name),
                italic: /italic|oblique|[-_](bd|md|lt|rm)?it\b|it$/i.test(name),
            };
        };

        /** Ink colour of one item: the pixels that differ most between the with-text and no-text renders. */
        const inkColor = (
            withText: ImageData,
            without: ImageData,
            box: { x0: number; x1: number; y0: number; y1: number },
            scale: number,
        ) => {
            const { width } = withText;
            const x0 = Math.max(0, Math.floor(box.x0 * scale));
            const x1 = Math.min(width, Math.ceil(box.x1 * scale));
            const y0 = Math.max(0, Math.floor(box.y0 * scale));
            const y1 = Math.min(withText.height, Math.ceil(box.y1 * scale));
            let max = 0;
            const px: [number, number][] = [];
            for (let y = y0; y < y1; y++) {
                for (let x = x0; x < x1; x++) {
                    const i = (y * width + x) * 4;
                    const d =
                        Math.abs(withText.data[i] - without.data[i]) +
                        Math.abs(withText.data[i + 1] - without.data[i + 1]) +
                        Math.abs(withText.data[i + 2] - without.data[i + 2]);
                    if (d > max) max = d;
                    px.push([i, d]);
                }
            }
            if (max < 60) return '000000';
            let r = 0,
                g = 0,
                b = 0,
                n = 0;
            for (const [i, d] of px) {
                if (d < max * 0.8) continue;
                r += withText.data[i];
                g += withText.data[i + 1];
                b += withText.data[i + 2];
                n++;
            }
            return hex2(r / n) + hex2(g / n) + hex2(b / n);
        };

        /** Filled text fields and ticked checkboxes, in the same shape as page text. */
        const widgetItems = (annotations: Args[], view: Viewport): TextItem[] => {
            const out: TextItem[] = [];
            for (const a of annotations) {
                if (a.subtype !== 'Widget') continue;
                const [x1, y1, x2, y2] = view.convertToViewportRectangle(a.rect);
                const left = Math.min(x1, x2),
                    right = Math.max(x1, x2),
                    top = Math.min(y1, y2),
                    bottom = Math.max(y1, y2);
                const ap = a.defaultAppearanceData;
                const color = ap?.fontColor
                    ? hex2(ap.fontColor[0]) + hex2(ap.fontColor[1]) + hex2(ap.fontColor[2])
                    : '000000';
                let text = '';
                if (a.fieldType === 'Tx')
                    text = Array.isArray(a.fieldValue) ? a.fieldValue.join(' ') : (a.fieldValue ?? '');
                else if (a.checkBox && a.fieldValue && a.fieldValue !== 'Off') text = '☑';
                if (!text) continue;
                const size = ap?.fontSize || Math.min(10, (bottom - top) * 0.7);
                out.push({
                    text,
                    x: left + 1,
                    base: bottom - (bottom - top - size * 0.75) / 2 - size * 0.1,
                    size,
                    w: 0,
                    boxW: right - left - 2,
                    align: a.textAlignment ?? 0,
                    color,
                    family: 'Arial',
                    bold: true,
                    italic: false,
                });
            }
            return out;
        };

        const zip = new JSZip();
        const white = newSurface(4, 4);
        white.ctx.fillStyle = '#ffffff';
        white.ctx.fillRect(0, 0, 4, 4);
        // Word's dark mode paints the page black. A white picture in the header renders under the body, so the page stays white.
        zip.file('word/media/white.png', await canvasBytes(white.canvas, 'image/png'));
        release(white);

        const measureCtx = newSurface(10, 10).ctx;
        const measure: Measure = (r) => {
            measureCtx.font = `${r.italic ? 'italic ' : ''}${r.bold ? 'bold ' : ''}${r.size}px "${r.family}"`;
            return measureCtx.measureText(r.text).width;
        };

        const rels: string[] = [];
        const headers: number[] = [];
        let body = '';
        let nextId = 100;
        let picturePages = 0;
        const pageCount = pdfFull.numPages;

        for (let n = 1; n <= pageCount; n++) {
            signal.throwIfAborted();
            const bare = await pdfBare.getPage(n);
            const page = await pdfFull.getPage(n);
            const view = page.getViewport({ scale: 1 });
            const scale = Math.min(MAX_SCALE, Math.sqrt(MAX_PIXELS / (view.width * view.height)));
            const big = page.getViewport({ scale });

            const list = await renderList(bare, big);
            const textIdx = new Set<number>();
            list.fnArray.forEach((fn, i) => TEXT_OPS.has(fn) && textIdx.add(i));
            const objects = findObjects(list, view);
            const objectIdx = new Set(objects.map((b) => b.index));
            const shapes = findShapes(list, view, objectIdx);
            const shapeIdx = new Set(shapes.map((s) => s.index));

            const bareImg = await paint(bare, big, (i) => !textIdx.has(i) && !objectIdx.has(i) && !shapeIdx.has(i));
            const fullImg = await paint(page, big, undefined);
            // Text colour = what text adds over the same page without it (pictures stay, so they do not skew the sample).
            const noTextImg = await paint(page, big, (i) => !textIdx.has(i));
            const read = (s: Surface) => s.ctx.getImageData(0, 0, s.canvas.width, s.canvas.height);
            const fullData = read(fullImg);
            const bareData = read(bareImg);
            const noTextData = read(noTextImg);
            const [artW, artH] = [bareImg.canvas.width, bareImg.canvas.height];
            [bareImg, fullImg, noTextImg].forEach(release);

            const tc = await page.getTextContent();
            const items: TextItem[] = [];
            for (const it of tc.items) {
                if (!('str' in it) || it.str.trim() === '') continue;
                const t = it.transform;
                if (Math.abs(t[1]) > 0.01 * Math.abs(t[0]) || t[0] < 0) continue; // rotated text is not supported
                const [x, base] = view.convertToViewportPoint(t[4], t[5]);
                const size = Math.hypot(t[0], t[1]);
                const color = inkColor(
                    fullData,
                    noTextData,
                    { x0: x, x1: x + it.width, y0: base - size * 0.85, y1: base + size * 0.25 },
                    scale,
                );
                items.push({
                    text: it.str.replace(/\s+$/, ''),
                    x,
                    base,
                    size,
                    w: it.width,
                    color,
                    ...fontStyle(page, it.fontName, tc.styles),
                });
            }
            const widgets = widgetItems(await page.getAnnotations({ intent: 'display' }), view);
            for (const w of widgets) w.w = measure(w);
            const lines = [...groupLines(items), ...widgets.map((w) => [w])];
            if (items.length + widgets.length === 0) picturePages++;

            const hasArt = bareData.data.some((v, k) => k % 4 !== 3 && v !== 255);
            let pictures = '';
            if (hasArt) {
                zip.file(`word/media/bg${n}.png`, await pixelsToPng(whiteToAlpha(bareData.data), artW, artH));
                rels.push(
                    `<Relationship Id="rIdBg${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/bg${n}.png"/>`,
                );
                pictures += lineArtXml(n, `rIdBg${n}`, view.width, view.height);
            }
            pictures += shapes.map((sh, k) => shapeXml(sh, ++nextId, Z_SHAPE + k)).join('');
            for (const [k, box] of objects.entries()) {
                const file = await objectFile(bare, big, scale, list, box);
                if (!file) continue;
                const rid = `rIdImg${n}x${k}`;
                zip.file(`word/media/img${n}_${k}.${file.ext}`, file.data);
                rels.push(
                    `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/img${n}_${k}.${file.ext}"/>`,
                );
                pictures += imageXml(++nextId, rid, box);
            }

            zip.file(
                `word/header${n}.xml`,
                `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${NS}><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr>${whitePageXml(900 + n, 'rIdWhite', view.width, view.height)}</w:p></w:hdr>`,
            );
            zip.file(
                `word/_rels/header${n}.xml.rels`,
                '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdWhite" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/white.png"/></Relationships>',
            );
            headers.push(n);
            rels.push(
                `<Relationship Id="rIdHdr${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header${n}.xml"/>`,
            );

            const sect = `<w:sectPr><w:headerReference w:type="default" r:id="rIdHdr${n}"/><w:pgSz w:w="${tw(view.width)}" w:h="${tw(view.height)}"/><w:pgMar w:top="0" w:right="0" w:bottom="0" w:left="0" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`;
            const isLast = n === pageCount;
            // One paragraph per page holds every object anchored to the page.
            body += `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>${isLast ? '' : sect}</w:pPr>${pictures}${lines.map((l) => textBoxXml(l, measure, ++nextId)).join('')}</w:p>`;
            if (isLast) body += sect;
            page.cleanup();
            bare.cleanup();
            onProgress(n / pageCount);
        }

        const rel = (t: string) => `http://schemas.openxmlformats.org/officeDocument/2006/relationships/${t}`;
        const wml = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
        const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
        const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
        zip.file(
            '[Content_Types].xml',
            `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="${wml}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${wml}.styles+xml"/><Override PartName="/word/settings.xml" ContentType="${wml}.settings+xml"/>${headers.map((n) => `<Override PartName="/word/header${n}.xml" ContentType="${wml}.header+xml"/>`).join('')}</Types>`,
        );
        zip.file(
            '_rels/.rels',
            `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel('officeDocument')}" Target="word/document.xml"/></Relationships>`,
        );
        zip.file(
            'word/_rels/document.xml.rels',
            `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="${rel('styles')}" Target="styles.xml"/><Relationship Id="rIdSettings" Type="${rel('settings')}" Target="settings.xml"/>${rels.join('')}</Relationships>`,
        );
        zip.file(
            'word/styles.xml',
            `${head}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="20"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults></w:styles>`,
        );
        zip.file('word/settings.xml', `${head}<w:settings ${W}><w:displayBackgroundShape/></w:settings>`);
        zip.file(
            'word/document.xml',
            `${head}<w:document ${NS}><w:background w:color="FFFFFF"/><w:body>${body}</w:body></w:document>`,
        );

        const blob = await zip.generateAsync({ type: 'blob', mimeType: DOCX_MIME, compression: 'DEFLATE' });
        return { blob, pageCount, picturePages };
    } finally {
        await Promise.all(tasks.map((t) => t.destroy()));
    }
}
