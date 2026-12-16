import { describe, expect, it } from 'vitest';
import { markPageFields, PAGE_MARK, PAGES_MARK } from './page-fields';

describe('markPageFields', () => {
    it('marks both field forms and leaves other text alone', () => {
        const complex =
            '<w:t>Page </w:t><w:fldChar w:fldCharType="begin"/><w:instrText> PAGE </w:instrText>' +
            '<w:fldChar w:fldCharType="separate"/><w:t>1</w:t><w:t>2</w:t><w:fldChar w:fldCharType="end"/>';
        const simple = '<w:fldSimple w:instr=" NUMPAGES "><w:r><w:t>9</w:t></w:r></w:fldSimple>';
        expect(markPageFields(complex + simple)).toBe(
            complex.replace('>1<', `>${PAGE_MARK}<`).replace('>2<', '><') + simple.replace('>9<', `>${PAGES_MARK}<`),
        );
    });
});
