import JSZip from 'jszip';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { expect, test } from 'vitest';
import { utils, write } from 'xlsx';
import { documentToMarkdown, outlineDocument, searchDocument } from './documents';

async function makeReport(): Promise<Uint8Array> {
    const document = await PDFDocument.create();
    const font = await document.embedFont(StandardFonts.Helvetica);
    const bold = await document.embedFont(StandardFonts.HelveticaBold);
    for (let number = 1; number <= 3; number++) {
        const page = document.addPage([600, 800]);
        page.drawText('Acme yearly report', { x: 50, y: 770, size: 9, font });
        page.drawText(`Page ${number} of 3`, { x: 280, y: 20, size: 9, font });
        page.drawText(`Chapter ${number}`, { x: 50, y: 700, size: 20, font });
        page.drawText('Background', { x: 50, y: 670, size: 11, font: bold });
        page.drawText('This paragraph starts on one line and is long enough to be contin-', {
            x: 50,
            y: 650,
            size: 11,
            font,
        });
        page.drawText(number === 2 ? 'ued with the refund policy.' : 'ued on the next.', {
            x: 50,
            y: 636,
            size: 11,
            font,
        });
        [
            ['Product', 'Sold'],
            ['Rice', '12'],
            ['Sugar', '7'],
        ].forEach(([name, sold], row) => {
            page.drawText(name, { x: 50, y: 560 - row * 20, size: 11, font });
            page.drawText(sold, { x: 300, y: 560 - row * 20, size: 11, font });
        });
    }
    return document.save();
}

async function zipped(files: Record<string, string>): Promise<Uint8Array> {
    const zip = new JSZip();
    for (const [path, content] of Object.entries(files)) zip.file(path, content);
    return zip.generateAsync({ type: 'uint8array' });
}

test('reads a PDF as Markdown without its running lines', async () => {
    const { markdown, pageCount } = await documentToMarkdown(await makeReport(), { pages: '2' });
    expect(pageCount).toBe(3);
    expect(markdown).toBe(
        [
            '<!-- page 2 -->',
            'Acme yearly report',
            '# Chapter 2',
            '## Background',
            'This paragraph starts on one line and is long enough to be continued with the refund policy.',
            '| Product | Sold |\n|---|---|\n| Rice | 12 |\n| Sugar | 7 |',
        ].join('\n\n'),
    );
    expect((await documentToMarkdown(await makeReport())).markdown).not.toMatch(/Acme|Page \d/);
});

test('reads the columns of a page one after the other', async () => {
    const document = await PDFDocument.create();
    const page = document.addPage([600, 800]);
    for (let line = 0; line < 12; line++) {
        page.drawText(`left column text of line ${line} here`, { x: 50, y: 700 - line * 14, size: 11 });
        page.drawText(`right column text of line ${line} here`, { x: 320, y: 700 - line * 14, size: 11 });
    }
    const { markdown } = await documentToMarkdown(await document.save());
    expect(markdown.indexOf('left column text of line 11')).toBeLessThan(
        markdown.indexOf('right column text of line 0'),
    );
});

test('finds a passage and its page, and lists the headings', async () => {
    const report = await makeReport();
    const [first] = await searchDocument(report, 'refund', { limit: 1 });
    expect(first).toMatchObject({ page: 2, heading: 'Background' });
    const { headings } = await outlineDocument(report);
    expect(headings[2]).toEqual({ level: 1, text: 'Chapter 2', page: 2 });
});

test('reads Word, Excel, PowerPoint, HTML and CSV', async () => {
    const word = await zipped({
        '[Content_Types].xml':
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
        '_rels/.rels':
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
        'word/document.xml':
            '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Plan</w:t></w:r></w:p><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Now</w:t></w:r></w:p></w:body></w:document>',
        'word/styles.xml':
            '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/></w:style></w:styles>',
    });
    expect((await documentToMarkdown(word)).markdown).toBe('# Plan\n\n**Now**');

    const book = utils.book_new();
    utils.book_append_sheet(
        book,
        utils.aoa_to_sheet([
            ['Code', 'Name'],
            ['007', 'a|b'],
        ]),
        'Stock',
    );
    const sheet = new Uint8Array(write(book, { type: 'array' }));
    expect((await documentToMarkdown(sheet)).markdown).toBe('## Stock\n\n| Code | Name |\n|---|---|\n| 007 | a\\|b |');

    const slide = (text: string) =>
        `<p:sld><p:sp><p:nvPr><p:ph type="title"/></p:nvPr><a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:sp></p:sld>`;
    const slides = await zipped({
        'ppt/presentation.xml': '<p:presentation><p:sldId r:id="b"/><p:sldId r:id="a"/></p:presentation>',
        'ppt/_rels/presentation.xml.rels':
            '<Relationships><Relationship Id="a" Target="slides/slide1.xml"/><Relationship Id="b" Target="slides/slide2.xml"/></Relationships>',
        'ppt/slides/slide1.xml': slide('Last'),
        'ppt/slides/slide2.xml': slide('First'),
    });
    expect((await documentToMarkdown(slides)).markdown).toBe(
        '<!-- slide 1 -->\n\n## First\n\n<!-- slide 2 -->\n\n## Last',
    );

    const text = (name: string, content: string) => ({ name, data: new TextEncoder().encode(content) });
    const page = '<html><nav>Menu</nav><h2>Hi</h2><ul><li>One<ol><li>In</li></ol></li></ul><script>x</script></html>';
    expect((await documentToMarkdown(text('a.html', page))).markdown).toBe('## Hi\n\n- One\n  1. In');
    expect((await documentToMarkdown(text('a.csv', 'id\n007'))).markdown).toBe('| id |\n|---|\n| 007 |');
});

test('never lets code out of its fence when a passage ends inside it', async () => {
    const code = `<img src=x>\n\n# not a heading\n${'word '.repeat(150)}\n`.repeat(4);
    const file = new TextEncoder().encode(`<html><ul><li><pre>${code.replaceAll('<', '&lt;')}</pre></li></ul></html>`);
    expect((await outlineDocument(file)).headings).toEqual([]);
    const passages = await searchDocument(file, 'word', { limit: 20 });
    expect(passages.length).toBeGreaterThan(1);
    for (const { text } of passages) expect(text.match(/^(?:- | {2})```$/gm)).toHaveLength(2);

    const long = `${'word '.repeat(400)}\n${'`'.repeat(800)} word`;
    const quote = new TextEncoder().encode(`<html><blockquote><pre>${long}</pre></blockquote></html>`);
    const fence = `> ${'`'.repeat(801)}`;
    for (const { text } of await searchDocument(quote, 'word', { limit: 20 })) {
        const lines = text.split('\n');
        expect(lines.every((line) => line.startsWith('> '))).toBe(true);
        expect(lines.filter((line) => line === fence)).toHaveLength(2);
    }
});

test('does not repeat a huge fence or table header in every passage', async () => {
    const huge = 'x '.repeat(5000);
    const rows = '<tr><td>word</td><td>word</td></tr>'.repeat(5000);
    const table = `<table><tr><td>${huge}</td><td>b</td></tr>${rows}</table>`;
    const code = `<pre>${'`'.repeat(10_000)}\n${'word\n'.repeat(10_000)}</pre>`;
    const file = new TextEncoder().encode(`<html>${table}${code}</html>`);
    const passages = await searchDocument(file, 'word', { limit: 1000 });
    expect(passages.reduce((sum, { text }) => sum + text.length, 0)).toBeLessThan(500_000);
});

test('keeps a hostile document from acting or using up memory', async () => {
    const html =
        '<html><a href=" java\nscript:x">a</a> <a href="data:x">b</a> &lt;img src=x> [c](d) <a href="https://e.co/(f)">g</a>';
    const { markdown } = await documentToMarkdown(new TextEncoder().encode(html));
    expect(markdown).toBe('a b \\<img src=x> [c\\](d) [g](https://e.co/%28f%29)');

    const split =
        '<html><h2>[x]**(javascript:y)</h2><p>\\&lt;img> &lt;<span>img></span> [x]<span></span>(javascript:y) 1 < 2</p>' +
        '<p>``<b>`</b></p><p><code>a[0]</code></p><pre>```\n&lt;img></pre>';
    expect((await documentToMarkdown(new TextEncoder().encode(split))).markdown).toBe(
        [
            '## [x\\]**(javascript:y)',
            '\\\\\\<img> \\<img> [x\\](javascript:y) 1 < 2',
            '\\`\\`**\\`**',
            '`a[0]`',
            '````\n```\n<img>\n````',
        ].join('\n\n'),
    );

    const book = utils.book_new();
    utils.book_append_sheet(book, utils.aoa_to_sheet([['x']]), 'S');
    const zip = await JSZip.loadAsync(write(book, { type: 'array' }));
    const xml = (await zip.file('xl/worksheets/sheet1.xml')?.async('string')) ?? '';
    zip.file('xl/worksheets/sheet1.xml', xml.replace(/ref="[^"]*"/, 'ref="A1:XFD1048576"'));
    const sheet = await zip.generateAsync({ type: 'uint8array' });
    expect((await documentToMarkdown(sheet)).markdown).toBe('## S\n\n| x |\n|---|');

    const document = await PDFDocument.create();
    document.addPage([1e12, 800]).drawText('x', { x: 1e11, y: 400 });
    await expect(documentToMarkdown(await document.save())).rejects.toThrow('impossible size');

    const stray = await PDFDocument.create();
    const page = stray.addPage([600, 800]);
    page.drawText('Seen', { x: 50, y: 400 });
    page.drawText('Far away', { x: 1e9, y: 400 });
    expect((await documentToMarkdown(await stray.save())).markdown).toBe('Seen');
}, 10_000);
