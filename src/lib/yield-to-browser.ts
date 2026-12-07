/** Hands control back to the browser so it can paint and answer input between slices of heavy work. */
export function yieldToBrowser(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 0));
}
