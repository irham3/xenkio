import jsPDF from 'jspdf';
import { InvoiceData, InvoiceTotals, InvoiceColors, TEMPLATE_OPTIONS } from '../types';
import { formatCurrency, formatUnitPrice, formatDisplayDate, calculateItemTotal } from './invoice-utils';
import { loadImage } from '@/lib/downscale-image';

const MARGIN = 15;
const FOOTER_HEIGHT = 24;
const LINE = 4;
const CANVAS_PX_PER_MM = 12;
// Characters the built-in PDF fonts can encode (Windows-1252).
const PDF_FONT_TEXT = /^[\x20-\x7E\xA0-\xFF€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/;

interface TextStyle {
    size: number;
    color: string;
    bold?: boolean;
    align?: 'left' | 'center' | 'right';
}

const HEADER_STYLES = {
    band: { top: 8, logo: [25, 15], title: 22, name: 11, detail: 8 },
    accent: { top: 15, logo: [20, 14], title: 18, name: 10, detail: 8 },
    minimal: { top: 15, logo: [18, 12], title: 16, name: 9, detail: 7 },
};

function ptToMm(points: number): number {
    return (points * 25.4) / 72;
}

/**
 * Text helpers. The built-in PDF fonts cover Latin text only, so anything else
 * (₹, ₩, Cyrillic, Arabic, CJK, ...) is drawn with the system fonts on a canvas
 * and embedded as an image.
 */
function createWriter(doc: jsPDF) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not available');

    // macOS viewers give the built-in font's euro sign too little room, so digits overlap it without a space.
    const clean = (text: string) => text.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/€(?=\d)/g, '€ ');
    const canvasFont = (px: number, bold?: boolean) => `${bold ? 'bold ' : ''}${px}px sans-serif`;
    const setFont = ({ size, bold }: TextStyle) => {
        doc.setFont('helvetica', bold ? 'bold' : 'normal');
        doc.setFontSize(size);
    };

    const measure = (text: string, style: TextStyle): number => {
        if (PDF_FONT_TEXT.test(text)) {
            setFont(style);
            return doc.getTextWidth(text);
        }
        context.font = canvasFont(100, style.bold);
        return (context.measureText(text).width / 100) * ptToMm(style.size);
    };

    const drawAsImage = (text: string, x: number, y: number, style: TextStyle) => {
        const px = ptToMm(style.size) * CANVAS_PX_PER_MM;
        context.font = canvasFont(px, style.bold);
        canvas.width = Math.ceil(context.measureText(text).width) + 2;
        canvas.height = Math.ceil(px * 1.5);
        // Resizing a canvas resets its state.
        context.font = canvasFont(px, style.bold);
        context.fillStyle = style.color;
        context.fillText(text, 0, px * 1.1);

        const width = canvas.width / CANVAS_PX_PER_MM;
        const shift = style.align === 'right' ? width : style.align === 'center' ? width / 2 : 0;
        doc.addImage(
            canvas.toDataURL('image/png'),
            'PNG',
            x - shift,
            y - (px * 1.1) / CANVAS_PX_PER_MM,
            width,
            canvas.height / CANVAS_PX_PER_MM,
            undefined,
            'FAST',
        );
    };

    /** Draws one line at baseline y, shrinking it if it is wider than maxWidth. */
    const draw = (raw: string, x: number, y: number, style: TextStyle, maxWidth?: number) => {
        const text = clean(raw);
        if (!text) return;
        const width = maxWidth ? measure(text, style) : 0;
        const fitted = maxWidth && width > maxWidth ? { ...style, size: (style.size * maxWidth) / width } : style;
        if (!PDF_FONT_TEXT.test(text)) {
            drawAsImage(text, x, y, fitted);
            return;
        }
        setFont(fitted);
        doc.setTextColor(fitted.color);
        doc.text(text, x, y, { align: fitted.align ?? 'left' });
    };

    /** Splits text into lines no wider than maxWidth, breaking long words if needed. */
    const wrap = (text: string, maxWidth: number, style: TextStyle): string[] => {
        const segmenter = new Intl.Segmenter();
        return text.split(/\r?\n/).flatMap((paragraph) => {
            const lines: string[] = [];
            let line = '';
            for (const word of clean(paragraph).split(' ')) {
                const candidate = line ? `${line} ${word}` : word;
                if (measure(candidate, style) <= maxWidth) {
                    line = candidate;
                    continue;
                }
                if (line) lines.push(line);
                line = '';
                for (const { segment } of segmenter.segment(word)) {
                    if (line && measure(line + segment, style) > maxWidth) {
                        lines.push(line);
                        line = '';
                    }
                    line += segment;
                }
            }
            lines.push(line);
            return lines;
        });
    };

    return { draw, wrap };
}

export async function generateInvoicePDF(
    invoiceData: InvoiceData,
    totals: InvoiceTotals,
    colors: InvoiceColors,
): Promise<void> {
    const { company, client, items, settings, invoiceNumber, issueDate, dueDate, notes } = invoiceData;
    const { currency, template } = settings;

    const headerStyle = TEMPLATE_OPTIONS.find((t) => t.value === template)?.preview.headerStyle ?? 'accent';
    const isBand = headerStyle === 'gradient' || headerStyle === 'full';
    const header = HEADER_STYLES[isBand ? 'band' : headerStyle === 'accent' ? 'accent' : 'minimal'];
    const isDarkTheme = template === 'executive-dark';
    const muted = isDarkTheme ? '#888888' : '#666666';
    const shade = isDarkTheme ? colors.secondary : '#F3F4F6';
    const rule = isDarkTheme ? colors.secondary : '#E5E7EB';
    // The dark theme's primary color is nearly black, unreadable on its background.
    const highlight = isDarkTheme ? colors.accent : colors.primary;

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const { draw, wrap } = createWriter(doc);

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const contentWidth = pageWidth - MARGIN * 2;
    const right = pageWidth - MARGIN;
    const bottom = pageHeight - FOOTER_HEIGHT;
    const body: TextStyle = { size: 8, color: colors.text };
    const label: TextStyle = { size: 7, color: muted, bold: true };

    const fill = (color: string, x: number, y: number, width: number, height: number) => {
        doc.setFillColor(color);
        doc.rect(x, y, width, height, 'F');
    };
    const line = (color: string, width: number, x: number, y: number) => {
        doc.setDrawColor(color);
        doc.setLineWidth(width);
        doc.line(x, y, right, y);
    };
    const paintPage = () => fill(colors.background, 0, 0, pageWidth, pageHeight);

    let y = MARGIN;
    const newPage = () => {
        doc.addPage();
        paintPage();
        y = MARGIN;
    };
    const ensureSpace = (height: number) => {
        if (y + height > bottom) newPage();
    };

    paintPage();

    // Header: logo, title and number on the left, company details on the right
    const companyWidth = contentWidth * 0.45;
    const nameStyle: TextStyle = {
        size: header.name,
        bold: true,
        color: isBand ? '#FFFFFF' : colors.text,
        align: 'right',
    };
    const detailStyle: TextStyle = { ...nameStyle, size: header.detail, bold: false };
    const nameLines = wrap(company.name || 'Your Company', companyWidth, nameStyle);
    const detailLines = [company.address, company.email, company.phone]
        .filter(Boolean)
        .flatMap((text) => wrap(text, companyWidth, detailStyle));
    const companyHeight = nameLines.length * 4.5 + detailLines.length * 3.5 + 3;
    const headerBottom = header.top + Math.max(companyHeight, 18);

    if (isBand) fill(colors.primary, 0, 0, pageWidth, Math.max(40, headerBottom + 4));
    else if (headerStyle === 'accent') fill(colors.primary, 0, 0, pageWidth, 6);

    let titleX = MARGIN;
    if (company.logo) {
        try {
            const image = await loadImage(company.logo);
            const [maxWidth, maxHeight] = header.logo;
            const ratio = Math.min(maxWidth / image.width, maxHeight / image.height);
            doc.addImage(image, 'PNG', MARGIN, header.top, image.width * ratio, image.height * ratio);
            titleX += image.width * ratio + 5;
        } catch (error) {
            throw new Error('The logo could not be added. Remove it or upload it again.', { cause: error });
        }
    }

    const titleColor = isBand ? '#FFFFFF' : highlight;
    draw('INVOICE', titleX, header.top + 7, { size: header.title, bold: true, color: titleColor });
    draw(
        invoiceNumber || 'INV-00000',
        titleX,
        header.top + 13,
        { size: header.detail + 1, color: isBand ? '#FFFFFF' : colors.text },
        right - companyWidth - 5 - titleX,
    );

    let companyY = header.top + 4;
    nameLines.forEach((text) => {
        draw(text, right, companyY, nameStyle);
        companyY += 4.5;
    });
    detailLines.forEach((text) => {
        draw(text, right, companyY, detailStyle);
        companyY += 3.5;
    });

    if (!isBand && headerStyle !== 'accent') line(colors.primary, 0.5, MARGIN, headerBottom);
    y = isBand ? Math.max(40, headerBottom + 4) + 10 : headerBottom + 8;

    // Bill To on the left, dates on the right
    const datesX = right - 50;
    const dates = [
        { title: 'ISSUE DATE', date: issueDate },
        { title: 'DUE DATE', date: dueDate },
    ];
    dates.forEach(({ title, date }, index) => {
        draw(title, datesX, y + index * 11, label);
        draw(formatDisplayDate(date), datesX, y + index * 11 + 4, body);
    });
    const datesBottom = y + 19;

    draw('BILL TO', MARGIN, y, label);
    y += 5;
    const clientWidth = datesX - MARGIN - 8;
    const clientName: TextStyle = { size: 10, bold: true, color: colors.text };
    const clientLines = [
        ...wrap(client.name || 'Client Name', clientWidth, clientName).map((text) => ({ text, style: clientName })),
        ...[client.address, client.email, client.phone ?? '']
            .filter(Boolean)
            .flatMap((text) => wrap(text, clientWidth, body))
            .map((text) => ({ text, style: body })),
    ];
    clientLines.forEach(({ text, style }) => {
        draw(text, MARGIN, y, style);
        y += LINE;
    });
    y = Math.max(y, datesBottom) + 8;

    // Items table
    const descriptionWidth = contentWidth * 0.45;
    const qtyX = MARGIN + contentWidth * 0.51;
    const priceRight = MARGIN + contentWidth * 0.77;
    const numberWidth = contentWidth * 0.2 - 3;
    const amountWidth = contentWidth * 0.23 - 5;

    const drawTableHeader = () => {
        fill(colors.primary, MARGIN, y - 2, contentWidth, 8);
        const style: TextStyle = { size: 7, bold: true, color: '#FFFFFF' };
        draw('DESCRIPTION', MARGIN + 3, y + 3, style);
        draw('QTY', qtyX, y + 3, { ...style, align: 'center' });
        draw('PRICE', priceRight, y + 3, { ...style, align: 'right' });
        draw('AMOUNT', right - 3, y + 3, { ...style, align: 'right' });
        y += 8;
    };
    const newTablePage = () => {
        newPage();
        y += 2;
        drawTableHeader();
    };

    ensureSpace(20);
    drawTableHeader();
    const linesPerPage = Math.floor((bottom - MARGIN - 13) / LINE);

    items.forEach((item, index) => {
        let remaining = wrap(item.description, descriptionWidth - 6, body);
        let first = true;
        while (remaining.length > 0) {
            let available = Math.floor((bottom - y - 3) / LINE);
            // Keep a row together unless it is taller than a whole page.
            if (available < 1 || (remaining.length > available && remaining.length <= linesPerPage)) {
                newTablePage();
                available = Math.floor((bottom - y - 3) / LINE);
            }
            const chunk = remaining.slice(0, available);
            remaining = remaining.slice(available);
            const height = chunk.length * LINE + 3;

            if (index % 2 === 1) fill(isDarkTheme ? colors.secondary : '#F9FAFB', MARGIN, y, contentWidth, height);
            chunk.forEach((text, i) => draw(text, MARGIN + 3, y + 5 + i * LINE, body));
            if (first) {
                draw(String(item.quantity), qtyX, y + 5, { ...body, align: 'center' }, contentWidth * 0.11);
                draw(
                    formatUnitPrice(item.unitPrice, currency),
                    priceRight,
                    y + 5,
                    { ...body, align: 'right' },
                    numberWidth,
                );
                draw(
                    formatCurrency(calculateItemTotal(item, currency), currency),
                    right - 3,
                    y + 5,
                    { ...body, bold: true, align: 'right' },
                    amountWidth,
                );
                first = false;
            }
            y += height;
            line(rule, 0.2, MARGIN, y);
        }
    });

    // Totals
    const totalsX = right - 75;
    ensureSpace(36);
    y += 10;
    const totalRow = (title: string, value: string, color: string, valueColor = color) => {
        draw(title, totalsX, y, { size: 8, color });
        draw(value, right, y, { size: 8, color: valueColor, align: 'right' }, 45);
        y += 5;
    };
    totalRow('Subtotal', formatCurrency(totals.subtotal, currency), muted, colors.text);
    if (settings.discountEnabled && totals.discount > 0) {
        totalRow(`Discount (${settings.discountRate}%)`, `-${formatCurrency(totals.discount, currency)}`, '#16A34A');
    }
    if (settings.taxEnabled && totals.tax > 0) {
        totalRow(`Tax (${settings.taxRate}%)`, formatCurrency(totals.tax, currency), muted, colors.text);
    }
    line(highlight, 0.6, totalsX - 5, y);
    y += 7;
    const totalStyle: TextStyle = { size: 11, bold: true, color: highlight };
    draw('TOTAL', totalsX, y, totalStyle);
    draw(formatCurrency(totals.total, currency), right, y, { ...totalStyle, align: 'right' }, 55);
    y += 12;

    // Free-text sections flow onto further pages as needed
    const section = (title: string, text: string, background?: string) => {
        const lines = wrap(text, contentWidth - 6, body);
        ensureSpace(12);
        if (background) fill(background, MARGIN, y - 3, contentWidth, 7);
        draw(title, MARGIN + 3, y + 1, label);
        y += 4;
        lines.forEach((content) => {
            ensureSpace(LINE + 2);
            if (background) fill(background, MARGIN, y, contentWidth, LINE + 0.2);
            draw(content, MARGIN + 3, y + 3, body);
            y += LINE;
        });
        if (background) fill(background, MARGIN, y, contentWidth, 2);
        y += 9;
    };
    if (settings.showPaymentTerms && settings.paymentTerms) section('PAYMENT TERMS', settings.paymentTerms, shade);
    if (settings.showBankDetails && settings.bankDetails) section('BANK DETAILS', settings.bankDetails, shade);
    if (notes) section('NOTES', notes);

    // Footer on every page
    const pageCount = doc.getNumberOfPages();
    const footer: TextStyle = { size: 8, color: isDarkTheme ? '#666666' : '#999999', align: 'center' };
    for (let page = 1; page <= pageCount; page++) {
        doc.setPage(page);
        line(rule, 0.2, MARGIN, pageHeight - 20);
        draw('Thank you for your business!', pageWidth / 2, pageHeight - 15, footer);
        draw(company.website ?? '', pageWidth / 2, pageHeight - 11, footer, contentWidth);
        if (pageCount > 1) draw(`Page ${page} of ${pageCount}`, right, pageHeight - 7, { ...footer, align: 'right' });
    }

    const fileName = invoiceNumber.replace(/[\\/:*?"<>|\u0000-\u001F]+/g, '-').trim();
    doc.save(`${fileName || 'invoice'}.pdf`);
}
