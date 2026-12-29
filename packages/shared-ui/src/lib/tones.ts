export const TONES = {
  neutral: "bg-muted text-muted-foreground border-border",
  info: "bg-chart-2/12 text-chart-2 border-chart-2/25",
  violet: "bg-chart-3/12 text-chart-3 border-chart-3/25",
  success: "bg-success/12 text-success border-success/25",
  warning: "bg-warning/15 text-amber-700 border-warning/35 dark:text-warning",
  danger: "bg-red-500/10 text-red-600 border-red-500/25 dark:text-red-400",
} as const;

export type Tone = keyof typeof TONES;
