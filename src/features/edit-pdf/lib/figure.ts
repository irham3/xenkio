/** The two barbs of an arrowhead as a path: one barb, the tip, the other barb. Same units in and out. */
export function arrowHead(x1: number, y1: number, x2: number, y2: number, stroke: number): [number, number][] {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const length = 8 + stroke * 2.5;
    const barb = (turn: number): [number, number] => [
        x2 - length * Math.cos(angle + turn),
        y2 - length * Math.sin(angle + turn),
    ];
    return [barb(Math.PI / 7), [x2, y2], barb(-Math.PI / 7)];
}
