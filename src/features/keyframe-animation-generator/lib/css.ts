export interface KeyframeInput {
    offset: number;
    properties: { property: string; value: string }[];
}

// Keywords the `animation` shorthand would read as another property, plus names `@keyframes` rejects.
const RESERVED_NAMES = new Set([
    'none',
    'initial',
    'inherit',
    'unset',
    'revert',
    'revert-layer',
    'default',
    'infinite',
    'linear',
    'ease',
    'ease-in',
    'ease-out',
    'ease-in-out',
    'step-start',
    'step-end',
    'normal',
    'reverse',
    'alternate',
    'alternate-reverse',
    'forwards',
    'backwards',
    'both',
    'running',
    'paused',
]);

const IDENTIFIER = /^(-?[a-z_]|--[a-z0-9_-])[a-z0-9_-]*$/i;

export function safeAnimationName(name: string): string {
    if (!name) return 'my-animation';
    return IDENTIFIER.test(name) && !RESERVED_NAMES.has(name.toLowerCase()) ? name : `anim-${name}`;
}

/** Drops braces and trailing semicolons so one typed value cannot break out of its rule. */
function clean(text: string): string {
    return text
        .replace(/[{}]/g, '')
        .trim()
        .replace(/[;\s]+$/, '');
}

/** One block per percentage in ascending order; duplicates merge and the later declaration wins. */
export function buildKeyframesRule(name: string, keyframes: KeyframeInput[]): string {
    const blocks = new Map<number, Map<string, string>>();
    for (const { offset, properties } of [...keyframes].sort((a, b) => a.offset - b.offset)) {
        for (const entry of properties) {
            const property = clean(entry.property);
            const value = clean(entry.value);
            if (!property || !value) continue;
            const block = blocks.get(offset) ?? new Map<string, string>();
            block.delete(property);
            blocks.set(offset, block.set(property, value));
        }
    }

    const body = Array.from(blocks, ([offset, block]) => {
        const declarations = Array.from(block, ([property, value]) => `    ${property}: ${value};`);
        return `  ${offset}% {\n${declarations.join('\n')}\n  }`;
    });

    return `@keyframes ${name} {\n${body.join('\n\n')}\n}`;
}
