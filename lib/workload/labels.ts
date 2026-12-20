import type { Quality, TaskType } from "@/lib/contracts";

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification_extraction: "Classification or extraction",
  summarisation: "Summarisation",
  code_generation: "Code generation",
  rag_qa: "Questions over your documents (RAG)",
  agentic: "Agent or multi-step task",
};

export const QUALITY_LABELS: Record<Quality, { name: string; meaning: string }> = {
  frontier: { name: "Must stay frontier", meaning: "Only the strongest models for this task." },
  good_enough: { name: "Good enough is fine", meaning: "A strong model, with easy requests on a smaller one." },
  cheapest: { name: "Cheapest that works", meaning: "Any model that can handle the task." },
};
