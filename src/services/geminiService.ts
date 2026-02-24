import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const dentalAnalysisSchema = {
  type: Type.OBJECT,
  properties: {
    facialAffectAnalysis: {
      type: Type.OBJECT,
      properties: {
        stressMarkers: { type: Type.ARRAY, items: { type: Type.STRING } },
        jawTension: { type: Type.STRING },
        eyeWidening: { type: Type.BOOLEAN },
        posture: { type: Type.STRING },
        emotionalBaseline: { type: Type.STRING, enum: ["Calm", "Anxious", "Fearful"] },
      },
      required: ["stressMarkers", "jawTension", "eyeWidening", "posture", "emotionalBaseline"],
    },
    dentalVisualExamination: {
      type: Type.OBJECT,
      properties: {
        plaqueAccumulation: { type: Type.STRING },
        gumHealth: { type: Type.STRING },
        discoloration: { type: Type.STRING },
        caries: { type: Type.STRING },
        alignment: { type: Type.STRING },
        enamelWear: { type: Type.STRING },
        tartar: { type: Type.STRING },
        bleeding: { type: Type.STRING },
        hygieneLevel: { type: Type.STRING, enum: ["Good", "Fair", "Poor"] },
      },
      required: ["plaqueAccumulation", "gumHealth", "discoloration", "caries", "alignment", "enamelWear", "tartar", "bleeding", "hygieneLevel"],
    },
    riskPrediction: {
      type: Type.OBJECT,
      properties: {
        cariesRisk: { type: Type.STRING, enum: ["Low", "Moderate", "High"] },
        periodontalRisk: { type: Type.STRING, enum: ["Low", "Moderate", "High"] },
        anxietyLevel: { type: Type.STRING, enum: ["Low", "Moderate", "High"] },
      },
      required: ["cariesRisk", "periodontalRisk", "anxietyLevel"],
    },
    summary: {
      type: Type.OBJECT,
      properties: {
        clinicalImpression: { type: Type.STRING },
        behavioralImpression: { type: Type.STRING },
        recommendedAction: { type: Type.STRING },
      },
      required: ["clinicalImpression", "behavioralImpression", "recommendedAction"],
    },
  },
  required: ["facialAffectAnalysis", "dentalVisualExamination", "riskPrediction", "summary"],
};

export async function analyzeDentalImage(base64Image: string, patientDetails?: { 
  name: string; 
  age: string; 
  gender: string; 
  reasonForVisit: string; 
  dentalHistory: string;
  das: number;
  pcs: number;
  hygiene: number;
  compliance: number;
}) {
  const model = "gemini-3-flash-preview";
  
  let patientContext = "";
  if (patientDetails) {
    patientContext = `
Patient Context:
- Name: ${patientDetails.name}
- Age: ${patientDetails.age}
- Gender: ${patientDetails.gender}
- Reason for Visit: ${patientDetails.reasonForVisit}
- Dental History: ${patientDetails.dentalHistory || "None provided"}

Metric Quantization:
- Dental Anxiety Scale (DAS): ${patientDetails.das}/20
- Pain Catastrophizing (PCS): ${patientDetails.pcs}/52
- Oral Hygiene Efficacy: ${patientDetails.hygiene}/100
- Clinical Compliance Rate: ${patientDetails.compliance}/100
`;
  }

  const prompt = `You are an advanced AI Dental and Behavioral Vision System.
Analyze the provided patient image.${patientContext}

Perform:
1. Facial Affect Analysis (stress, jaw tension, eye widening, posture, emotional baseline).
2. Dental Visual Examination (plaque, gum redness, tooth discoloration, caries, alignment, enamel wear, tartar, bleeding, hygiene level).
3. Risk Prediction (Caries, Periodontal, Anxiety).
4. Generate Clinical Impression, Behavioral Impression, and Recommended Next Clinical Action.

Use medical terminology. Be precise and professional. Do not exaggerate beyond visible evidence. If unclear, mention "visual confirmation required via clinical examination".`;

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        { text: prompt },
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: base64Image,
          },
        },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: dentalAnalysisSchema,
    },
  });

  return JSON.parse(response.text || "{}");
}
