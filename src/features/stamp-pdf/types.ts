import type { Icon } from "@phosphor-icons/react";
import type { PlacedBox } from '../sign-pdf/placement/geometry';

export type StampType = 'approval' | 'date' | 'notes' | 'checklist' | 'cost';

export type ApprovalStatus = 'approved' | 'rejected' | 'draft' | 'reviewed' | 'confidential';

export interface ChecklistItem {
    id: string;
    text: string;
    checked: boolean;
}

export interface PDFStamp extends PlacedBox {
    id: string;
    type: StampType;
    pageIndex: number;
    opacity: number;
    /** Shared by a stamp and its copies on other pages. */
    groupId?: string;

    // Approval stamp
    label?: string;
    status?: ApprovalStatus;
    signerName?: string;

    // Date stamp
    date?: string;
    dateLabel?: string;

    // Checklist stamp
    checklist?: ChecklistItem[];
    checklistTitle?: string;

    // Notes stamp
    notes?: string;

    // Cost stamp
    costLabel?: string;
    costAmount?: string;
    costCurrency?: string;

    // Styling
    color: string;
    borderColor: string;
    backgroundColor: string;
    fontSize: number;
}


export interface StampTemplate {
    id: string;
    name: string;
    type: StampType;
    icon: Icon;
    defaultConfig: Partial<PDFStamp>;
}

