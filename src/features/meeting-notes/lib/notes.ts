import type { Segment } from '../types';

const CHUNK_CHARS = 3000;

const HEADINGS: Record<string, [string, string, string, string]> = {
    id: ['Ringkasan', 'Topik', 'Keputusan', 'Tugas'],
    en: ['Summary', 'Topics', 'Decisions', 'Action items'],
};

export interface NotesLanguage {
    code: string;
    name: string;
}

export function transcriptLines(segments: Segment[], names: Record<string, string>): string[] {
    return segments.filter((s) => s.text).map((s) => `${names[s.speaker] ?? s.speaker}: ${s.text}`);
}

/** Groups lines into pieces small enough for a small model to read at once. */
export function chunkLines(lines: string[], size = CHUNK_CHARS): string[] {
    const chunks: string[] = [];
    let current = '';
    for (const line of lines) {
        if (current && current.length + line.length > size) {
            chunks.push(current);
            current = '';
        }
        current += `${line}\n`;
    }
    if (current) chunks.push(current);
    return chunks;
}

export function pointsPrompt(chunk: string, language: NotesLanguage): string {
    if (language.code === 'id') {
        return `Ini potongan transkrip rapat, mungkin ada kata yang salah dengar. Tulis poin penting, keputusan, dan tugas (beserta siapa) sebagai butir pendek diawali "- ". Hanya pakai isi transkrip.\n\n${chunk}`;
    }
    return `Below is part of a meeting transcript. It may contain recognition mistakes. Write the important points, decisions and tasks (with who does them) as short "- " bullets in ${language.name}. Use only what the transcript says.\n\n${chunk}`;
}

// No placeholder lines: small models copy them into the answer.
export function notesPrompt(source: string, language: NotesLanguage): string {
    const [summary, topics, decisions, tasks] = HEADINGS[language.code] ?? HEADINGS.en;
    const headings = `## ${summary}\n## ${topics}\n## ${decisions}\n## ${tasks}`;
    if (language.code === 'id') {
        return `Buat notulen rapat dalam Bahasa Indonesia dari teks di bawah. Teks mungkin mengandung kata yang salah dengar. Hanya pakai isinya, jangan mengarang nama atau angka.

Gunakan tepat empat judul ini, berurutan:
${headings}

Di bawah ${summary} tulis dua atau tiga kalimat. Di bawah ${topics}, ${decisions}, dan ${tasks} tulis butir diawali "- ". Keputusan dan tugas hanya yang benar-benar diucapkan di teks: jangan menambah jabatan, orang, atau tenggat. Setiap tugas menyebut siapa mengerjakan apa dan kapan, bila disebut. Bila tidak ada, tulis "- Tidak disebutkan".

Teks:
${source}`;
    }
    return `Write meeting notes in ${language.name} from the text below, which may contain recognition mistakes. Use only what it says, never invent names or numbers.

Use exactly these four headings, in this order:
${headings}

Under ${summary} write two or three sentences. Under ${topics}, ${decisions} and ${tasks} write bullets starting with "- ". List only decisions and tasks that the text really states: add no roles, people or deadlines of your own. Each task says who does what, and by when if it was said. If there is none, write "- None mentioned".

Text:
${source}`;
}

export interface OutlineNode {
    text: string;
    children: OutlineNode[];
}

/** Reads Markdown headings and nested bullets into a tree under `title`. */
export function parseOutline(markdown: string, title: string): OutlineNode {
    const root: OutlineNode = { text: title, children: [] };
    let stack: { depth: number; node: OutlineNode }[] = [{ depth: 0, node: root }];
    let headingDepth = 0;
    for (const line of markdown.split('\n')) {
        // Small models often write a heading as a line of bold text.
        const heading = /^(#{1,6})\s+(.*)/.exec(line) ?? /^(\*\*)([^*]+)\*\*:?\s*$/.exec(line);
        const bullet = /^(\s*)(?:[-*•]|\d+[.)])\s+(.*)/.exec(line);
        let depth: number;
        let text: string;
        if (heading) {
            depth = 1;
            headingDepth = 1;
            text = heading[2];
        } else if (bullet) {
            depth = headingDepth + 1 + Math.floor(bullet[1].replace(/\t/g, '  ').length / 2);
            text = bullet[2];
        } else {
            depth = headingDepth + 1;
            text = line;
        }
        text = text
            .replace(/\*\*|__|`/g, '')
            .replace(/\*([^*]+)\*/g, '$1')
            .trim();
        if (!text) continue;
        const node: OutlineNode = { text, children: [] };
        stack = stack.filter((entry) => entry.depth < depth);
        stack[stack.length - 1].node.children.push(node);
        stack.push({ depth, node });
    }
    return root;
}

const words = (text: string) => new Set(text.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []);

/** The sentence that shares the most words with a note, to jump to where it was said. */
export function findSource(text: string, segments: Segment[]): Segment | null {
    const wanted = words(text);
    let best: Segment | null = null;
    let score = 1;
    for (const segment of segments) {
        let shared = 0;
        for (const word of words(segment.text)) if (wanted.has(word)) shared++;
        if (shared > score) {
            score = shared;
            best = segment;
        }
    }
    return best;
}

/** A reply without the model's own reasoning, also while that reasoning is still being written. */
export function visibleReply(text: string): string {
    return (
        text
            .replace(/<think>[\s\S]*?(<\/think>|$)/g, '')
            // Small models sometimes start a bullet twice.
            .replace(/^(\s*)(?:- ){2,}/gm, '$1- ')
            // and add "none" under a list that has items.
            .replace(/^(- (?!Tidak disebutkan|None mentioned).*)\n- (?:Tidak disebutkan|None mentioned)\.?$/gm, '$1')
            .trimStart()
    );
}
