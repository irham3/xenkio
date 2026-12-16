/** Stand-ins for the page number and page count, filled in once the document is paginated. */
export const PAGE_MARK = '\uE000';
export const PAGES_MARK = '\uE001';

const SIMPLE = /(<w:fldSimple\b[^>]*w:instr="\s*(PAGE|NUMPAGES)\b[^"]*"[^>]*>)([\s\S]*?)(<\/w:fldSimple>)/g;
const COMPLEX =
    /(<w:instrText\b[^>]*>\s*(PAGE|NUMPAGES)\b[^<]*<\/w:instrText>[\s\S]*?w:fldCharType="separate"[\s\S]*?)(<w:t\b[\s\S]*?)(w:fldCharType="end")/g;

/** Replaces the number Word last saved in a PAGE or NUMPAGES field with a stand-in. */
export function markPageFields(xml: string): string {
    const mark = (_: string, before: string, field: string, result: string, after: string) => {
        let value = field === 'PAGE' ? PAGE_MARK : PAGES_MARK;
        const marked = result.replace(/(<w:t\b[^>]*>)[^<]*(<\/w:t>)/g, (__, open: string, close: string) => {
            const text = open + value + close;
            value = '';
            return text;
        });
        return before + marked + after;
    };
    return xml.replace(SIMPLE, mark).replace(COMPLEX, mark);
}
