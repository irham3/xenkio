import { buildKeyframesRule, safeAnimationName } from './css';
import { KeyframeProperty, AnimationKeyframe, AnimationConfig } from '../types';

function createId(): string {
    return Math.random().toString(36).substring(2, 9);
}

export function createProperty(property = '', value = ''): KeyframeProperty {
    return { id: createId(), property, value };
}

export function createKeyframe(offset: number, properties: KeyframeProperty[] = []): AnimationKeyframe {
    return { id: createId(), offset, properties };
}

export function generateCSS(config: AnimationConfig): string {
    const { duration, easing, delay, iterations, direction, fillMode, keyframes } = config;
    const name = safeAnimationName(config.name);

    const animationValue = [
        name,
        `${duration}s`,
        easing,
        delay > 0 ? `${delay}s` : null,
        iterations !== '1' ? iterations : null,
        direction !== 'normal' ? direction : null,
        fillMode !== 'none' ? fillMode : null,
    ]
        .filter(Boolean)
        .join(' ');

    return `${buildKeyframesRule(name, keyframes)}\n\n.animated-element {\n  animation: ${animationValue};\n}`;
}
