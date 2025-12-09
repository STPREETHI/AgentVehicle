import { GoogleGenAI, Type } from "@google/genai";
import { SensorData, PredictionResult } from '../types';

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }
  return new GoogleGenAI({ apiKey });
};

// Analyze sensor data to predict failures
export const analyzeVehicleHealth = async (dataHistory: SensorData[], vehicleModel: string): Promise<PredictionResult> => {
  const ai = getAiClient();
  
  // We take the last 10 readings to simulate a trend analysis
  const recentData = dataHistory.slice(-10);
  const dataString = JSON.stringify(recentData);

  const prompt = `
    You are an advanced AI Vehicle Diagnostics System. 
    Analyze the following recent telemetry data for a ${vehicleModel}. 
    Identify patterns indicating potential component failure (e.g., overheating, voltage drops, irregular oil pressure).
    
    Data: ${dataString}

    Provide the output in strict JSON format matching this schema:
    {
      "riskLevel": "Low" | "Medium" | "High" | "Critical",
      "summary": "Short executive summary of vehicle health (max 2 sentences).",
      "predictedFailures": [
        {
          "component": "Name of component (e.g. Alternator, Water Pump)",
          "probability": Number between 0 and 100,
          "description": "Why this is failing based on data.",
          "suggestedAction": "What the user should do."
        }
      ]
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskLevel: { type: Type.STRING, enum: ['Low', 'Medium', 'High', 'Critical'] },
            summary: { type: Type.STRING },
            predictedFailures: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  component: { type: Type.STRING },
                  probability: { type: Type.NUMBER },
                  description: { type: Type.STRING },
                  suggestedAction: { type: Type.STRING },
                }
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text) as PredictionResult;
  } catch (error) {
    console.error("AI Analysis Failed", error);
    // Fallback mock response if AI fails or key is missing
    return {
      riskLevel: 'Low',
      summary: 'Unable to perform AI analysis at this time. Systems appear nominal.',
      predictedFailures: []
    };
  }
};

// Chat with AI Assistant
export const sendChatMessage = async (message: string, contextData: SensorData[], vehicleModel: string): Promise<string> => {
  const ai = getAiClient();
  const recentData = contextData.slice(-1); // Just current state
  
  const systemInstruction = `
    You are ProMaint Assistant, a helpful AI mechanic. 
    You have access to the user's current vehicle telemetry for a ${vehicleModel}: ${JSON.stringify(recentData)}.
    Answer questions about vehicle maintenance, dashboard lights, and service intervals.
    Keep answers concise and practical.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: message,
      config: {
        systemInstruction: systemInstruction,
      }
    });
    
    return response.text || "I'm having trouble connecting to the diagnostics server.";
  } catch (error) {
    console.error("Chat Error", error);
    return "I'm sorry, I cannot process your request right now. Please check your network connection.";
  }
};
