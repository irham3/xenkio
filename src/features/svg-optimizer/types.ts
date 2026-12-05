import type { PluginConfig } from 'svgo/browser';

export interface SvgoPlugin {
    /** A built-in SVGO plugin, so a renamed or removed one fails the type check. */
    name: Extract<PluginConfig, string>;
    label: string;
    description: string;
    enabled: boolean;
}

export type SvgOptimizerResult =
    { output: string; originalSize: number; resultSize: number; executionTime: number } | { error: string };
