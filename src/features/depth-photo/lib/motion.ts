export type Path = 'circle' | 'sideways' | 'push';

export interface Shot {
    /** Sideways and upward shift, as a share of the picture's width. */
    x: number;
    y: number;
    zoom: number;
}

/**
 * The camera at `phase` (0 to 1) of one loop; phase 1 is phase 0 again. The picture is always slightly enlarged,
 * so that shifted pixels do not show the edges.
 */
export function camera(path: Path, phase: number, strength: number): Shot {
    const turn = phase * 2 * Math.PI;
    const reach = 0.03 * strength;
    const zoom = 1 + reach * 2;
    if (path === 'sideways') return { x: Math.sin(turn) * reach, y: 0, zoom };
    if (path === 'push') return { x: 0, y: 0, zoom: zoom + (1 - Math.cos(turn)) * reach * 1.5 };
    return { x: Math.sin(turn) * reach, y: Math.cos(turn) * reach * 0.5, zoom };
}
