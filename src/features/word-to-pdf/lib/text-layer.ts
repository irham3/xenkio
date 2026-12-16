import type { jsPDF } from 'jspdf';
import { enginePath } from '@/lib/engine-path';

/** A word as laid out on screen, relative to the top left of its section. */
export interface Word {
    text: string;
    left: number;
    top: number;
    width: number;
    height: number;
}

// Characters the PDF's built-in font can encode, and those the Liberation font adds.
const BASIC = /^[\x20-\x7e\xa0-\xff]*$/;
const EXTENDED = /^[\x20-\x7e\xa0-\u024f\u0370-\u04ff\u1e00-\u1eff\u2000-\u206f\u20a0-\u20cf\u2100-\u214f]*$/;
const EXTENDED_FONT = 'LiberationSans';

export function readWords(root: HTMLElement, origin: DOMRect): Word[] {
    const doc = root.ownerDocument;
    const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = doc.createRange();
    const words: Word[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const match of (node.textContent ?? '').matchAll(/\S+/g)) {
            range.setStart(node, match.index);
            range.setEnd(node, match.index + match[0].length);
            const rect = range.getBoundingClientRect();
            if (rect.width === 0) continue;
            words.push({
                text: match[0],
                left: rect.left - origin.left,
                top: rect.top - origin.top,
                width: rect.width,
                height: rect.height,
            });
        }
    }
    return words;
}

/**
 * Loads a font with Greek, Cyrillic and more when some word needs it. Without it (offline, say) those words
 * stay visible in the page image and are only not selectable.
 */
export async function addExtendedFont(pdf: jsPDF, words: Word[]): Promise<boolean> {
    if (words.every((word) => BASIC.test(word.text))) return false;
    try {
        const response = await fetch(enginePath('/vendor/pdfjs/standard_fonts/LiberationSans-Regular.ttf'));
        if (!response.ok) return false;
        const bytes = new Uint8Array(await response.arrayBuffer());
        let binary = '';
        for (let i = 0; i < bytes.length; i += 0x8000) {
            binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        }
        pdf.addFileToVFS(`${EXTENDED_FONT}.ttf`, btoa(binary));
        pdf.addFont(`${EXTENDED_FONT}.ttf`, EXTENDED_FONT, 'normal');
        return true;
    } catch {
        return false;
    }
}

/**
 * Writes words invisibly over the page image, stretched to the width they have on screen, so selecting and
 * searching follow what is seen. `scale` turns screen pixels into points; `shift` moves words down the page.
 */
export function writeWords(pdf: jsPDF, words: Word[], scale: number, shift: number, extended: boolean): void {
    for (const word of words) {
        const basic = BASIC.test(word.text);
        if (!basic && !(extended && EXTENDED.test(word.text))) continue;
        pdf.setFont(basic ? 'helvetica' : EXTENDED_FONT, 'normal');
        const size = word.height * scale * 0.85;
        pdf.setFontSize(size);
        const natural = pdf.getTextWidth(word.text);
        const width = word.width * scale;
        pdf.text(word.text, word.left * scale, (word.top + shift) * scale, {
            baseline: 'top',
            renderingMode: 'invisible',
            charSpace: word.text.length > 1 ? (width - natural) / (word.text.length - 1) : 0,
        });
    }
}
