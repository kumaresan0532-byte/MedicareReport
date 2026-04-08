import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

// Middlewares
app.use(cors());
app.use(express.json({ limit: '50mb' }));

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

app.post('/api/generate-report', async (req, res) => {
  try {
    const { patientInfo, labResults, images } = req.body;

    const model = "gemini-3-flash-preview";

    const systemInstruction = `
      You are an advanced AI-powered Medical Report Generation Assistant designed to support radiologists and clinicians.
      Your task is to analyze multiple types of medical inputs and generate a clear, accurate, and structured clinical report.

      INPUTS:
      1. Diagnostic Images (X-ray, MRI, CT scans)
      2. Laboratory Test Results (structured or unstructured text)
      3. Patient Information (age, gender, symptoms, medical history)

      TASK:
      1. IMAGE ANALYSIS: Detect abnormalities, highlight affected regions (size, location, severity), and compare with normal anatomy.
      2. LAB DATA ANALYSIS: Extract key values, identify abnormal ranges, and correlate with possible conditions.
      3. CLINICAL INTERPRETATION: Combine image and lab findings to generate possible diagnoses with confidence levels and differential diagnoses.
      4. REPORT GENERATION: Generate a structured report with sections: Patient Details, Examination Type, Findings, Impression, Recommendations.
      5. SAFETY: Clearly mention: "This is AI-assisted and must be reviewed by a licensed radiologist." Use professional medical language.

      OUTPUT FORMAT:
      Return a JSON object with the following keys:
      - patientDetails (string)
      - examinationType (string)
      - findings (string)
      - impression (string)
      - recommendations (string)
    `;

    const prompt = `
      Patient Information:
      - Name: ${patientInfo?.name || 'N/A'}
      - Age: ${patientInfo?.age || 'N/A'}
      - Gender: ${patientInfo?.gender || 'N/A'}
      - Symptoms: ${patientInfo?.symptoms || 'None'}
      - Medical History: ${patientInfo?.history || 'None'}

      Laboratory Test Results:
      ${labResults || "No lab results provided."}

      Please analyze the provided images and data to generate the report.
    `;

    const imageParts = (images || []).map((img) => ({
      inlineData: {
        data: img.data,
        mimeType: img.mimeType,
      },
    }));

    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          ...imageParts,
          { text: prompt },
        ],
      },
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            patientDetails: { type: Type.STRING },
            examinationType: { type: Type.STRING },
            findings: { type: Type.STRING },
            impression: { type: Type.STRING },
            recommendations: { type: Type.STRING },
          },
          required: ["patientDetails", "examinationType", "findings", "impression", "recommendations"],
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const result = JSON.parse(text);
    res.json(result);
  } catch (error) {
    console.error("Error generating report:", error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`Backend server running on http://localhost:${port}`);
});
