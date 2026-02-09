
import { GoogleGenAI, Type } from "@google/genai";
import { Tender, Bid, BidEvaluation, FeatureScore } from "../types";
import { WEIGHTS } from "../constants";

export interface FilePart {
  data: string;
  mimeType: string;
}

const EVALUATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    featureScores: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          featureId: { type: Type.STRING },
          name: { type: Type.STRING },
          score: { type: Type.NUMBER, description: "Score 0-10 based on feature alignment" }
        },
        required: ["featureId", "name", "score"]
      }
    },
    situationRelevance: { type: Type.NUMBER, description: "Score 0-100 for urgency/case fit" },
    timelineFeasibility: { type: Type.NUMBER, description: "Score 0-100 for schedule realism" },
    completeness: { type: Type.NUMBER, description: "Score 0-100 for detail and professionalism" },
    explanation: { type: Type.STRING, description: "Explain why this bid is better than competitors and how it specifically solves the need." }
  },
  required: ["featureScores", "situationRelevance", "timelineFeasibility", "completeness", "explanation"]
};

const TENDER_EXTRACTION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    description: { type: Type.STRING },
    situation: { type: Type.STRING },
    category: { type: Type.STRING },
    minBudget: { type: Type.NUMBER },
    maxBudget: { type: Type.NUMBER },
    requiredDays: { type: Type.NUMBER },
    features: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          priority: { type: Type.NUMBER, description: "1-10 priority" }
        },
        required: ["name", "priority"]
      }
    }
  },
  required: ["title", "description", "situation", "category", "minBudget", "maxBudget", "features"]
};

const BID_EXTRACTION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    solution: { type: Type.STRING },
    fitExplanation: { type: Type.STRING },
    quotation: { type: Type.NUMBER },
    timeline: { type: Type.STRING }
  },
  required: ["solution", "fitExplanation", "quotation", "timeline"]
};

export async function extractTenderData(files: FilePart[]) {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = "Extract tender details from these documents. Synthesize information across all provided files. If information is missing, provide a logical estimation based on the context.";
  
  const parts = files.map(f => ({ inlineData: { data: f.data, mimeType: f.mimeType } }));
  parts.push({ text: prompt } as any);

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: parts as any }],
    config: {
      responseMimeType: "application/json",
      responseSchema: TENDER_EXTRACTION_SCHEMA
    }
  });

  return JSON.parse(response.text.trim());
}

export async function extractBidData(files: FilePart[], tenderContext: string) {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Extract proposal details from these documents addressing the following tender: ${tenderContext}. Synthesize a complete bid from the provided files.`;
  
  const parts = files.map(f => ({ inlineData: { data: f.data, mimeType: f.mimeType } }));
  parts.push({ text: prompt } as any);

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: parts as any }],
    config: {
      responseMimeType: "application/json",
      responseSchema: BID_EXTRACTION_SCHEMA
    }
  });

  return JSON.parse(response.text.trim());
}

export async function evaluateBid(tender: Tender, bid: Bid): Promise<BidEvaluation> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const costScore = calculateCostScore(tender, bid.quotation);
  const featuresList = tender.features.map(f => `- [ID: ${f.id}] ${f.name} (Priority: ${f.priority}/10)`).join('\n');

  const prompt = `
    ROLE: Expert Procurement Auditor.
    OBJECTIVE: Evaluate a vendor's bid against specific project requirements.
    
    PROJECT INFO:
    Title: ${tender.title}
    Context: ${tender.description}
    Use-Case/Urgency: ${tender.situation}
    Budget: ${tender.currency} ${tender.minBudget} - ${tender.maxBudget}
    Deadline for Completion: ${tender.requiredBy}
    
    MANDATORY REQUIREMENTS:
    ${featuresList}

    VENDOR BID:
    Solution: ${bid.solution}
    Alignment Strategy: ${bid.fitExplanation}
    Financial Quote: ${bid.currency} ${bid.quotation}
    Duration: ${bid.timeline}

    SCORING RULES (0-100):
    1. Requirement Match (30% weight)
    2. Situation Relevance (25% weight)
    3. Cost Efficiency (20% weight - already calculated as ${costScore})
    4. Timeline Feasibility (15% weight)
    5. Completeness (10% weight)

    Output the scores for criteria 1, 2, 4, and 5. Provide a clear, comparative explanation.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: EVALUATION_SCHEMA,
        systemInstruction: "You are an objective AI auditor."
      }
    });

    const result = JSON.parse(response.text.trim());
    
    let weightedSum = 0;
    let totalPossibleWeight = 0;
    result.featureScores.forEach((fs: FeatureScore) => {
      const weight = tender.features.find(tf => tf.id === fs.featureId)?.priority || 5;
      weightedSum += (fs.score * weight);
      totalPossibleWeight += (10 * weight);
    });
    
    const requirementMatch = totalPossibleWeight > 0 
      ? Math.round((weightedSum / totalPossibleWeight) * 100)
      : 0;

    const totalScore = 
      (requirementMatch * WEIGHTS.REQUIREMENT_MATCH) +
      (result.situationRelevance * WEIGHTS.SITUATION_RELEVANCE) +
      (costScore * WEIGHTS.COST_EFFICIENCY) +
      (result.timelineFeasibility * WEIGHTS.TIMELINE_FEASIBILITY) +
      (result.completeness * WEIGHTS.COMPLETENESS);

    return {
      totalScore: Math.round(totalScore),
      criteria: {
        requirementMatch,
        situationRelevance: result.situationRelevance,
        costEfficiency: costScore,
        timelineFeasibility: result.timelineFeasibility,
        completeness: result.completeness
      },
      featureScores: result.featureScores,
      explanation: result.explanation
    };
  } catch (error) {
    console.error("AI Evaluation failed", error);
    return {
      totalScore: 50,
      criteria: { requirementMatch: 50, situationRelevance: 50, costEfficiency: costScore, timelineFeasibility: 50, completeness: 50 },
      featureScores: tender.features.map(f => ({ featureId: f.id, name: f.name, score: 5 })),
      explanation: "Evaluation failed. Manual review recommended."
    };
  }
}

function calculateCostScore(tender: Tender, quotation: number): number {
  if (quotation <= tender.minBudget) return 100;
  if (quotation >= tender.maxBudget) return 0;
  const range = tender.maxBudget - tender.minBudget;
  if (range <= 0) return 100;
  return Math.round(100 - ((quotation - tender.minBudget) / range) * 100);
}
