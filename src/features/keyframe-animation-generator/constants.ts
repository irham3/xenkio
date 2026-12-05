import { AnimationDirection, AnimationFillMode, PresetAnimation, AnimationConfig } from './types';
import { createKeyframe, createProperty } from './lib/animation';

export const EASING_OPTIONS = [
    { value: 'linear', label: 'Linear' },
    { value: 'ease', label: 'Ease' },
    { value: 'ease-in', label: 'Ease In' },
    { value: 'ease-out', label: 'Ease Out' },
    { value: 'ease-in-out', label: 'Ease In Out' },
    { value: 'cubic-bezier(0.68,-0.55,0.265,1.55)', label: 'Spring (Bounce)' },
    { value: 'cubic-bezier(0.25,0.46,0.45,0.94)', label: 'Ease Out Quad' },
    { value: 'cubic-bezier(0.55,0.055,0.675,0.19)', label: 'Ease In Cubic' },
    { value: 'steps(5, end)', label: 'Steps (5)' },
];

export const DIRECTION_OPTIONS: { value: AnimationDirection; label: string }[] = [
    { value: 'normal', label: 'Normal' },
    { value: 'reverse', label: 'Reverse' },
    { value: 'alternate', label: 'Alternate' },
    { value: 'alternate-reverse', label: 'Alternate Reverse' },
];

export const FILL_MODE_OPTIONS: { value: AnimationFillMode; label: string }[] = [
    { value: 'none', label: 'None' },
    { value: 'forwards', label: 'Forwards' },
    { value: 'backwards', label: 'Backwards' },
    { value: 'both', label: 'Both' },
];

export const ITERATION_OPTIONS = [
    { value: 'infinite', label: 'Infinite' },
    { value: '1', label: '1 time' },
    { value: '2', label: '2 times' },
    { value: '3', label: '3 times' },
    { value: '5', label: '5 times' },
];

export const COMMON_PROPERTIES = [
    'opacity',
    'transform',
    'background-color',
    'color',
    'border-radius',
    'box-shadow',
    'width',
    'height',
    'margin-top',
    'padding',
    'font-size',
    'letter-spacing',
    'filter',
    'clip-path',
    'border-color',
    'outline-color',
    'text-shadow',
];

export const PRESET_ANIMATIONS: PresetAnimation[] = [
    {
        name: 'Fade In',
        description: 'Simple opacity fade from invisible to visible',
        config: {
            duration: 0.8,
            easing: 'ease-out',
            delay: 0,
            iterations: '1',
            direction: 'normal',
            fillMode: 'forwards',
            keyframes: [
                createKeyframe(0, [createProperty('opacity', '0')]),
                createKeyframe(100, [createProperty('opacity', '1')]),
            ],
        },
    },
    {
        name: 'Bounce',
        description: 'Bouncing up and down effect',
        config: {
            duration: 1,
            easing: 'cubic-bezier(0.68,-0.55,0.265,1.55)',
            delay: 0,
            iterations: 'infinite',
            direction: 'alternate',
            fillMode: 'none',
            keyframes: [
                createKeyframe(0, [createProperty('transform', 'translateY(0)')]),
                createKeyframe(100, [createProperty('transform', 'translateY(-30px)')]),
            ],
        },
    },
    {
        name: 'Pulse',
        description: 'Gentle scale pulsing effect',
        config: {
            duration: 1.5,
            easing: 'ease-in-out',
            delay: 0,
            iterations: 'infinite',
            direction: 'alternate',
            fillMode: 'none',
            keyframes: [
                createKeyframe(0, [createProperty('transform', 'scale(1)')]),
                createKeyframe(100, [createProperty('transform', 'scale(1.1)')]),
            ],
        },
    },
    {
        name: 'Spin',
        description: 'Continuous 360° rotation',
        config: {
            duration: 1.2,
            easing: 'linear',
            delay: 0,
            iterations: 'infinite',
            direction: 'normal',
            fillMode: 'none',
            keyframes: [
                createKeyframe(0, [createProperty('transform', 'rotate(0deg)')]),
                createKeyframe(100, [createProperty('transform', 'rotate(360deg)')]),
            ],
        },
    },
    {
        name: 'Slide In Left',
        description: 'Slides in from the left with fade',
        config: {
            duration: 0.6,
            easing: 'ease-out',
            delay: 0,
            iterations: '1',
            direction: 'normal',
            fillMode: 'forwards',
            keyframes: [
                createKeyframe(0, [createProperty('opacity', '0'), createProperty('transform', 'translateX(-50px)')]),
                createKeyframe(100, [createProperty('opacity', '1'), createProperty('transform', 'translateX(0)')]),
            ],
        },
    },
    {
        name: 'Shake',
        description: 'Horizontal shake for attention',
        config: {
            duration: 0.6,
            easing: 'ease-in-out',
            delay: 0,
            iterations: '1',
            direction: 'normal',
            fillMode: 'none',
            keyframes: [
                createKeyframe(0, [createProperty('transform', 'translateX(0)')]),
                createKeyframe(20, [createProperty('transform', 'translateX(-10px)')]),
                createKeyframe(40, [createProperty('transform', 'translateX(10px)')]),
                createKeyframe(60, [createProperty('transform', 'translateX(-10px)')]),
                createKeyframe(80, [createProperty('transform', 'translateX(10px)')]),
                createKeyframe(100, [createProperty('transform', 'translateX(0)')]),
            ],
        },
    },
    {
        name: 'Flip',
        description: 'Card flip effect on Y axis',
        config: {
            duration: 1,
            easing: 'ease-in-out',
            delay: 0,
            iterations: 'infinite',
            direction: 'alternate',
            fillMode: 'none',
            keyframes: [
                createKeyframe(0, [createProperty('transform', 'rotateY(0deg)')]),
                createKeyframe(100, [createProperty('transform', 'rotateY(180deg)')]),
            ],
        },
    },
    {
        name: 'Color Shift',
        description: 'Background color transition loop',
        config: {
            duration: 3,
            easing: 'linear',
            delay: 0,
            iterations: 'infinite',
            direction: 'alternate',
            fillMode: 'none',
            keyframes: [
                createKeyframe(0, [createProperty('background-color', '#3b82f6')]),
                createKeyframe(50, [createProperty('background-color', '#8b5cf6')]),
                createKeyframe(100, [createProperty('background-color', '#ec4899')]),
            ],
        },
    },
];

export const DEFAULT_CONFIG: AnimationConfig = {
    name: 'my-animation',
    duration: 1,
    easing: 'ease-in-out',
    delay: 0,
    iterations: 'infinite',
    direction: 'alternate',
    fillMode: 'none',
    keyframes: [
        createKeyframe(0, [createProperty('opacity', '0'), createProperty('transform', 'translateY(20px)')]),
        createKeyframe(100, [createProperty('opacity', '1'), createProperty('transform', 'translateY(0)')]),
    ],
};
