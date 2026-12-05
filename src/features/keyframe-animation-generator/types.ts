export type AnimationDirection = 'normal' | 'reverse' | 'alternate' | 'alternate-reverse';

export type AnimationFillMode = 'none' | 'forwards' | 'backwards' | 'both';

export interface KeyframeProperty {
    id: string;
    property: string;
    value: string;
}

export interface AnimationKeyframe {
    id: string;
    offset: number;
    properties: KeyframeProperty[];
}

export interface AnimationConfig {
    name: string;
    duration: number;
    easing: string;
    delay: number;
    iterations: string;
    direction: AnimationDirection;
    fillMode: AnimationFillMode;
    keyframes: AnimationKeyframe[];
}

export interface PresetAnimation {
    name: string;
    description: string;
    config: Omit<AnimationConfig, 'name'>;
}
