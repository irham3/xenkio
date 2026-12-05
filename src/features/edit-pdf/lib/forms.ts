import { PDFCheckBox, PDFDropdown, PDFOptionList, PDFRadioGroup, PDFTextField, type PDFDocument } from 'pdf-lib';
import type { PDFPageProxy } from 'pdfjs-dist';

export type FormValue = string | boolean;

/** A fillable field of one page, placed in view-space points. */
export interface FormField {
    /** Unique per widget, since a radio group has one widget per choice. */
    id: string;
    name: string;
    kind: 'text' | 'check' | 'radio' | 'choice';
    x: number;
    y: number;
    width: number;
    height: number;
    /** What the file holds now. */
    initial: FormValue;
    /** For a radio button, the value it stands for. */
    choice?: string;
    options?: { value: string; label: string }[];
    multiline: boolean;
    readOnly: boolean;
    maxLength?: number;
}

/** The parts of a pdf.js widget annotation that are read here. */
interface Widget {
    id: string;
    subtype: string;
    fieldName?: string;
    fieldType?: string;
    fieldValue?: string | string[];
    buttonValue?: string;
    exportValue?: string;
    checkBox?: boolean;
    radioButton?: boolean;
    pushButton?: boolean;
    multiLine?: boolean;
    readOnly?: boolean;
    maxLen?: number | null;
    options?: { exportValue: string; displayValue: string }[];
    rect: number[];
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? (value[0] ?? '') : (value ?? ''));

/** The fillable fields of a page, as displayed with `turn` extra degrees of rotation. */
export async function readFields(page: PDFPageProxy, turn: number): Promise<FormField[]> {
    const view = page.getViewport({ scale: 1, rotation: (page.rotate + turn) % 360 });
    const widgets = (await page.getAnnotations({ intent: 'display' })) as unknown as Widget[];
    const fields: FormField[] = [];
    for (const w of widgets) {
        if (w.subtype !== 'Widget' || !w.fieldName || w.pushButton) continue;
        const [x1, y1, x2, y2] = view.convertToViewportRectangle(w.rect);
        const base = {
            id: w.id,
            name: w.fieldName,
            x: Math.min(x1, x2),
            y: Math.min(y1, y2),
            width: Math.abs(x2 - x1),
            height: Math.abs(y2 - y1),
            multiline: Boolean(w.multiLine),
            readOnly: Boolean(w.readOnly),
            maxLength: w.maxLen ?? undefined,
        };
        const value = first(w.fieldValue);
        if (w.checkBox) {
            fields.push({ ...base, kind: 'check', initial: value !== '' && value !== 'Off' });
        } else if (w.radioButton) {
            fields.push({ ...base, kind: 'radio', choice: w.buttonValue, initial: value });
        } else if (w.fieldType === 'Ch') {
            const options = (w.options ?? []).map((o) => ({ value: o.exportValue, label: o.displayValue }));
            fields.push({ ...base, kind: 'choice', options, initial: value });
        } else if (w.fieldType === 'Tx') {
            fields.push({ ...base, kind: 'text', initial: value });
        }
    }
    return fields;
}

// What a standard PDF font can print: Latin-1, plus the few extras WinAnsi adds.
const ENCODABLE = /^[\n\r\t\x20-\x7E\xA0-\xFF\u2018-\u201E\u2022\u2026\u20AC\u2122]*$/;

/** Names of text fields whose value holds characters a form field cannot save. */
export const unsavable = (values: Record<string, FormValue>) =>
    Object.entries(values)
        .filter(([, value]) => typeof value === 'string' && !ENCODABLE.test(value))
        .map(([name]) => name);

/** Writes what the user entered into the form of the file. Fields that cannot take it are skipped. */
export function fillForm(doc: PDFDocument, values: Record<string, FormValue>) {
    const names = Object.keys(values);
    if (names.length === 0) return;
    const form = doc.getForm();
    const skip = new Set(unsavable(values));
    for (const name of names) {
        if (skip.has(name)) continue;
        const value = values[name];
        try {
            const field = form.getField(name);
            if (field instanceof PDFTextField) field.setText(String(value) || undefined);
            else if (field instanceof PDFCheckBox) {
                if (value) field.check();
                else field.uncheck();
            } else if (field instanceof PDFRadioGroup) {
                // pdf.js names a radio button by its position when the file gives it no export value.
                const options = field.getOptions();
                const chosen = options.includes(String(value)) ? String(value) : options[Number(value)];
                if (chosen) field.select(chosen);
            } else if (field instanceof PDFDropdown || field instanceof PDFOptionList) {
                if (value === '') field.clear();
                else field.select(String(value));
            }
        } catch (cause) {
            console.warn(`Form field ${name} was left as it was.`, cause);
        }
    }
}
