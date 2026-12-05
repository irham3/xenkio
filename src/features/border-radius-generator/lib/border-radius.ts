export type Unit = 'px' | '%' | 'rem' | 'em';

/** Radius per corner in CSS shorthand order: top-left, top-right, bottom-right, bottom-left. */
export type Radii = [number, number, number, number];

export interface RadiusShape {
    unit: Unit;
    horizontal: Radii;
    vertical: Radii;
    elliptical: boolean;
}

function shorthand(radii: Radii, unit: Unit): string {
    const values = radii.map((radius) => `${radius}${unit}`);
    return values.every((value) => value === values[0]) ? values[0] : values.join(' ');
}

export function buildBorderRadius({ unit, horizontal, vertical, elliptical }: RadiusShape): string {
    const x = shorthand(horizontal, unit);
    if (!elliptical) return x;
    const y = shorthand(vertical, unit);
    return x === y ? x : `${x} / ${y}`;
}
