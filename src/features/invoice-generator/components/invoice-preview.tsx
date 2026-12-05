'use client';

import { InvoiceData, InvoiceTotals, InvoiceColors, InvoiceTemplate } from '../types';
import { TemplateProps } from './templates/shared';
import { ModernBlue } from './templates/modern-blue';
import { ExecutiveDark } from './templates/executive-dark';
import { MinimalClean } from './templates/minimal-clean';
import { CorporateGreen } from './templates/corporate-green';
import { CreativePurple } from './templates/creative-purple';
import { ElegantGold } from './templates/elegant-gold';
import { TechGradient } from './templates/tech-gradient';
import { ClassicFormal } from './templates/classic-formal';

interface InvoicePreviewProps {
    invoiceData: InvoiceData;
    totals: InvoiceTotals;
    activeColors: InvoiceColors;
}

// ─── Main component ──────────────────────────────────────────────
export function InvoicePreview({ invoiceData, totals, activeColors }: InvoicePreviewProps) {
    const { company, client, items, settings, invoiceNumber, issueDate, dueDate, notes } = invoiceData;
    const { currency, template } = settings;
    const c = activeColors;

    const Template = TEMPLATES[template];

    // wrap-anywhere keeps long unbroken text inside the invoice.
    return (
        <div className="theme-fixed wrap-anywhere">
            <Template
                {...{ company, client, items, settings, invoiceNumber, issueDate, dueDate, notes, totals, c, currency }}
            />
        </div>
    );
}

const TEMPLATES: Record<InvoiceTemplate, (props: TemplateProps) => React.JSX.Element> = {
    'modern-blue': ModernBlue,
    'executive-dark': ExecutiveDark,
    'minimal-clean': MinimalClean,
    'corporate-green': CorporateGreen,
    'creative-purple': CreativePurple,
    'elegant-gold': ElegantGold,
    'tech-gradient': TechGradient,
    'classic-formal': ClassicFormal,
};
