export const MAX_AMOUNT = 1e12;
export const MAX_RATE = 100;
export const MAX_MONTHS = 600;

export interface Loan {
    amount: number;
    /** Percent a year, fixed for the whole term. */
    annualRate: number;
    months: number;
    /** Decimal places the currency is paid in. */
    decimals: number;
}

export interface Payment {
    month: number;
    payment: number;
    principal: number;
    interest: number;
    balance: number;
}

/**
 * The standard amortization schedule: a level payment of P·r / (1 − (1 + r)^−n), or P / n without interest.
 * Each row is rounded to the currency and the last payment clears what rounding left over.
 */
export function schedule({ amount, annualRate, months, decimals }: Loan): Payment[] {
    const unit = 10 ** decimals;
    // Whole minor units, so the rows add up exactly
    let balance = Math.round(amount * unit);
    const rate = annualRate / 1200;
    const level = Math.round(rate ? (balance * rate) / (1 - (1 + rate) ** -months) : balance / months);
    const rows: Payment[] = [];
    for (let month = 1; month <= months && balance > 0; month++) {
        const interest = Math.round(balance * rate);
        const principal = month === months ? balance : Math.max(0, Math.min(level - interest, balance));
        balance -= principal;
        rows.push({
            month,
            payment: (principal + interest) / unit,
            principal: principal / unit,
            interest: interest / unit,
            balance: balance / unit,
        });
    }
    return rows;
}

export function totals(rows: Payment[], decimals: number) {
    const unit = 10 ** decimals;
    const sum = (key: 'payment' | 'interest') =>
        rows.reduce((total, row) => total + Math.round(row[key] * unit), 0) / unit;
    return { monthly: rows[0]?.payment ?? 0, paid: sum('payment'), interest: sum('interest') };
}

/** Plain numbers with a dot, so spreadsheets read them whatever the display currency. */
export function toCsv(rows: Payment[], decimals: number): string {
    const lines = rows.map((row) =>
        [row.month, ...[row.payment, row.principal, row.interest, row.balance].map((v) => v.toFixed(decimals))].join(),
    );
    return ['Month,Payment,Principal,Interest,Balance', ...lines].join('\n') + '\n';
}
