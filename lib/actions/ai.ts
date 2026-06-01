'use server'

import { createOpenAI } from '@ai-sdk/openai';
import { generateText } from 'ai';

// Configure Ollama as an OpenAI compatible provider
const ollama = createOpenAI({
    baseURL: 'http://localhost:11434/v1',
    apiKey: 'ollama', // Optional for local Ollama
});

export async function generateTaskSuggestions(projectDescription: string) {
    try {
        const { text } = await generateText({
            model: ollama('tinyllama'),
            prompt: `You are a strict Project Manager AI. Given the following project description, suggest 5 specific, actionable tasks to complete this project.
            
            Project Description: "${projectDescription}"
            
            Format: Return strictly a JSON array of strings, e.g. ["Task 1", "Task 2"]. Do not output markdown or other text.`,
        });

        // Simple parsing attempt (Ollama might be chatty, ideally we use structured output or strict prompting)
        // For MVP we just try to parse the JSON array if possible, or return raw lines
        try {
            return JSON.parse(text);
        } catch {
            return text.split('\n').filter(line => line.length > 0).map(line => line.replace(/^[-\d.]+\s*/, ''));
        }
    } catch (error) {
        console.error("AI Generation Error:", error);
        return [];
    }
}
