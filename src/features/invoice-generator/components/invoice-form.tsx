'use client';

import { useId } from 'react';
import { InvoiceData, InvoiceItem, CompanyInfo, ClientInfo, InvoiceSettings, InvoiceColors } from '../types';
import { TemplateSection } from './template-section';
import { LogoSection } from './logo-section';
import { InvoiceInfoSection, CompanySection, ClientSection } from './details-sections';
import { ItemsSection } from './items-section';
import { SettingsSection, NotesSection } from './settings-section';

interface InvoiceFormProps {
    invoiceData: InvoiceData;
    setInvoiceNumber: (value: string) => void;
    setIssueDate: (value: string) => void;
    setDueDate: (value: string) => void;
    updateCompany: (updates: Partial<CompanyInfo>) => void;
    updateClient: (updates: Partial<ClientInfo>) => void;
    setLogo: (logo: string | undefined) => void;
    addItem: () => void;
    removeItem: (id: string) => void;
    updateItem: (id: string, updates: Partial<InvoiceItem>) => void;
    setNotes: (value: string) => void;
    updateSettings: (updates: Partial<InvoiceSettings>) => void;
    updateCustomColors: (updates: Partial<InvoiceColors>) => void;
}

export function InvoiceForm({
    invoiceData,
    setInvoiceNumber,
    setIssueDate,
    setDueDate,
    updateCompany,
    updateClient,
    setLogo,
    addItem,
    removeItem,
    updateItem,
    setNotes,
    updateSettings,
    updateCustomColors,
}: InvoiceFormProps) {
    const id = useId();

    return (
        <div className="space-y-5">
            {/* Template Selection */}
            <TemplateSection
                invoiceData={invoiceData}
                updateSettings={updateSettings}
                updateCustomColors={updateCustomColors}
            />

            {/* Logo upload */}
            <LogoSection invoiceData={invoiceData} setLogo={setLogo} />

            {/* Invoice Info */}
            <InvoiceInfoSection
                invoiceData={invoiceData}
                setInvoiceNumber={setInvoiceNumber}
                setIssueDate={setIssueDate}
                setDueDate={setDueDate}
            />

            {/* Company Info */}
            <CompanySection id={id} invoiceData={invoiceData} updateCompany={updateCompany} />

            {/* Client Info */}
            <ClientSection id={id} invoiceData={invoiceData} updateClient={updateClient} />

            {/* Line Items */}
            <ItemsSection invoiceData={invoiceData} addItem={addItem} removeItem={removeItem} updateItem={updateItem} />

            {/* Settings */}
            <SettingsSection id={id} invoiceData={invoiceData} updateSettings={updateSettings} />

            {/* Notes */}
            <NotesSection invoiceData={invoiceData} setNotes={setNotes} />
        </div>
    );
}
