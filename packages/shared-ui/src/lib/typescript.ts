export type Tone = "neutral" | "info" | "violet" | "success" | "warning" | "danger";

export type SuggestedString<T extends string> = T | (string & {});
