export interface PatientInfo {
  name: string;
  age: string;
  gender: string;
  symptoms: string;
  history: string;
}

export interface MedicalReport {
  patientDetails: string;
  examinationType: string;
  findings: string;
  impression: string;
  recommendations: string;
}

export async function generateMedicalReport(
  patientInfo: PatientInfo,
  labResults: string,
  images: { data: string; mimeType: string }[]
): Promise<MedicalReport> {
  const response = await fetch('/api/generate-report', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ patientInfo, labResults, images }),
  });

  if (!response.ok) {
    let errorMsg = `Server error: ${response.statusText}`;
    try {
      const errorData = await response.json();
      if (errorData?.error) errorMsg = errorData.error;
    } catch (e) {
      // Ignore JSON parse error if response is not JSON
    }
    throw new Error(errorMsg);
  }

  const result = await response.json();
  return result as MedicalReport;
}
