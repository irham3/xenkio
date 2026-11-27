export interface Person {
    id: string;
    name: string;
    avatarColor?: string;
}

export interface SplitItem {
    id: string;
    name: string;
    price: number;
    quantity: number;
    splitAmong: string[]; // Array of Person IDs
}

export interface Currency {
    code: string;
    symbol: string;
    name: string;
    /** Digits after the decimal point that bills in this currency are settled in. */
    decimals: number;
}

export interface PaymentInfo {
    method: string;
    accountName: string;
    accountNumber: string;
}

export interface SplitBillState {
    people: Person[];
    items: SplitItem[];
    currency: Currency;
    taxPercentage: number;
    serviceChargePercentage: number;
    discountAmount: number;
    paymentMethod: string;
    paymentAccountName: string;
    paymentAccountNumber: string;
}

// Every amount in the summaries is an integer in the currency's smallest unit.
export interface PersonSummary {
    person: Person;
    subtotal: number;
    taxShare: number;
    serviceChargeShare: number;
    discountShare: number;
    total: number;
    items: { item: SplitItem; shareAmount: number }[];
}

export interface BillSummary {
    subtotal: number;
    taxTotal: number;
    serviceChargeTotal: number;
    discountTotal: number;
    grandTotal: number;
    peopleSummaries: PersonSummary[];
    /** Part of the bill that belongs to items nobody is assigned to. */
    unassigned: { itemCount: number; total: number };
}
