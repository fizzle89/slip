import { StateSchema } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { generateSystemPrompt } from "@openuidev/lang-core";
import { createAgent } from "langchain";
import { z } from "zod";
import librarySpec from "./generated/spec.json";
import { shopTools } from "./lib/tools/shop";

const { promptOptions, ...library } = librarySpec;

/**
 * One model, one place to point it. OpenUI Gateway when THESYS_API_KEY is set
 * (the buildathon path); any OpenAI-compatible endpoint through SLIP_BASE_URL
 * and SLIP_API_KEY otherwise, so the app is never tied to one provider.
 */
function model() {
  const gateway = process.env.THESYS_API_KEY;
  return new ChatOpenAI({
    model: process.env.SLIP_MODEL || (gateway ? "google/gemini-4-hydrogen-free" : "llama-3.3-70b-versatile"),
    apiKey: gateway || process.env.SLIP_API_KEY || "missing",
    temperature: 0.3,
    streaming: true,
    configuration: { baseURL: gateway ? "https://api.thesys.dev/v1" : process.env.SLIP_BASE_URL },
  });
}

export const graph = createAgent({
  model: model(),
  tools: shopTools,
  systemPrompt: generateSystemPrompt({ cloud: Boolean(process.env.THESYS_API_KEY), library, promptOptions }),
  stateSchema: new StateSchema({}),
});
