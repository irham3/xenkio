import { PRESETS } from '../constants';
import type { Rect, Settings } from '../types';
import { frameInsets, type Layout } from './layout';

type Context = CanvasRenderingContext2D;

export interface Scene {
    /** The screenshot, already redacted. */
    image: HTMLCanvasElement;
    background: ImageBitmap | null;
    settings: Settings;
    layout: Layout;
    font: string;
}

const CHROME = {
    light: { bar: '#e9e9ec', line: '#d3d3d8', field: '#ffffff', text: '#46474d', icon: '#8b8c93' },
    dark: { bar: '#2c2d32', line: '#1d1e22', field: '#1f2024', text: '#d6d7dc', icon: '#85868d' },
};

function rounded(ctx: Context, { x, y, width, height }: Rect, radii: number | number[]) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radii);
}

function fill(ctx: Context, rect: Rect, color: string, radii: number | number[] = 0) {
    rounded(ctx, rect, radii);
    ctx.fillStyle = color;
    ctx.fill();
}

function circle(ctx: Context, x: number, y: number, r: number, color: string) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
}

function stroke(ctx: Context, points: [number, number][], color: string, width: number) {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
}

/** Draws `source` over the whole of `target`, cropping what sticks out. */
function cover(ctx: Context, source: ImageBitmap, target: Rect) {
    const scale = Math.max(target.width / source.width, target.height / source.height);
    const width = target.width / scale;
    const height = target.height / scale;
    ctx.drawImage(
        source,
        (source.width - width) / 2,
        (source.height - height) / 2,
        width,
        height,
        target.x,
        target.y,
        target.width,
        target.height,
    );
}

function drawBackground(ctx: Context, { settings, layout, background }: Scene) {
    const whole = { x: 0, y: 0, width: layout.width, height: layout.height };
    const choice = settings.background;
    if (choice.kind === 'solid') {
        fill(ctx, whole, choice.color);
    } else if (choice.kind === 'image') {
        if (background) cover(ctx, background, whole);
    } else if (choice.kind === 'preset') {
        const preset = PRESETS.find((entry) => entry.id === choice.id) ?? PRESETS[0];
        fill(ctx, whole, preset.base);
        const reach = Math.max(layout.width, layout.height);
        for (const wash of preset.washes) {
            const x = wash.x * layout.width;
            const y = wash.y * layout.height;
            const gradient = ctx.createRadialGradient(x, y, 0, x, y, wash.r * reach);
            gradient.addColorStop(0, wash.color);
            gradient.addColorStop(1, `${wash.color}00`);
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, layout.width, layout.height);
        }
    }
}

/** Fills a shape only for the shadow it casts. `device` is canvas pixels per layout pixel. */
function shadow(ctx: Context, shape: Rect, radii: number | number[], strength: number, device: number) {
    if (strength <= 0) return;
    const size = Math.max(shape.width, shape.height);
    ctx.save();
    ctx.shadowColor = `rgba(10, 12, 18, ${0.15 + (strength / 100) * 0.4})`;
    // Shadow settings ignore the canvas transform, so they are given in real pixels.
    ctx.shadowBlur = size * (strength / 100) * 0.09 * device;
    ctx.shadowOffsetY = size * (strength / 100) * 0.025 * device;
    fill(ctx, shape, '#000000', radii);
    ctx.restore();
}

function clipImage(ctx: Context, image: HTMLCanvasElement, at: Rect, radii: number | number[]) {
    ctx.save();
    rounded(ctx, at, radii);
    ctx.clip();
    ctx.drawImage(image, at.x, at.y, at.width, at.height);
    ctx.restore();
}

function drawWindow(ctx: Context, scene: Scene, radius: number, device: number) {
    const { settings, layout, image } = scene;
    const { box, image: at } = layout;
    const colors = CHROME[settings.frameTheme];
    const bar = at.y - box.y;
    shadow(ctx, box, radius, settings.shadow, device);

    ctx.save();
    rounded(ctx, box, radius);
    ctx.clip();
    ctx.drawImage(image, at.x, at.y, at.width, at.height);
    fill(ctx, { ...box, height: bar }, colors.bar);
    fill(
        ctx,
        { x: box.x, y: at.y - Math.max(1, bar * 0.02), width: box.width, height: Math.max(1, bar * 0.02) },
        colors.line,
    );

    const middle = box.y + bar / 2;
    if (settings.frame === 'macos' || settings.frame === 'browser') {
        const dot = bar * (settings.frame === 'browser' ? 0.11 : 0.14);
        ['#ff5f57', '#febc2e', '#28c840'].forEach((color, i) =>
            circle(ctx, box.x + bar * 0.42 + i * dot * 3, middle, dot, color),
        );
    }
    if (settings.frame === 'windows') {
        const size = bar * 0.13;
        const weight = Math.max(1, bar * 0.032);
        const at3 = (i: number) => box.x + box.width - bar * 0.55 - (2 - i) * bar * 0.95;
        stroke(
            ctx,
            [
                [at3(0) - size, middle],
                [at3(0) + size, middle],
            ],
            colors.text,
            weight,
        );
        ctx.strokeRect(at3(1) - size, middle - size, size * 2, size * 2);
        stroke(
            ctx,
            [
                [at3(2) - size, middle - size],
                [at3(2) + size, middle + size],
            ],
            colors.text,
            weight,
        );
        stroke(
            ctx,
            [
                [at3(2) + size, middle - size],
                [at3(2) - size, middle + size],
            ],
            colors.text,
            weight,
        );
    }
    if (settings.frame === 'browser') {
        const size = bar * 0.12;
        const weight = Math.max(1, bar * 0.04);
        const back = box.x + bar * 1.75;
        const forward = back + bar * 0.55;
        stroke(
            ctx,
            [
                [back + size / 2, middle - size],
                [back - size / 2, middle],
                [back + size / 2, middle + size],
            ],
            colors.icon,
            weight,
        );
        stroke(
            ctx,
            [
                [forward - size / 2, middle - size],
                [forward + size / 2, middle],
                [forward - size / 2, middle + size],
            ],
            colors.icon,
            weight,
        );
        const start = box.x + bar * 2.8;
        const field = {
            x: start,
            y: middle - bar * 0.31,
            width: box.x + box.width - bar * 0.5 - start,
            height: bar * 0.62,
        };
        if (field.width > bar) {
            fill(ctx, field, colors.field, field.height / 2);
            ctx.save();
            rounded(ctx, field, field.height / 2);
            ctx.clip();
            ctx.fillStyle = colors.text;
            ctx.font = `${bar * 0.3}px ${scene.font}`;
            ctx.textBaseline = 'middle';
            ctx.fillText(settings.url, field.x + bar * 0.32, middle + bar * 0.015);
            ctx.restore();
        }
    }
    ctx.restore();
}

function drawPhone(ctx: Context, scene: Scene, device: number) {
    const { settings, layout, image } = scene;
    const { box, image: at } = layout;
    const sideways = at.width > at.height;
    const bezel = sideways ? at.y - box.y : at.x - box.x;
    const outer = Math.min(box.width, box.height) * 0.13;
    const body = settings.frameTheme === 'dark' ? '#17181b' : '#d9dadd';
    const edge = settings.frameTheme === 'dark' ? '#3a3b41' : '#b4b6bc';
    // Draw as if upright; a sideways phone swaps the two axes.
    const turn = (rect: Rect): Rect =>
        sideways
            ? { x: box.x + rect.y, y: box.y + rect.x, width: rect.height, height: rect.width }
            : { x: box.x + rect.x, y: box.y + rect.y, width: rect.width, height: rect.height };
    const across = sideways ? box.height : box.width;
    const along = sideways ? box.width : box.height;
    // Side buttons sit behind the body.
    for (const [x, y] of [
        [-bezel * 0.3, 0.2],
        [-bezel * 0.3, 0.31],
        [across - bezel * 0.4, 0.25],
    ]) {
        fill(ctx, turn({ x, y: along * y, width: bezel * 0.7, height: along * 0.09 }), edge, bezel * 0.2);
    }
    shadow(ctx, box, outer, settings.shadow, device);
    fill(ctx, box, body, outer);
    rounded(ctx, box, outer);
    ctx.strokeStyle = edge;
    ctx.lineWidth = bezel * 0.18;
    ctx.stroke();
    clipImage(ctx, image, at, Math.max(0, outer - bezel));
    const slot = { width: across * 0.18, height: bezel * 0.35 };
    fill(ctx, turn({ ...slot, x: (across - slot.width) / 2, y: bezel - slot.height / 2 }), edge, slot.height / 2);
}

function drawLaptop(ctx: Context, scene: Scene, device: number) {
    const { settings, layout, image } = scene;
    const { box, image: at, scale } = layout;
    const insets = frameInsets('laptop', image.width, image.height);
    const side = Math.round(0.025 * image.width) * scale;
    const lid = {
        x: at.x - side,
        y: box.y,
        width: at.width + 2 * side,
        height: insets.top * scale + at.height + side,
    };
    const base = { x: box.x, y: lid.y + lid.height, width: box.width, height: box.height - lid.height };
    const radius = side * 0.9;
    const metal = settings.frameTheme === 'dark' ? ['#54565d', '#2d2e33'] : ['#e2e3e6', '#a6a8ae'];
    shadow(ctx, { ...lid, height: lid.height + base.height }, radius, settings.shadow, device);
    fill(ctx, lid, '#121316', [radius, radius, 0, 0]);
    circle(ctx, lid.x + lid.width / 2, lid.y + insets.top * scale * 0.5, insets.top * scale * 0.09, '#3b3d44');
    clipImage(ctx, image, at, 0);
    const gradient = ctx.createLinearGradient(0, base.y, 0, base.y + base.height);
    gradient.addColorStop(0, metal[0]);
    gradient.addColorStop(1, metal[1]);
    rounded(ctx, base, [base.height * 0.12, base.height * 0.12, base.height * 0.8, base.height * 0.8]);
    ctx.fillStyle = gradient;
    ctx.fill();
    const notch = { width: base.width * 0.14, height: base.height * 0.35 };
    fill(ctx, { ...notch, x: base.x + (base.width - notch.width) / 2, y: base.y }, metal[1], [
        0,
        0,
        notch.height,
        notch.height,
    ]);
}

/** Paints the whole picture. The canvas must already be `layout` size times `device`. */
export function renderScene(ctx: Context, scene: Scene, device: number) {
    const { settings, layout, image } = scene;
    ctx.setTransform(device, 0, 0, device, 0, 0);
    ctx.clearRect(0, 0, layout.width, layout.height);
    ctx.imageSmoothingQuality = 'high';
    drawBackground(ctx, scene);
    const radius = (settings.radius / 1000) * Math.max(layout.image.width, layout.image.height);
    if (settings.frame === 'phone') drawPhone(ctx, scene, device);
    else if (settings.frame === 'laptop') drawLaptop(ctx, scene, device);
    else if (settings.frame === 'none') {
        shadow(ctx, layout.image, radius, settings.shadow, device);
        clipImage(ctx, image, layout.image, radius);
    } else drawWindow(ctx, scene, radius, device);
}
