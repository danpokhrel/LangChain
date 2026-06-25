import 'dotenv/config';
import { ChatOpenRouter } from "@langchain/openrouter";
import { ChatOpenAI } from "@langchain/openai";

const userInput = "Is nuclear energy safe?";

console.log("Topic:", userInput, "\n");

let model = null;

if (process.env.BAYLEAF_API_KEY) {
    model = new ChatOpenAI({
        configuration: {
            baseURL: "https://api.bayleaf.dev/v1",
        },
        model: "openrouter:z-ai/glm-5.2",
        //model: "openrouter:inception/mercury-2",
        apiKey: process.env.BAYLEAF_API_KEY,
    });
}
else if (process.env.OPENROUTER_API_KEY) {
    model = new ChatOpenRouter({
        model: "openrouter:inception/mercury-2",
        apiKey: process.env.OPENROUTER_API_KEY,
    });
}
else {
    console.error()
}

// Stage 1: Planner
const plannerResponse = await model.invoke(
    `You are a research planner. Given the following user prompt below, output ONLY a JSON array of 3-5 short strings, each a distinct angle or subtopic worth investigating. No commentary, no markdown — just the JSON array.\n\n"${userInput}"`
);

const angles = JSON.parse(plannerResponse.content);
console.log("Angles:", angles);

// Stage 2: Executor
const analyses = [];
for (const angle of angles) {
    const analysisResponse = await model.invoke(
        `You are a helpful analyst. The user topic is:\n"${userInput}"\n\nWrite one short, focused analysis from this specific perspective:\n"${angle}"\n\nKeep it concise, clear, and self-contained.`
    );

    analyses.push({
        angle,
        analysis: analysisResponse.content.trim(),
    });
    console.log("\n------------------------ Focused Analysis --------------------------");
    console.log(analysisResponse.content.trim(), "\n\n");
}

// Stage 3: Synthesizer
const synthPrompt = `You are a skilled synthesizer. Combine the following focused analyses into a single coherent, human-readable report for the original topic:\n"${userInput}"\n\n${analyses.map((item) => `- ${item.angle}: ${item.analysis}`).join("\n")}\n\nWrite a polished report that weaves the perspectives together naturally.`;
const synthResponse = await model.invoke(synthPrompt);

console.log("\n------------------------ Final Report --------------------------\n\n", synthResponse.content);