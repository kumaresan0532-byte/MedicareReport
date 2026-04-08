import React, { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { 
  Activity, 
  FileText, 
  Image as ImageIcon, 
  User, 
  Upload, 
  X, 
  ChevronRight, 
  Loader2, 
  ClipboardCheck,
  AlertCircle,
  Stethoscope,
  Download,
  Printer
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Toaster, toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";

import { generateMedicalReport, type PatientInfo, type MedicalReport } from "@/lib/gemini";
import { cn } from "@/lib/utils";

interface FileWithPreview extends File {
  preview: string;
}

export default function App() {
  const [patientInfo, setPatientInfo] = useState<PatientInfo>({
    name: "",
    age: "",
    gender: "",
    symptoms: "",
    history: "",
  });
  const [labResults, setLabResults] = useState("");
  const [images, setImages] = useState<FileWithPreview[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [report, setReport] = useState<MedicalReport | null>(null);
  const [activeTab, setActiveTab] = useState("patient");

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles = acceptedFiles.map(file => Object.assign(file, {
      preview: URL.createObjectURL(file)
    })) as FileWithPreview[];
    
    setImages(prev => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp']
    }
  } as any);

  const removeImage = (index: number) => {
    setImages(prev => {
      const newImages = [...prev];
      URL.revokeObjectURL(newImages[index].preview);
      newImages.splice(index, 1);
      return newImages;
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setPatientInfo(prev => ({ ...prev, [name]: value }));
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleGenerate = async () => {
    if (!patientInfo.name || !patientInfo.age) {
      toast.error("Please fill in basic patient details");
      setActiveTab("patient");
      return;
    }

    if (images.length === 0 && !labResults) {
      toast.error("Please provide at least one image or lab result");
      return;
    }

    setIsGenerating(true);
    setReport(null);

    try {
      const imageParts = await Promise.all(images.map(async (file) => ({
        data: await fileToBase64(file),
        mimeType: file.type,
      })));

      const result = await generateMedicalReport(patientInfo, labResults, imageParts);
      setReport(result);
      toast.success("Report generated successfully");
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate report. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const resetForm = () => {
    setPatientInfo({ name: "", age: "", gender: "", symptoms: "", history: "" });
    setLabResults("");
    setImages([]);
    setReport(null);
    setActiveTab("patient");
  };

  return (
    <div 
      className="min-h-screen font-sans text-slate-900"
      style={{
        backgroundImage: 'url(/background.png)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      <Toaster position="top-center" />
      
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img 
              src="/logo.png" 
              alt="MedicareReport Logo" 
              className="h-12 w-12 object-contain"
            />
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">MedicareReport</h1>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Clinical Assistant</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="hidden sm:flex items-center gap-1 border-blue-100 bg-blue-50 text-blue-700">
              <div className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
              AI System Active
            </Badge>
            <Button variant="ghost" size="icon" className="rounded-full">
              <User className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          
          {/* Left Column: Inputs */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="border-slate-200 shadow-sm overflow-hidden">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <CardHeader className="bg-slate-50/50 pb-0">
                  <TabsList className="grid w-full grid-cols-3 bg-slate-100/50">
                    <TabsTrigger value="patient" className="data-[state=active]:bg-white">
                      <User className="mr-2 h-4 w-4" /> Patient
                    </TabsTrigger>
                    <TabsTrigger value="images" className="data-[state=active]:bg-white">
                      <ImageIcon className="mr-2 h-4 w-4" /> Images
                    </TabsTrigger>
                    <TabsTrigger value="labs" className="data-[state=active]:bg-white">
                      <FileText className="mr-2 h-4 w-4" /> Labs
                    </TabsTrigger>
                  </TabsList>
                </CardHeader>
                
                <CardContent className="pt-6">
                  <AnimatePresence mode="wait">
                    <TabsContent value="patient" className="mt-0 space-y-4">
                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        className="space-y-4"
                      >
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="name">Full Name</Label>
                            <Input 
                              id="name" 
                              name="name" 
                              placeholder="John Doe" 
                              value={patientInfo.name}
                              onChange={handleInputChange}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="age">Age</Label>
                            <Input 
                              id="age" 
                              name="age" 
                              type="number" 
                              placeholder="45" 
                              value={patientInfo.age}
                              onChange={handleInputChange}
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="gender">Gender</Label>
                          <select 
                            id="gender" 
                            name="gender"
                            className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            value={patientInfo.gender}
                            onChange={(e) => setPatientInfo(prev => ({ ...prev, gender: e.target.value }))}
                          >
                            <option value="">Select Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="symptoms">Current Symptoms</Label>
                          <Textarea 
                            id="symptoms" 
                            name="symptoms" 
                            placeholder="Describe current symptoms..." 
                            className="min-h-[100px]"
                            value={patientInfo.symptoms}
                            onChange={handleInputChange}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="history">Medical History</Label>
                          <Textarea 
                            id="history" 
                            name="history" 
                            placeholder="Relevant medical history..." 
                            className="min-h-[100px]"
                            value={patientInfo.history}
                            onChange={handleInputChange}
                          />
                        </div>
                        <Button 
                          className="w-full bg-blue-600 hover:bg-blue-700" 
                          onClick={() => setActiveTab("images")}
                        >
                          Next: Upload Images <ChevronRight className="ml-2 h-4 w-4" />
                        </Button>
                      </motion.div>
                    </TabsContent>

                    <TabsContent value="images" className="mt-0 space-y-4">
                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        className="space-y-4"
                      >
                        <div 
                          {...getRootProps()} 
                          className={cn(
                            "border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer",
                            isDragActive ? "border-blue-500 bg-blue-50" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                          )}
                        >
                          <input {...getInputProps()} />
                          <div className="flex flex-col items-center gap-2">
                            <div className="p-3 rounded-full bg-slate-100 text-slate-500">
                              <Upload className="h-6 w-6" />
                            </div>
                            <p className="text-sm font-medium">Drag & drop images here, or click to select</p>
                            <p className="text-xs text-slate-400">Supports X-ray, MRI, CT (JPG, PNG, WebP)</p>
                          </div>
                        </div>

                        {images.length > 0 && (
                          <div className="grid grid-cols-3 gap-3">
                            {images.map((file, index) => (
                              <div key={index} className="group relative aspect-square rounded-lg border overflow-hidden bg-slate-100">
                                <img 
                                  src={file.preview} 
                                  alt="Preview" 
                                  className="h-full w-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                                <button 
                                  onClick={() => removeImage(index)}
                                  className="absolute top-1 right-1 p-1 rounded-full bg-red-500 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        <Button 
                          className="w-full bg-blue-600 hover:bg-blue-700" 
                          onClick={() => setActiveTab("labs")}
                        >
                          Next: Lab Results <ChevronRight className="ml-2 h-4 w-4" />
                        </Button>
                      </motion.div>
                    </TabsContent>

                    <TabsContent value="labs" className="mt-0 space-y-4">
                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        className="space-y-4"
                      >
                        <div className="space-y-2">
                          <Label htmlFor="labResults">Laboratory Data</Label>
                          <Textarea 
                            id="labResults" 
                            placeholder="Paste laboratory test results here (e.g., Blood work, Biopsy reports)..." 
                            className="min-h-[300px] font-mono text-sm"
                            value={labResults}
                            onChange={(e) => setLabResults(e.target.value)}
                          />
                        </div>
                        <Button 
                          className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-lg font-semibold shadow-lg shadow-blue-200"
                          onClick={handleGenerate}
                          disabled={isGenerating}
                        >
                          {isGenerating ? (
                            <>
                              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                              Analyzing Clinical Data...
                            </>
                          ) : (
                            <>
                              <ClipboardCheck className="mr-2 h-5 w-5" />
                              Generate Medical Report
                            </>
                          )}
                        </Button>
                      </motion.div>
                    </TabsContent>
                  </AnimatePresence>
                </CardContent>
              </Tabs>
            </Card>

            <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 flex gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-amber-900">Medical Disclaimer</p>
                <p className="text-xs text-amber-700 leading-relaxed">
                  This tool is for educational and clinical support purposes only. All AI-generated findings must be verified by a certified medical professional before any clinical decisions are made.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-7">
            <Card className="h-full border-slate-200 shadow-sm flex flex-col min-h-[600px]">
              <CardHeader className="border-b bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2">
                      <Stethoscope className="h-5 w-5 text-blue-600" />
                      Clinical Report
                    </CardTitle>
                    <CardDescription>Structured analysis of patient data and imaging</CardDescription>
                  </div>
                  {report && (
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => window.print()}>
                        <Printer className="h-4 w-4 mr-2" /> Print
                      </Button>
                      <Button variant="outline" size="sm">
                        <Download className="h-4 w-4 mr-2" /> Export
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              
              <CardContent className="flex-1 p-0 overflow-hidden">
                <ScrollArea className="h-full p-6">
                  {!report && !isGenerating && (
                    <div className="flex flex-col items-center justify-center h-[400px] text-center space-y-4 opacity-40">
                      <div className="p-6 rounded-full bg-slate-100">
                        <FileText className="h-12 w-12 text-slate-400" />
                      </div>
                      <div className="max-w-xs">
                        <p className="text-lg font-medium">No Report Generated</p>
                        <p className="text-sm">Fill in the patient information and upload diagnostic data to generate a clinical report.</p>
                      </div>
                    </div>
                  )}

                  {isGenerating && (
                    <div className="space-y-8 py-4">
                      <div className="space-y-3">
                        <Skeleton className="h-4 w-1/4" />
                        <Skeleton className="h-10 w-full" />
                      </div>
                      <div className="space-y-3">
                        <Skeleton className="h-4 w-1/4" />
                        <Skeleton className="h-32 w-full" />
                      </div>
                      <div className="space-y-3">
                        <Skeleton className="h-4 w-1/4" />
                        <Skeleton className="h-48 w-full" />
                      </div>
                      <div className="flex flex-col items-center justify-center py-10 space-y-4">
                        <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
                        <p className="text-sm font-medium text-slate-500 animate-pulse">
                          Gemini is analyzing multimodal inputs...
                        </p>
                      </div>
                    </div>
                  )}

                  {report && (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-8 print:space-y-6"
                    >
                      <div className="text-center space-y-2 pb-6 border-b border-slate-200">
                        <h1 className="text-2xl font-bold text-slate-900">Medical Report</h1>
                        <p className="text-lg text-slate-600">Patient: {patientInfo.name || 'N/A'}</p>
                      </div>

                      <section className="space-y-3">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-blue-600">Patient Details</h3>
                        <div className="p-4 rounded-lg bg-slate-50 border border-slate-100 whitespace-pre-wrap text-slate-700 leading-relaxed">
                          {report.patientDetails}
                        </div>
                      </section>

                      <section className="space-y-3">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-blue-600">Examination Type</h3>
                        <div className="p-4 rounded-lg bg-slate-50 border border-slate-100 text-slate-700 font-semibold">
                          {report.examinationType}
                        </div>
                      </section>

                      <section className="space-y-3">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-blue-600">Findings</h3>
                        <div className="p-4 rounded-lg bg-slate-50 border border-slate-100 whitespace-pre-wrap text-slate-700 leading-relaxed">
                          {report.findings}
                        </div>
                      </section>

                      <section className="space-y-3">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-blue-600">Impression</h3>
                        <div className="p-4 rounded-lg bg-blue-50 border border-blue-100 whitespace-pre-wrap text-blue-900 font-medium leading-relaxed">
                          {report.impression}
                        </div>
                      </section>

                      <section className="space-y-3">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-blue-600">Recommendations</h3>
                        <div className="p-4 rounded-lg bg-slate-50 border border-slate-100 whitespace-pre-wrap text-slate-700 leading-relaxed">
                          {report.recommendations}
                        </div>
                      </section>

                      <Separator />

                      <div className="p-4 rounded-lg border border-red-100 bg-red-50 text-red-800 text-xs italic">
                        Disclaimer: This report is AI-generated and requires validation by a certified medical professional. It is intended to support, not replace, clinical judgment.
                      </div>
                    </motion.div>
                  )}
                </ScrollArea>
              </CardContent>
              
              {report && (
                <CardFooter className="border-t bg-slate-50/50 py-4">
                  <Button variant="ghost" className="w-full text-slate-500" onClick={resetForm}>
                    Start New Analysis
                  </Button>
                </CardFooter>
              )}
            </Card>
          </div>
        </div>
      </main>

      <footer className="mt-auto border-t py-8 bg-white">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-sm text-slate-500">
            &copy; 2026 MedicareReport Clinical Systems. All rights reserved.
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Powered by Gemini Multimodal Intelligence
          </p>
        </div>
      </footer>
    </div>
  );
}
