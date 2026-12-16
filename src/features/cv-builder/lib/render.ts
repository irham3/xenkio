import type { PDFFont } from 'pdf-lib';
import type { Cv } from './data';
import { layOut, type Family, type Layout, type Paper, type Weight } from './layout';

export type FontBytes = Record<Weight, Uint8Array | ArrayBuffer>;

export interface Rendered {
    bytes: Uint8Array;
    pages: number;
    /** Characters in the CV that the font cannot draw, so they are missing from the file. */
    missing: string[];
}

const missingFrom = (cv: Cv, font: PDFFont) => {
    const known = new Set(font.getCharacterSet());
    const used = new Set<string>();
    // Every string anywhere in the CV.
    JSON.stringify(cv, (_, value) => {
        if (typeof value === 'string') for (const char of value) if (!/\s/.test(char)) used.add(char);
        return value;
    });
    return [...used].filter((char) => !known.has(char.codePointAt(0) ?? 0));
};

export async function renderCv(cv: Cv, layout: Layout, paper: Paper, fonts: FontBytes): Promise<Rendered> {
    const [{ PDFDocument, rgb }, { default: fontkit }] = await Promise.all([
        import('pdf-lib'),
        import('@pdf-lib/fontkit'),
    ]);
    const doc = await PDFDocument.create();
    doc.registerFontkit(fontkit);
    const embedded: Record<Weight, PDFFont> = {
        regular: await doc.embedFont(fonts.regular, { subset: true }),
        bold: await doc.embedFont(fonts.bold, { subset: true }),
    };
    const missing = missingFrom(cv, embedded.regular);
    const gone = new Set(missing);
    const drawable = (text: string) => [...text].filter((char) => !gone.has(char)).join('');
    const pages = layOut(cv, layout, paper, (text, size, weight) =>
        embedded[weight].widthOfTextAtSize(drawable(text), size),
    );
    for (const ops of pages) {
        const page = doc.addPage([paper.width, paper.height]);
        for (const op of ops) {
            if (op.kind === 'rule') {
                page.drawLine({
                    start: { x: op.x, y: paper.height - op.y },
                    end: { x: op.x + op.width, y: paper.height - op.y },
                    thickness: 0.6,
                    color: rgb(0.6, 0.6, 0.6),
                });
                continue;
            }
            page.drawText(drawable(op.text), {
                x: op.x,
                y: paper.height - op.y,
                size: op.size,
                font: embedded[op.weight],
                color: op.grey ? rgb(0.35, 0.35, 0.35) : rgb(0.07, 0.07, 0.07),
            });
        }
    }
    if (cv.name.trim()) doc.setTitle(`${cv.name.trim()} CV`);
    return { bytes: await doc.save(), pages: pages.length, missing };
}

const FILES: Record<Family, Record<Weight, string>> = {
    sans: { regular: 'Gabarito_400Regular.ttf', bold: 'Gabarito_700Bold.ttf' },
    serif: { regular: 'SourceSerif4_400Regular.ttf', bold: 'SourceSerif4_700Bold.ttf' },
};

export const fontFiles = (family: Family) => FILES[family];
