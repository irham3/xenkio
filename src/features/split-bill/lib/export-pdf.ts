import type { ReceiptRow } from './receipt';

// A4 at 96 dpi, drawn at double resolution for sharp print output.
const PAGE = { width: 794, height: 1123, margin: 56, scale: 2 };

const STYLES = {
    title: { font: '700 28px', color: '#18181B', height: 40, indent: 0 },
    heading: { font: '700 17px', color: '#18181B', height: 30, indent: 0 },
    body: { font: '400 14px', color: '#3F3F46', height: 22, indent: 12 },
    note: { font: '400 12px', color: '#71717A', height: 20, indent: 12 },
    divider: { font: '', color: '#E4E4E7', height: 20, indent: 0 },
};

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
    if (ctx.measureText(text).width <= maxWidth) return text;
    const chars = Array.from(text);
    while (chars.length > 0 && ctx.measureText(`${chars.join('')}…`).width > maxWidth) chars.pop();
    return `${chars.join('')}…`;
}

// Drawing on a canvas lets the browser's own fonts render names in any script,
// which the PDF's built-in fonts cannot.
export async function exportReceiptPdf(rows: ReceiptRow[], filename: string): Promise<void> {
    const { jsPDF } = await import('jspdf');
    const canvas = document.createElement('canvas');
    canvas.width = PAGE.width * PAGE.scale;
    canvas.height = PAGE.height * PAGE.scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available');

    const family = getComputedStyle(document.body).fontFamily;
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    const right = PAGE.width - PAGE.margin;
    let y = PAGE.margin;

    const clearPage = () => {
        ctx.setTransform(PAGE.scale, 0, 0, PAGE.scale, 0, 0);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, PAGE.width, PAGE.height);
        ctx.textBaseline = 'middle';
        y = PAGE.margin;
    };
    const flushPage = () => {
        pdf.addImage(
            canvas.toDataURL('image/jpeg', 0.92),
            'JPEG',
            0,
            0,
            pdf.internal.pageSize.getWidth(),
            pdf.internal.pageSize.getHeight(),
        );
    };

    clearPage();
    for (const row of rows) {
        const style = STYLES[row.kind];
        if (y + style.height > PAGE.height - PAGE.margin) {
            flushPage();
            pdf.addPage();
            clearPage();
        }
        const middle = y + style.height / 2;
        ctx.fillStyle = style.color;
        if (row.kind === 'divider') {
            ctx.fillRect(PAGE.margin, middle, right - PAGE.margin, 1);
        } else {
            ctx.font = `${style.font} ${family}`;
            const left = PAGE.margin + style.indent;
            const value = row.value ? fitText(ctx, row.value, (right - left) * 0.65) : '';
            const valueWidth = value ? ctx.measureText(value).width + 24 : 0;
            ctx.textAlign = 'left';
            ctx.fillText(fitText(ctx, row.label, right - left - valueWidth), left, middle);
            ctx.textAlign = 'right';
            ctx.fillText(value, right, middle);
        }
        y += style.height;
    }
    flushPage();
    pdf.save(filename);
}
