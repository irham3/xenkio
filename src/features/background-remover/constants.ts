import type { BgModelId } from './types';

// Every model here must be permissively licensed (MIT, Apache-2.0 or BSD).
// ormbg (Apache-2.0): 44 MB int8, CPU only, because ONNX Runtime WebGPU cannot run its MaxPool layers.
// Trained mostly on people.
// BiRefNet-lite (MIT): finer hair and edge detail, 123 MB fp16, WebGPU only. The onnx-community
// export fails on ONNX Runtime WebGPU, so this uses a graph rewritten for WebGPU (same weights),
// pinned to a commit because it is a small community repo.
export const BG_MODELS: Record<BgModelId, { repo: string; revision: string; label: string; requiresWebGpu: boolean }> =
    {
        standard: {
            repo: 'onnx-community/ormbg-ONNX',
            revision: '034e2d884afbab897e10e78fc5bb566b29533fd6',
            label: 'Standard',
            requiresWebGpu: false,
        },
        detailed: {
            repo: 'wonfy/BiRefNet_lite-ONNX-webgpu',
            revision: 'c40eaa22fb1af9edcf75c7b79d25ed8a8e901140',
            label: 'High detail',
            requiresWebGpu: true,
        },
    };

export const BG_MODEL_IDS: BgModelId[] = ['standard', 'detailed'];

export const SOLID_COLORS = [
    '#ffffff',
    '#000000',
    '#f3f4f6',
    '#e5e7eb',
    '#d1d5db',
    '#ef4444',
    '#f97316',
    '#f59e0b',
    '#84cc16',
    '#22c55e',
    '#10b981',
    '#14b8a6',
    '#06b6d4',
    '#0ea5e9',
    '#3b82f6',
    '#6366f1',
    '#8b5cf6',
    '#d946ef',
    '#ec4899',
    '#f43f5e',
];

export interface Gradient {
    id: string;
    css: string;
    type: 'linear' | 'radial';
    stops: string[]; // Colors
    direction: 'horizontal' | 'vertical' | 'diagonal-br' | 'diagonal-bl';
}

export const GRADIENTS: Gradient[] = [
    {
        id: '1',
        css: 'linear-gradient(to right, #ff7e5f, #feb47b)',
        type: 'linear',
        stops: ['#ff7e5f', '#feb47b'],
        direction: 'horizontal',
    },
    {
        id: '2',
        css: 'linear-gradient(to right, #6a11cb, #2575fc)',
        type: 'linear',
        stops: ['#6a11cb', '#2575fc'],
        direction: 'horizontal',
    },
    {
        id: '3',
        css: 'linear-gradient(to bottom, #ff9966, #ff5e62)',
        type: 'linear',
        stops: ['#ff9966', '#ff5e62'],
        direction: 'vertical',
    },
    {
        id: '4',
        css: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        type: 'linear',
        stops: ['#f093fb', '#f5576c'],
        direction: 'diagonal-br',
    },
    {
        id: '5',
        css: 'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)',
        type: 'linear',
        stops: ['#84fab0', '#8fd3f4'],
        direction: 'diagonal-br',
    },
    {
        id: '6',
        css: 'linear-gradient(to top, #cfd9df 0%, #e2ebf0 100%)',
        type: 'linear',
        stops: ['#cfd9df', '#e2ebf0'],
        direction: 'vertical',
    },
    {
        id: '7',
        css: 'linear-gradient(to top, #30cfd0 0%, #330867 100%)',
        type: 'linear',
        stops: ['#30cfd0', '#330867'],
        direction: 'vertical',
    },
    {
        id: '8',
        css: 'linear-gradient(to right, #4facfe 0%, #00f2fe 100%)',
        type: 'linear',
        stops: ['#4facfe', '#00f2fe'],
        direction: 'horizontal',
    },
    {
        id: '9',
        css: 'linear-gradient(to right, #43e97b 0%, #38f9d7 100%)',
        type: 'linear',
        stops: ['#43e97b', '#38f9d7'],
        direction: 'horizontal',
    },
    {
        id: '10',
        css: 'linear-gradient(to right, #fa709a 0%, #fee140 100%)',
        type: 'linear',
        stops: ['#fa709a', '#fee140'],
        direction: 'horizontal',
    },
];
