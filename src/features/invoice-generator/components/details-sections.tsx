'use client';

import { InvoiceData, CompanyInfo, ClientInfo } from '../types';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Section } from './form-fields';

interface InvoiceInfoSectionProps {
    invoiceData: InvoiceData;
    setInvoiceNumber: (value: string) => void;
    setIssueDate: (value: string) => void;
    setDueDate: (value: string) => void;
}

export function InvoiceInfoSection({
    invoiceData,
    setInvoiceNumber,
    setIssueDate,
    setDueDate,
}: InvoiceInfoSectionProps) {
    return (
        <Section title="Invoice information">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                    <Label htmlFor="invoiceNumber" className="text-base text-ink">
                        Invoice number
                    </Label>
                    <Input
                        id="invoiceNumber"
                        value={invoiceData.invoiceNumber}
                        onChange={(e) => setInvoiceNumber(e.target.value)}
                        placeholder="INV-00001"
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="issueDate" className="text-base text-ink">
                        Issue date
                    </Label>
                    <Input
                        id="issueDate"
                        type="date"
                        value={invoiceData.issueDate}
                        onChange={(e) => setIssueDate(e.target.value)}
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="dueDate" className="text-base text-ink">
                        Due date
                    </Label>
                    <Input
                        id="dueDate"
                        type="date"
                        value={invoiceData.dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                    />
                </div>
            </div>
            {invoiceData.dueDate && invoiceData.dueDate < invoiceData.issueDate && (
                <p role="alert" className="text-error-600">
                    The due date is before the issue date.
                </p>
            )}
        </Section>
    );
}

interface CompanySectionProps {
    id: string;
    invoiceData: InvoiceData;
    updateCompany: (updates: Partial<CompanyInfo>) => void;
}

export function CompanySection({ id, invoiceData, updateCompany }: CompanySectionProps) {
    return (
        <Section title="Your company">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                    <Label htmlFor={`${id}-company-name`} className="text-base text-ink">
                        Company name
                    </Label>
                    <Input
                        id={`${id}-company-name`}
                        value={invoiceData.company.name}
                        onChange={(e) => updateCompany({ name: e.target.value })}
                        placeholder="Your Company LLC"
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor={`${id}-company-email`} className="text-base text-ink">
                        Email
                    </Label>
                    <Input
                        id={`${id}-company-email`}
                        type="email"
                        value={invoiceData.company.email}
                        onChange={(e) => updateCompany({ email: e.target.value })}
                        placeholder="contact@company.com"
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor={`${id}-company-phone`} className="text-base text-ink">
                        Phone
                    </Label>
                    <Input
                        id={`${id}-company-phone`}
                        value={invoiceData.company.phone}
                        onChange={(e) => updateCompany({ phone: e.target.value })}
                        placeholder="+1 (555) 000-0000"
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor={`${id}-company-website`} className="text-base text-ink">
                        Website
                    </Label>
                    <Input
                        id={`${id}-company-website`}
                        value={invoiceData.company.website || ''}
                        onChange={(e) => updateCompany({ website: e.target.value })}
                        placeholder="www.company.com"
                    />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                    <Label htmlFor={`${id}-company-address`} className="text-base text-ink">
                        Address
                    </Label>
                    <Input
                        id={`${id}-company-address`}
                        value={invoiceData.company.address}
                        onChange={(e) => updateCompany({ address: e.target.value })}
                        placeholder="123 Business St, City, State, ZIP"
                    />
                </div>
            </div>
        </Section>
    );
}

interface ClientSectionProps {
    id: string;
    invoiceData: InvoiceData;
    updateClient: (updates: Partial<ClientInfo>) => void;
}

export function ClientSection({ id, invoiceData, updateClient }: ClientSectionProps) {
    return (
        <Section title="Bill to (client)">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                    <Label htmlFor={`${id}-client-name`} className="text-base text-ink">
                        Client name
                    </Label>
                    <Input
                        id={`${id}-client-name`}
                        value={invoiceData.client.name}
                        onChange={(e) => updateClient({ name: e.target.value })}
                        placeholder="Client Company Inc"
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor={`${id}-client-email`} className="text-base text-ink">
                        Email
                    </Label>
                    <Input
                        id={`${id}-client-email`}
                        type="email"
                        value={invoiceData.client.email}
                        onChange={(e) => updateClient({ email: e.target.value })}
                        placeholder="client@example.com"
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor={`${id}-client-phone`} className="text-base text-ink">
                        Phone
                    </Label>
                    <Input
                        id={`${id}-client-phone`}
                        value={invoiceData.client.phone || ''}
                        onChange={(e) => updateClient({ phone: e.target.value })}
                        placeholder="+1 (555) 000-0000"
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor={`${id}-client-address`} className="text-base text-ink">
                        Address
                    </Label>
                    <Input
                        id={`${id}-client-address`}
                        value={invoiceData.client.address}
                        onChange={(e) => updateClient({ address: e.target.value })}
                        placeholder="456 Client Ave, City, Country"
                    />
                </div>
            </div>
        </Section>
    );
}
