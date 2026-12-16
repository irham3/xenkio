import { describe, expect, it } from 'vitest';
import { formatXml } from './format-xml';
import { readParseError } from './parse-error';

const SOURCE = `<?xml version="1.0"?><!DOCTYPE list [<!ENTITY a "x>y">]><list note="a > b"><!-- kept -->
  <item id='1'><name>Tea &amp; &a;</name><empty/></item><p>Some <b>bold</b> text</p></list>`;

describe('formatXml', () => {
    it('indents elements and leaves entities, quoting and mixed content as written', () => {
        expect(formatXml(SOURCE, '  ')).toBe(
            [
                '<?xml version="1.0"?>',
                '<!DOCTYPE list [<!ENTITY a "x>y">]>',
                '<list note="a > b">',
                '  <!-- kept -->',
                "  <item id='1'>",
                '    <name>Tea &amp; &a;</name>',
                '    <empty/>',
                '  </item>',
                '  <p>Some <b>bold</b> text</p>',
                '</list>',
            ].join('\n'),
        );
    });

    it('minifies without touching text content', () => {
        expect(formatXml('<a>\n  <b>  two  spaces </b>\n  <c> </c>\n</a>', '')).toBe(
            '<a><b>  two  spaces </b><c> </c></a>',
        );
    });
});

describe('readParseError', () => {
    it('finds line and column in Chrome and Firefox wording', () => {
        const chrome = 'This page contains the following errors:error on line 3 at column 7: mismatch\nBelow is';
        const firefox = 'XML Parsing Error: mismatched tag.\nLocation: x\nLine Number 3, Column 7:<a>';
        expect(readParseError(chrome)).toEqual({ line: 3, column: 7, message: 'mismatch' });
        expect(readParseError(firefox)).toEqual({ line: 3, column: 7, message: 'mismatched tag.' });
    });
});
