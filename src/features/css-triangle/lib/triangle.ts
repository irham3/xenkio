export type TriangleDirection =
    'top' | 'right' | 'bottom' | 'left' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface TriangleShape {
    direction: TriangleDirection;
    width: number;
    height: number;
    color: string;
}

/** The two halves must add up to `size`; browsers drop fractions of a border width. */
function halves(size: number): [number, number] {
    return [Math.floor(size / 2), Math.ceil(size / 2)];
}

export function buildTriangleStyle({ direction, width, height, color }: TriangleShape) {
    const base = { width: 0, height: 0 };
    const [left, right] = halves(width);
    const [top, bottom] = halves(height);
    const clear = (size: number) => `${size}px solid transparent`;
    const solid = (size: number) => `${size}px solid ${color}`;

    switch (direction) {
        case 'top':
            return { ...base, borderLeft: clear(left), borderRight: clear(right), borderBottom: solid(height) };
        case 'right':
            return { ...base, borderTop: clear(top), borderBottom: clear(bottom), borderLeft: solid(width) };
        case 'bottom':
            return { ...base, borderLeft: clear(left), borderRight: clear(right), borderTop: solid(height) };
        case 'left':
            return { ...base, borderTop: clear(top), borderBottom: clear(bottom), borderRight: solid(width) };
        case 'top-left':
            return { ...base, borderTop: solid(height), borderRight: clear(width) };
        case 'top-right':
            return { ...base, borderTop: solid(height), borderLeft: clear(width) };
        case 'bottom-left':
            return { ...base, borderBottom: solid(height), borderRight: clear(width) };
        case 'bottom-right':
            return { ...base, borderBottom: solid(height), borderLeft: clear(width) };
    }
}

/** `[property, value]` pairs in stylesheet spelling, taken from the same object the preview renders. */
export function toDeclarations(style: ReturnType<typeof buildTriangleStyle>): [string, string][] {
    return Object.entries(style).map(([key, value]) => [
        key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
        String(value),
    ]);
}
