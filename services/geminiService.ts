import { GoogleGenAI } from "@google/genai";

const API_KEY = process.env.API_KEY || '';

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: API_KEY });

export const generateExplanation = async (text: string): Promise<string> => {
  if (!API_KEY) {
    return "Error: API Key is missing. Please configure process.env.API_KEY.";
  }

  try {
    const systemPrompt = `You are an expert tutor. Your goal is to help a student understand the following text. 
    1. Explain the core concept in simple, easy-to-understand language.
    2. If the concept is abstract, provide a brief, relatable real-world analogy.
    3. Keep the explanation concise (under 150 words).
    4. Use a friendly, encouraging tone.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Text to explain: "${text}"`,
        config: {
            systemInstruction: systemPrompt,
            temperature: 0.7,
        }
    });

    return response.text || "I couldn't generate an explanation for this section.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Sorry, I encountered an error while trying to explain this text. Please try again.";
  }
};
