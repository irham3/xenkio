import { basename, dirname, extname, join } from 'node:path';
import { z } from 'zod';
import { toSrt, toVtt } from '@/features/speech-to-text/lib/subtitles';
import { KIND_LABELS } from '@/features/pii-scrubber/lib/detect';
import {
    formatJson,
    formatSql,
    formatYaml,
    hash,
    jsonToCsv,
    jsonToYaml,
    redactPersonalData,
    yamlToJson,
    type PersonalDataKind,
    type RedactedText,
    type YamlResult,
} from './data';
import { documentToMarkdown, outlineDocument, searchDocument, type DocumentInput } from './documents';
import type { Files } from './files';
import { convertImage, removeBackground } from './images';
import { findNames } from './names';
import {
    mergePdfs,
    numberPdfPages,
    readPdfMetadata,
    removePdfMetadata,
    rotatePdf,
    splitPdf,
    watermarkPdf,
    type PdfInput,
} from './pdf';
import { transcribeAudio } from './speech';

export interface ToolResult {
    text: string;
    /** Something to know about the result that is not part of it, such as a warning. */
    note?: string;
}

interface ToolDefinition<Schema extends z.ZodObject> {
    /** Name for an assistant. */
    name: string;
    /** Name on the command line. */
    command: string;
    title: string;
    description: string;
    /** What follows `xenkio` in an example. */
    example: string;
    group: 'Documents' | 'Images and audio' | 'PDF' | 'Text and data';
    /** An optional package it cannot run without. */
    needs?: 'sharp' | '@huggingface/transformers';
    /** Never writes a file. */
    readOnly?: boolean;
    schema: Schema;
    run(args: z.output<Schema>, files: Files): Promise<ToolResult>;
}

export interface Tool extends Omit<ToolDefinition<z.ZodObject>, 'run'> {
    /** Checks the arguments against the schema first. */
    run(args: unknown, files: Files): Promise<ToolResult>;
}

function defineTool<Schema extends z.ZodObject>(definition: ToolDefinition<Schema>): Tool {
    return { ...definition, run: async (args, files) => definition.run(definition.schema.parse(args), files) };
}

const input = z.string().min(1).describe('Path of the file to read');
const pages = z.string().default('').describe('Pages to change, such as "1-3, 5, 8-". Leave out for all');
const newPdf = z.string().min(1).optional().describe('Path for the new PDF. By default it goes next to the input');

/** Tools for text take a file or the text itself, and answer with text or save it. */
const textFields = {
    input: input.optional(),
    text: z.string().optional().describe('The text itself, in place of a file'),
    output: z.string().min(1).optional().describe('Path of a new file for the result, in place of returning it'),
};

const stem = (path: string) => basename(path, extname(path));
const beside = (path: string, suffix: string, extension = 'pdf') =>
    join(dirname(path), `${stem(path)}-${suffix}.${extension}`);

async function readNamed(files: Files, path: string): Promise<PdfInput & DocumentInput> {
    return { name: basename(path), data: await files.read(path) };
}

async function savePdf(files: Files, path: string, data: Uint8Array): Promise<ToolResult> {
    return { text: `Saved ${await files.write(path, data)}` };
}

interface TextArgs {
    input?: string;
    text?: string;
    output?: string;
}

async function readText({ input: path, text }: TextArgs, files: Files): Promise<string> {
    if (path !== undefined && text !== undefined) throw new Error('Give a file or the text, not both.');
    if (text !== undefined) return text;
    if (path === undefined) throw new Error('Give a file or the text to work on.');
    const data = await files.read(path);
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(data);
    } catch (error) {
        throw new Error(`"${path}" is not UTF-8 text.`, { cause: error });
    }
}

async function answer(args: TextArgs, files: Files, text: string, note?: string): Promise<ToolResult> {
    if (args.output === undefined) return { text, note };
    return { text: `Saved ${await files.write(args.output, text.endsWith('\n') ? text : `${text}\n`)}`, note };
}

const PERSONAL_DATA_KINDS: PersonalDataKind[] = ['name', 'email', 'phone', 'card', 'iban', 'nik', 'npwp', 'term'];

const YAML_MODES: Record<'format' | 'yaml-to-json' | 'json-to-yaml', (text: string) => YamlResult> = {
    format: formatYaml,
    'yaml-to-json': yamlToJson,
    'json-to-yaml': jsonToYaml,
};

const countLabels = (counts: RedactedText['counts']) =>
    PERSONAL_DATA_KINDS.flatMap((kind) => (counts[kind] ? [`${KIND_LABELS[kind]} ${counts[kind]}`] : []));

/** Close enough to plan with: about four characters make a token. */
const tokens = (characters: number) => `about ${Math.ceil(characters / 4).toLocaleString('en')} tokens`;
const pageLabel = (page?: number) => (page === undefined ? '' : `[page ${page}] `);
const document = input.describe('Path of a PDF, Word, Excel, PowerPoint, HTML, CSV or text file');

export const TOOLS: Tool[] = [
    defineTool({
        name: 'read_document',
        command: 'markdown',
        title: 'Document to Markdown',
        description:
            'Read a PDF, Word, Excel, PowerPoint, HTML or CSV file as compact Markdown, with its headings, lists and tables. For a long file, use outline_document or search_document first and read only the pages you need.',
        example: 'markdown report.pdf --pages "1-3" -o report.md',
        group: 'Documents',
        schema: z.object({
            input: document,
            pages: z.string().default('').describe('Pages of a PDF to read, such as "1-3, 5, 8-". Leave out for all'),
            output: textFields.output,
        }),
        async run({ input: path, pages: list, output }, files) {
            const file = await readNamed(files, path);
            const { markdown, emptyPages } = await documentToMarkdown(file, { pages: list });
            const note = emptyPages.length
                ? `No text on page ${emptyPages.join(', ')}. Scanned pages need text recognition first.`
                : undefined;
            return answer({ output }, files, markdown, note);
        },
    }),
    defineTool({
        name: 'search_document',
        command: 'search',
        title: 'Search a document',
        description:
            'Find the passages of a PDF, Word, Excel, PowerPoint, HTML or text file that match some words, with their pages. Much shorter than reading the whole file.',
        example: 'search contract.pdf --query "cancel notice"',
        group: 'Documents',
        readOnly: true,
        schema: z.object({
            input: document,
            query: z.string().min(1).describe('Words to look for, in the language of the document'),
            limit: z.number().int().min(1).max(50).default(5).describe('Most passages to return'),
        }),
        async run({ input: path, query, limit }, files) {
            const found = await searchDocument(await readNamed(files, path), query, { limit });
            if (found.length === 0) return { text: 'Nothing matches these words.' };
            return {
                text: found
                    .map(
                        ({ page, heading, text }) =>
                            `${pageLabel(page)}${text.startsWith('#') ? '' : (heading ?? '')}`.trim() + `\n${text}`,
                    )
                    .map((passage) => passage.trim())
                    .join('\n\n---\n\n'),
            };
        },
    }),
    defineTool({
        name: 'outline_document',
        command: 'outline',
        title: 'Document outline',
        description: 'List the headings of a document with their pages, and how many tokens reading all of it takes.',
        example: 'outline report.pdf',
        group: 'Documents',
        readOnly: true,
        schema: z.object({ input: document }),
        async run({ input: path }, files) {
            const { headings, pageCount, characters } = await outlineDocument(await readNamed(files, path));
            const size = [pageCount && `${pageCount} pages`, tokens(characters)].filter(Boolean).join(', ');
            const lines = headings.map(({ level, text, page }) => `${'  '.repeat(level - 1)}${pageLabel(page)}${text}`);
            return { text: [size, ...(lines.length ? lines : ['No headings found.'])].join('\n') };
        },
    }),
    defineTool({
        name: 'convert_image',
        command: 'image',
        title: 'Resize or convert an image',
        description:
            'Resize, convert or compress an image, and leave out its location and camera details. A smaller image costs an assistant fewer tokens to look at. Needs the sharp package.',
        example: 'image photo.jpg --width 1200 --format webp',
        needs: 'sharp',
        group: 'Images and audio',
        schema: z.object({
            input: input.describe('Path of a JPEG, PNG, WebP, AVIF, GIF, TIFF or SVG image'),
            output: z
                .string()
                .min(1)
                .optional()
                .describe('Path for the new image. By default it goes next to the input'),
            format: z.enum(['jpeg', 'png', 'webp', 'avif']).optional().describe('Leave out to keep the format'),
            width: z.number().int().min(1).optional().describe('Largest width in pixels. Images are not enlarged'),
            height: z.number().int().min(1).optional().describe('Largest height in pixels'),
            quality: z.number().int().min(1).max(100).optional().describe('1 to 100. Leave out for a good balance'),
        }),
        async run({ input: path, output, ...options }, files) {
            const source = await files.read(path);
            const { data, format, width, height } = await convertImage(source, options);
            const extension = format === 'jpeg' ? 'jpg' : format;
            const saved = await files.write(output ?? beside(path, 'converted', extension), data);
            const kilobytes = (bytes: number) => `${Math.ceil(bytes / 1024).toLocaleString('en')} KB`;
            return {
                text: `Saved ${saved}\n${width} x ${height} pixels, ${kilobytes(data.length)} (was ${kilobytes(source.length)})`,
            };
        },
    }),
    defineTool({
        name: 'remove_background',
        command: 'cutout',
        title: 'Remove the background of a photo',
        description:
            'Cut out the subject of a photo and save it as a PNG, on a transparent or coloured background. Needs the @huggingface/transformers package, and downloads its model the first time. If that takes too long, try again: the download goes on.',
        example: 'cutout product.jpg --color "#ffffff"',
        needs: '@huggingface/transformers',
        group: 'Images and audio',
        schema: z.object({
            input: input.describe('Path of the photo'),
            output: z.string().min(1).optional().describe('Path for the PNG. By default it goes next to the input'),
            color: z.string().optional().describe('Colour to put behind it, such as "#ffffff". Leave out for none'),
            model: z
                .enum(['accurate', 'fast'])
                .default('accurate')
                .describe('Accurate downloads 115 MB and needs about 5 GB of memory, fast downloads 44 MB'),
        }),
        async run({ input: path, output, color, model }, files) {
            const data = await removeBackground(await files.read(path), { color, model });
            return { text: `Saved ${await files.write(output ?? beside(path, 'cutout', 'png'), data)}` };
        },
    }),
    defineTool({
        name: 'transcribe_audio',
        command: 'transcribe',
        title: 'Transcribe audio or video',
        description:
            'Write down what is said in a recording, as text or subtitles. Needs ffmpeg and the @huggingface/transformers package, and downloads a model the first time.',
        example: 'transcribe meeting.mp3 --language id -o meeting.txt',
        needs: '@huggingface/transformers',
        group: 'Images and audio',
        schema: z.object({
            input: input.describe('Path of the audio or video file'),
            language: z
                .string()
                .regex(/^[a-z]{2,3}$/, 'Give a language code such as en')
                .default('en')
                .describe('Code of the spoken language, such as id for Indonesian'),
            model: z
                .enum(['fast', 'accurate'])
                .default('fast')
                .describe('The accurate model is slower and a download about three times larger'),
            format: z.enum(['text', 'srt', 'vtt']).default('text').describe('Plain text, or subtitles with times'),
            output: textFields.output,
        }),
        async run({ input: path, language, model, format, output }, files) {
            const { text, chunks } = await transcribeAudio(await files.read(path), { language, model });
            if (!text) return { text: 'No speech was found.' };
            const result = { text, srt: toSrt(chunks), vtt: toVtt(chunks) }[format];
            return answer({ output }, files, result);
        },
    }),
    defineTool({
        name: 'merge_pdf',
        command: 'merge',
        title: 'Merge PDF',
        description: 'Join PDF files into one, in the order given. Links inside each file keep working.',
        example: 'merge cover.pdf report.pdf -o full.pdf',
        group: 'PDF',
        schema: z.object({
            inputs: z.array(z.string().min(1)).min(2, 'Give at least two PDFs').describe('Paths of the PDFs, in order'),
            output: newPdf,
            page_size: z
                .enum(['a4', 'letter', 'legal'])
                .optional()
                .describe('Fit every page onto this sheet. Leave out to keep each page as it is'),
        }),
        async run({ inputs, output, page_size }, files) {
            const pdfs: PdfInput[] = [];
            for (const path of inputs) pdfs.push(await readNamed(files, path));
            return savePdf(
                files,
                output ?? beside(inputs[0], 'merged'),
                await mergePdfs(pdfs, { pageSize: page_size }),
            );
        },
    }),
    defineTool({
        name: 'split_pdf',
        command: 'split',
        title: 'Split PDF',
        description: 'Split a PDF by page ranges, into single pages, or into files below a size limit.',
        example: 'split report.pdf --pages "1-3, 4-"',
        group: 'PDF',
        schema: z.object({
            input,
            pages: z.string().optional().describe('Ranges such as "1-3, 5, 8-", one new file for each'),
            mode: z
                .enum(['ranges', 'pages', 'merged'])
                .default('ranges')
                .describe('One file per range, one per page, or all chosen pages in a single file'),
            max_size_mb: z
                .number()
                .positive()
                .optional()
                .describe('Split by size, with files no larger than this many MB, in place of pages'),
            output_folder: z.string().min(1).optional().describe('Existing folder for the new files'),
        }),
        async run({ input: path, pages: ranges, mode, max_size_mb, output_folder }, files) {
            if (ranges !== undefined && max_size_mb !== undefined)
                throw new Error('Split by pages or by size, not both.');
            const parts = await splitPdf(
                await readNamed(files, path),
                max_size_mb === undefined
                    ? { pages: ranges ?? '1-', output: ranges === undefined ? 'pages' : mode }
                    : { maxBytes: max_size_mb * 1024 * 1024 },
            );
            const saved: string[] = [];
            for (const { label, data } of parts) {
                const target = join(output_folder ?? dirname(path), `${stem(path)}-${label}.pdf`);
                saved.push(await files.write(target, data));
            }
            return { text: `Saved ${saved.length} ${saved.length === 1 ? 'file' : 'files'}:\n${saved.join('\n')}` };
        },
    }),
    defineTool({
        name: 'rotate_pdf',
        command: 'rotate',
        title: 'Rotate PDF pages',
        description: 'Turn all or some pages of a PDF clockwise.',
        example: 'rotate scan.pdf --degrees 90 --pages 2-4',
        group: 'PDF',
        schema: z.object({
            input,
            degrees: z.literal([90, 180, 270]).describe('How far to turn, clockwise'),
            pages,
            output: newPdf,
        }),
        async run({ input: path, output, ...options }, files) {
            const turned = await rotatePdf(await readNamed(files, path), options);
            return savePdf(files, output ?? beside(path, 'rotated'), turned);
        },
    }),
    defineTool({
        name: 'watermark_pdf',
        command: 'watermark',
        title: 'Watermark PDF',
        description: 'Draw a text watermark on the pages of a PDF. Latin letters only.',
        example: 'watermark offer.pdf --text DRAFT --layout tile',
        group: 'PDF',
        schema: z.object({
            input,
            text: z.string().min(1).describe('The watermark text'),
            pages,
            size: z.number().min(4).max(400).default(60).describe('Font size in points'),
            color: z.string().default('#b83a2b').describe('Hex colour'),
            opacity: z.number().min(0.01).max(1).default(0.25).describe('From 0.01 to 1'),
            rotation: z.number().min(-360).max(360).default(-45).describe('Degrees, clockwise'),
            layout: z
                .enum(['single', 'tile'])
                .default('single')
                .describe('One in the middle, or repeated over the page'),
            behind: z.boolean().default(false).describe('Draw under the page content'),
            output: newPdf,
        }),
        async run({ input: path, output, ...options }, files) {
            const marked = await watermarkPdf(await readNamed(files, path), options);
            return savePdf(files, output ?? beside(path, 'watermarked'), marked);
        },
    }),
    defineTool({
        name: 'number_pdf_pages',
        command: 'number',
        title: 'Number PDF pages',
        description: 'Print page numbers on a PDF and store them as its page labels.',
        example: 'number thesis.pdf --template "Page {n} of {total}" --pages 2-',
        group: 'PDF',
        schema: z.object({
            input,
            template: z
                .string()
                .min(1)
                .default('{n}')
                .describe('Text for each page, with {n}, {total}, {file} and {date}'),
            position: z
                .enum(['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'])
                .default('bottom-center')
                .describe('Where the number goes'),
            start: z.number().int().min(0).default(1).describe('The number on the first numbered page'),
            pages,
            size: z.number().min(4).max(100).default(11).describe('Font size in points'),
            output: newPdf,
        }),
        async run({ input: path, output, ...options }, files) {
            const numbered = await numberPdfPages(await readNamed(files, path), options);
            return savePdf(files, output ?? beside(path, 'numbered'), numbered);
        },
    }),
    defineTool({
        name: 'read_pdf_metadata',
        command: 'metadata',
        title: 'Read PDF metadata',
        description: 'Show the title, author, dates and other properties stored in a PDF, and whether it is signed.',
        example: 'metadata contract.pdf',
        group: 'PDF',
        readOnly: true,
        schema: z.object({ input }),
        async run({ input: path }, files) {
            return { text: JSON.stringify(await readPdfMetadata(await readNamed(files, path)), null, 2) };
        },
    }),
    defineTool({
        name: 'remove_pdf_metadata',
        command: 'clean',
        title: 'Remove PDF metadata',
        description:
            'Remove the author, dates, XMP and leftovers of earlier versions from a PDF. A signed PDF loses its valid signature.',
        example: 'clean contract.pdf -o contract-clean.pdf',
        group: 'PDF',
        schema: z.object({ input, output: newPdf }),
        async run({ input: path, output }, files) {
            const cleaned = await removePdfMetadata(await readNamed(files, path));
            return savePdf(files, output ?? beside(path, 'clean'), cleaned);
        },
    }),
    defineTool({
        name: 'redact_personal_data',
        command: 'redact',
        title: 'Remove personal data from text',
        description:
            'Replace emails, phone numbers, card numbers, IBANs and Indonesian NIK and NPWP numbers in a text file with labels such as [EMAIL]. ' +
            'Names of people are only looked for with names set, and addresses never, so list what must go in terms. With input and output set, the text itself never enters the conversation.',
        example: 'redact chat.txt --terms "Budi Santoso" -o chat-clean.txt',
        group: 'Text and data',
        schema: z.object({
            ...textFields,
            terms: z.array(z.string().min(1)).default([]).describe('Your own words to replace as well'),
            names: z
                .boolean()
                .default(false)
                .describe(
                    'Also look for names of people. It misses some. Needs the @huggingface/transformers package and a model download',
                ),
        }),
        async run({ terms, names, ...args }, files) {
            const original = await readText(args, files);
            const found = names ? await findNames(original) : [];
            const { text, counts } = redactPersonalData(original, { terms, names: found });
            const replaced = countLabels(counts);
            return answer(
                args,
                files,
                text,
                replaced.length ? `Replaced: ${replaced.join(', ')}` : 'Found nothing to replace.',
            );
        },
    }),
    defineTool({
        name: 'json_to_csv',
        command: 'json-to-csv',
        title: 'JSON to CSV',
        description: 'Turn a JSON array of objects into CSV. Nested objects get a column per value.',
        example: 'json-to-csv orders.json -o orders.csv',
        group: 'Text and data',
        schema: z.object({
            ...textFields,
            delimiter: z.enum([',', ';', '|']).default(',').describe('Character between columns'),
        }),
        async run({ delimiter, ...args }, files) {
            return answer(args, files, jsonToCsv(await readText(args, files), { delimiter }));
        },
    }),
    defineTool({
        name: 'format_json',
        command: 'json',
        title: 'Format JSON',
        description: 'Format, sort or minify JSON. Very long numbers keep every digit.',
        example: 'json data.json --sort-keys',
        group: 'Text and data',
        schema: z.object({
            ...textFields,
            indent: z.number().int().min(0).max(8).default(2).describe('Spaces per level. 0 minifies'),
            sort_keys: z.boolean().default(false).describe('Sort the keys of every object'),
        }),
        async run({ indent, sort_keys, ...args }, files) {
            return answer(args, files, formatJson(await readText(args, files), { indent, sortKeys: sort_keys }));
        },
    }),
    defineTool({
        name: 'format_sql',
        command: 'sql',
        title: 'Format SQL',
        description: 'Format SQL for one of 16 dialects.',
        example: 'sql query.sql --dialect postgresql',
        group: 'Text and data',
        schema: z.object({
            ...textFields,
            dialect: z
                .enum([
                    'sql',
                    'bigquery',
                    'clickhouse',
                    'db2',
                    'duckdb',
                    'hive',
                    'mariadb',
                    'mysql',
                    'plsql',
                    'postgresql',
                    'redshift',
                    'snowflake',
                    'spark',
                    'sqlite',
                    'transactsql',
                    'trino',
                ])
                .default('sql')
                .describe('The database the SQL is for'),
            keyword_case: z.enum(['upper', 'lower', 'preserve']).default('upper').describe('Letter case of keywords'),
        }),
        async run({ dialect, keyword_case, ...args }, files) {
            return answer(args, files, formatSql(await readText(args, files), { dialect, keywordCase: keyword_case }));
        },
    }),
    defineTool({
        name: 'convert_yaml',
        command: 'yaml',
        title: 'Check and convert YAML',
        description: 'Check and format YAML, or convert between YAML and JSON. Errors name the line and column.',
        example: 'yaml compose.yml --mode yaml-to-json',
        group: 'Text and data',
        schema: z.object({
            ...textFields,
            mode: z.enum(['format', 'yaml-to-json', 'json-to-yaml']).default('format').describe('What to do'),
        }),
        async run({ mode, ...args }, files) {
            const { output, warnings } = YAML_MODES[mode](await readText(args, files));
            return answer(args, files, output, warnings.join(' ') || undefined);
        },
    }),
    defineTool({
        name: 'hash_file',
        command: 'hash',
        title: 'Hash a file or text',
        description: 'Compute a checksum of a file or text, and compare it with an expected one.',
        example: 'hash download.iso --expected 9f86d081…',
        group: 'Text and data',
        readOnly: true,
        schema: z.object({
            input: textFields.input,
            text: textFields.text,
            algorithm: z
                .enum(['SHA256', 'SHA512', 'SHA384', 'SHA224', 'SHA3_256', 'SHA1', 'MD5', 'RIPEMD160'])
                .default('SHA256')
                .describe('SHA1 and MD5 are for old checksums, not for security'),
            expected: z.string().optional().describe('Fail when the checksum is not this one'),
        }),
        async run({ input: path, text, algorithm, expected }, files) {
            if ((path === undefined) === (text === undefined)) throw new Error('Give a file or some text to hash.');
            const digest = await hash(path === undefined ? (text ?? '') : await files.read(path), algorithm);
            if (expected !== undefined && expected.trim().toLowerCase() !== digest) {
                throw new Error(`The ${algorithm} checksum does not match. It is ${digest}`);
            }
            return { text: digest, note: expected === undefined ? undefined : 'The checksum matches.' };
        },
    }),
];
