/** Minutes and seconds with one decimal, as in 1:04.5. */
export function formatClock(seconds: number): string {
    const tenths = Math.round(seconds * 10);
    const minutes = Math.floor(tenths / 600);
    return `${minutes}:${((tenths % 600) / 10).toFixed(1).padStart(4, '0')}`;
}
