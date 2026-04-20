import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    insights: { type: Type.STRING, description: "Detailed Markdown-formatted business insights, data trends, and data quality observations based on the statistical summary." },
    charts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: "Chart title" },
          type: { type: Type.STRING, description: "Must be 'bar', 'line', or 'pie'" },
          xAxisKey: { type: Type.STRING, description: "The categorical column name for the X axis or slices" },
          dataKeys: { type: Type.ARRAY, items: { type: Type.STRING }, description: "The numeric column names to plot on the Y axis or slices" },
          aggregationMode: { type: Type.STRING, description: "Either 'sum' or 'average'" }
        },
        required: ["title", "type", "xAxisKey", "dataKeys", "aggregationMode"]
      }
    }
  },
  required: ["insights", "charts"]
};

export async function generateDataInsights(summary: any) {
  const prompt = `You are an expert Data Analyst and Data Scientist. 
I have uploaded a CSV dataset and ran an initial python analysis to extract its schema and statistics.
Here is the statistical summary of the dataset:

${JSON.stringify(summary, null, 2)}

Analyze this summary and provide:
1. Detailed business insights and data quality observations (formatted as markdown). What stands out? What are the key takeaways?
2. Suggestions for 2 to 4 charts that would best visualize the key trends in this data. For each chart, specify whether it should be a 'bar', 'line', or 'pie' chart, which column to group by (xAxisKey), which numeric columns to aggregate (dataKeys), and whether to 'sum' or 'average' the values.

Ensure the suggested data keys exactly match the column names provided in the summary. Prefer numeric columns for dataKeys and categorical/string columns for xAxisKey.`;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: responseSchema,
      temperature: 0.2
    }
  });

  return JSON.parse(response.text || "{}");
}
