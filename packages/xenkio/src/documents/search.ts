/** Long enough to hold an answer with its context, short enough to read several. */
const PASSAGE_LENGTH = 900;
const PAGE_MARK = /^<!-- (?:page|slide) (\d+) -->$/;
const HEADING = /^(#{1,6}) (.+)$/;

export interface Passage {
    text: string;
    page?: number;
    heading?: string;
}

export interface Heading {
    level: number;
    text: string;
    page?: number;
}

/** Follows Markdown line by line and tells which code fence, if any, is open after each line. */
function fenceTracker(): (line: string) => string | undefined {
    let open: string | undefined;
    return (line) => {
        const [, before, ticks, after] = /^((?:[\s>]|[-*] |\d+\. )*)(`{3,})([^`]*)$/.exec(line) ?? [];
        if (!ticks) return open;
        // Inside a list or quote, later lines line up with the text after the marker.
        if (!open) open = before.replace(/[^\s>]/g, ' ') + ticks;
        else if (ticks.length >= open.replace(/[\s>]/g, '').length && !after.trim()) open = undefined;
        return open;
    };
}

/** The parts of a document between empty lines. A code block is one part, whatever it holds. */
function blocksIn(markdown: string): string[] {
    const track = fenceTracker();
    const blocks: string[][] = [[]];
    for (const line of markdown.split('\n')) {
        const isCode = track(line) !== undefined;
        if (line === '' && !isCode) blocks.push([]);
        else blocks[blocks.length - 1].push(line);
    }
    return blocks.filter((lines) => lines.length > 0).map((lines) => lines.join('\n'));
}

/** Splits a long table into tables with the same header, and long text between lines or words. Split code keeps its fences. */
function pieces(block: string): string[] {
    if (block.length <= PASSAGE_LENGTH * 1.5) return [block];
    const lines = block.split('\n');
    const header = lines[1]?.startsWith('|---') ? lines.splice(0, 2) : [];
    // Every part repeats the header or fence, so with a huge one the parts would add up to far more than the block.
    if (header.join('').length > PASSAGE_LENGTH) return [block];
    const track = fenceTracker();
    let fence: string | undefined;
    const parts: string[][] = [];
    let length = Infinity;
    for (const line of lines) {
        const next = track(line);
        if (next && next.length > PASSAGE_LENGTH) return [block];
        // A line that opens or closes a fence only works whole.
        const isSplit = line.length > PASSAGE_LENGTH && next === fence;
        const units = isSplit ? (line.match(/.{1,900}(?:\s|$)|.{900}/gs) ?? []) : [line];
        // Code in a list or quote needs the same start on every line, or it would end there.
        const start = fence?.replace(/`+$/, '') ?? '';
        for (const [index, unit] of units.entries()) {
            if (length + unit.length > PASSAGE_LENGTH) {
                if (fence) parts[parts.length - 1].push(fence);
                parts.push(fence ? [fence] : [...header]);
                length = 0;
            }
            parts[parts.length - 1].push(index ? start + unit : unit);
            length += unit.length;
        }
        fence = next;
    }
    return parts.map((part) => part.join('\n'));
}

/** Passages of a Markdown document. One never crosses a page or a heading, so both are certain. */
export function toPassages(markdown: string): Passage[] {
    const passages: Passage[] = [];
    let page: number | undefined;
    let heading: string | undefined;
    let open: Passage | undefined;
    for (const block of blocksIn(markdown)) {
        const mark = PAGE_MARK.exec(block);
        const title = HEADING.exec(block);
        if (mark) page = Number(mark[1]);
        if (title) heading = title[2];
        if (mark || title) open = undefined;
        // A heading is a passage too: its section may hold only a picture.
        if (mark) continue;
        for (const text of pieces(block)) {
            if (open && open.text.length + text.length <= PASSAGE_LENGTH) {
                open.text += `\n\n${text}`;
            } else {
                open = { text, page, heading };
                passages.push(open);
            }
        }
    }
    return passages;
}

export function headingsOf(markdown: string): Heading[] {
    let page: number | undefined;
    return blocksIn(markdown).flatMap((block) => {
        const mark = PAGE_MARK.exec(block);
        if (mark) page = Number(mark[1]);
        const title = HEADING.exec(block);
        return title ? [{ level: title[1].length, text: title[2], page }] : [];
    });
}

/** Words, with each Chinese or Japanese character on its own since those are written without spaces. */
const wordsOf = (text: string) =>
    text.toLowerCase().match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|[\p{L}\p{N}]+/gu) ?? [];

/** The passages that fit the query best, by the BM25 formula: rare words count more, repeats count less. */
export function findPassages(passages: Passage[], query: string, limit: number): Passage[] {
    const terms = [...new Set(wordsOf(query))];
    if (terms.length === 0) throw new Error('Give some words to look for.');
    const counted = passages.map((passage) => {
        const words = wordsOf(`${passage.heading ?? ''} ${passage.text}`);
        // "invoice" also finds "invoices".
        const hits = terms.map(
            (term) => words.filter((word) => word === term || (term.length > 3 && word.startsWith(term))).length,
        );
        return { passage, hits, length: words.length };
    });
    const average = counted.reduce((sum, { length }) => sum + length, 0) / Math.max(counted.length, 1);
    const weights = terms.map((_, index) => {
        const holding = counted.filter(({ hits }) => hits[index] > 0).length;
        return Math.log(1 + (counted.length - holding + 0.5) / (holding + 0.5));
    });
    return counted
        .map(({ passage, hits, length }) => ({
            passage,
            score: hits.reduce(
                (sum, count, index) =>
                    sum + (weights[index] * count * 2.2) / (count + 1.2 * (0.25 + (0.75 * length) / average)),
                0,
            ),
        }))
        .filter(({ score }) => score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(({ passage }) => passage);
}
