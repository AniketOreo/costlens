import type { Provider } from "./types";

/** In its own file so pages can show a name without loading the validation library. */
export const PROVIDER_NAMES: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google Gemini",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  together: "Together AI (open-weight models)",
};
