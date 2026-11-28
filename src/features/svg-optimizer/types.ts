export interface SvgoPlugin {
  name: string;
  label: string;
  description: string;
  enabled: boolean;
}

export type SvgOptimizerResult =
  | { output: string; originalSize: number; resultSize: number; executionTime: number }
  | { error: string };
