import { extname } from 'node:path';
import type JSZip from 'jszip';
import { htmlToMarkdown } from './documents/html-markdown';
import { sheetsToMarkdown, slidesToMarkdown, wordToMarkdown } from './documents/office';
import { pagesToMarkdown } from './documents/pdf-markdown';
import { readPdfPages } from './documents/pdf-pages';
import { findPassages, headingsOf, toPassages } from './documents/search';
import { named } from './input';

/** The bytes of a PDF, Word, Excel, PowerPoint, HTML, CSV or text file. CSV needs its name. */
export type DocumentInput = Uint8Array | { name: string; data: Uint8Array };

export interface MarkdownOptions {
    /** Pages of a PDF to read, such as "1-3, 5". Empty means all. */
    pages?: string;
}

export interface MarkdownDocument {
    markdown: string;
    /** Pages in a PDF. */
    pageCount?: number;
    /** Pages of a PDF without any text, which are often scans. */
    emptyPages: number[];
}

export interface DocumentPassage {
    text: string;
    /** Page of a PDF or slide of a presentation. */
    page?: number;
    /** The heading the passage stands under. */
    heading?: string;
}

export interface DocumentOutline {
    headings: { level: number; text: string; page?: number }[];
    /** Pages in a PDF. */
    pageCount?: number;
    /** Length of the whole document as Markdown. */
    characters: number;
}

const MAX_UNPACKED_BYTES = 512 * 1024 * 1024;

type Numbered = { number: number; markdown: string }[];

const withMarks = (parts: Numbered, unit: 'page' | 'slide') =>
    parts.map(({ number, markdown }) => `<!-- ${unit} ${number} -->\n\n${markdown}`).join('\n\n');

const startsWith = (data: Uint8Array, bytes: number[]) => bytes.every((byte, index) => data[index] === byte);
const isPdf = (data: Uint8Array) => Buffer.from(data.subarray(0, 1024)).includes('%PDF-');

async function pdfToMarkdown(name: string, data: Uint8Array, pages: string): Promise<MarkdownDocument> {
    const { pages: read, pageCount } = await readPdfPages(name, data, pages);
    const parts = pagesToMarkdown(read);
    if (parts.length === 0) {
        throw new Error(
            `"${name}" has no text on these pages. They are probably scans, which need text recognition first.`,
        );
    }
    return {
        markdown: pageCount === 1 ? parts[0].markdown : withMarks(parts, 'page'),
        pageCount,
        emptyPages: read.filter(({ items }) => items.length === 0).map(({ number }) => number),
    };
}

/** A few kilobytes can unpack to gigabytes, and the sizes a file declares cannot be trusted. */
async function checkUnpackedSize(zip: JSZip, name: string): Promise<void> {
    let total = 0;
    for (const entry of Object.values(zip.files)) {
        await new Promise<void>((resolve, reject) => {
            const stream = entry.nodeStream();
            stream.on('data', ({ length }: Buffer) => {
                total += length;
                if (total <= MAX_UNPACKED_BYTES) return;
                stream.pause();
                reject(new Error(`"${name}" unpacks to more than ${MAX_UNPACKED_BYTES / 1024 / 1024} MB.`));
            });
            stream.on('error', reject);
            stream.on('end', () => resolve());
        });
    }
}

async function zippedToMarkdown(name: string, data: Uint8Array): Promise<string> {
    const { default: Zip } = await import('jszip');
    const zip = await Zip.loadAsync(data).catch((error: unknown) => {
        throw new Error(`Could not open "${name}": the file is damaged.`, { cause: error });
    });
    await checkUnpackedSize(zip, name);
    // Another zip reader may see other entries in the same bytes, so the parsers get only what was checked.
    const checked = () => zip.generateAsync({ type: 'uint8array' });
    if (zip.file('word/document.xml')) return wordToMarkdown(await checked());
    if (zip.file('ppt/presentation.xml')) return withMarks(await slidesToMarkdown(zip), 'slide');
    if (zip.file(/^xl\//).length || zip.file('content.xml')) return sheetsToMarkdown(await checked());
    throw new Error(`"${name}" is not a Word, Excel or PowerPoint file.`);
}

function textToMarkdown(name: string, data: Uint8Array): Promise<string> | string {
    let text: string;
    try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(data);
    } catch (error) {
        throw new Error(`"${name}" is not a kind of document that can be read.`, { cause: error });
    }
    const extension = extname(name).toLowerCase();
    if (extension === '.csv' || extension === '.tsv') return sheetsToMarkdown(text);
    if (/^\.x?html?$/.test(extension) || /^\s*<(?:!doctype html|html)/i.test(text)) return htmlToMarkdown(text);
    return text.replaceAll('\r\n', '\n').trim();
}

/**
 * Turns a document into Markdown: headings, lists and tables stay, while page headers, page numbers, menus and
 * layout go. Pages and slides are marked with a comment such as <!-- page 3 -->.
 */
export async function documentToMarkdown(
    file: DocumentInput,
    { pages = '' }: MarkdownOptions = {},
): Promise<MarkdownDocument> {
    const { name, data } = named(file, 'document');
    if (isPdf(data)) return pdfToMarkdown(name, data, pages);
    if (pages.trim()) throw new Error('Only a PDF can be read page by page.');
    const isOldOffice = startsWith(data, [0xd0, 0xcf, 0x11, 0xe0]);
    if (isOldOffice && /\.(?:doc|ppt)$/i.test(name)) {
        throw new Error(`"${name}" is in an old Office format. Save it as .docx or .pptx first.`);
    }
    const isZip = startsWith(data, [0x50, 0x4b, 3, 4]);
    const markdown = await (isZip
        ? zippedToMarkdown(name, data)
        : isOldOffice
          ? sheetsToMarkdown(data)
          : textToMarkdown(name, data));
    if (!markdown) throw new Error(`"${name}" has no text.`);
    return { markdown, emptyPages: [] };
}

/** Finds the passages of a document that fit the words best, so nobody has to read all of it. */
export async function searchDocument(
    file: DocumentInput,
    query: string,
    { limit = 5 }: { limit?: number } = {},
): Promise<DocumentPassage[]> {
    const { markdown } = await documentToMarkdown(file);
    return findPassages(toPassages(markdown), query, limit);
}

/** The headings of a document with their pages, and how long it is. */
export async function outlineDocument(file: DocumentInput): Promise<DocumentOutline> {
    const { markdown, pageCount } = await documentToMarkdown(file);
    return { headings: headingsOf(markdown), pageCount, characters: markdown.length };
}
