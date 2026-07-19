import React, { useState, useEffect, useRef } from "react";
import { 
  Mic, 
  MicOff, 
  Sparkles, 
  Save, 
  Download, 
  CheckCircle, 
  AlertCircle, 
  RefreshCw, 
  Lock, 
  Printer, 
  X, 
  User, 
  FileText, 
  Clipboard, 
  Stethoscope 
} from "lucide-react";
import { jsPDF } from "jspdf";
import { createClient } from "@supabase/supabase-js";

// Initialize Supabase Client
const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || "";
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || (import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY || "";
const supabase = (supabaseUrl && supabaseAnonKey) ? createClient(supabaseUrl, supabaseAnonKey) : null;

interface ConsultationDashboardProps {
  profile: {
    id: string;
    has_ai_access: boolean;
    role?: string;
    full_name?: string;
    cabinet_id?: string;
    signature_url?: string;
    stamp_text?: string;
    [key: string]: any;
  } | null;
  patientId: string;
  appointmentId: string;
  initialSynthesis?: string;
  initialTreatment?: string;
  initialDiagnosis?: string;
  initialExams?: string;
  initialInstructions?: string;
  onSynthesisChange?: (val: string) => void;
  onTreatmentChange?: (val: string) => void;
  onDiagnosisChange?: (val: string) => void;
  onExamsChange?: (val: string) => void;
  onInstructionsChange?: (val: string) => void;
}

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  birth_date: string;
  gender: string;
  blood_group: string;
}

export default function ConsultationDashboard({ 
  profile, 
  patientId, 
  appointmentId,
  initialSynthesis = "",
  initialTreatment = "",
  initialDiagnosis = "",
  initialExams = "",
  initialInstructions = "",
  onSynthesisChange,
  onTreatmentChange,
  onDiagnosisChange,
  onExamsChange,
  onInstructionsChange
}: ConsultationDashboardProps) {
  const userProfile = profile;

  // 1. Log Console as strictly requested
  console.log("Rôle du médecin connecté :", userProfile?.role, "Accès IA :", userProfile?.has_ai_access);

  // States for the 5 clinical tabs
  const [ai_summary, setAiSummary] = useState(initialSynthesis);
  const [treatment, setTreatment] = useState(initialTreatment);
  const [diagnosis, setDiagnosis] = useState(initialDiagnosis);
  const [exams, setExams] = useState(initialExams);
  const [instructions, setInstructions] = useState(initialInstructions);

  // Auto-sync states if props change
  useEffect(() => {
    if (initialSynthesis !== undefined) setAiSummary(initialSynthesis);
  }, [initialSynthesis]);

  useEffect(() => {
    if (initialTreatment !== undefined) setTreatment(initialTreatment);
  }, [initialTreatment]);

  useEffect(() => {
    if (initialDiagnosis !== undefined) setDiagnosis(initialDiagnosis);
  }, [initialDiagnosis]);

  useEffect(() => {
    if (initialExams !== undefined) setExams(initialExams);
  }, [initialExams]);

  useEffect(() => {
    if (initialInstructions !== undefined) setInstructions(initialInstructions);
  }, [initialInstructions]);

  // Wrapper handlers to propagate edits back to App.tsx
  const handleAiSummaryChange = (val: string) => {
    setAiSummary(val);
    if (onSynthesisChange) onSynthesisChange(val);
  };

  const handleTreatmentChange = (val: string) => {
    setTreatment(val);
    if (onTreatmentChange) onTreatmentChange(val);
  };

  const handleDiagnosisChange = (val: string) => {
    setDiagnosis(val);
    if (onDiagnosisChange) onDiagnosisChange(val);
  };

  const handleExamsChange = (val: string) => {
    setExams(val);
    if (onExamsChange) onExamsChange(val);
  };

  const handleInstructionsChange = (val: string) => {
    setInstructions(val);
    if (onInstructionsChange) onInstructionsChange(val);
  };

  // Premium raw dictation text & recording states
  const [raw_transcript, setRawTranscript] = useState("");
  const [isGlobalRecording, setIsGlobalRecording] = useState(false);
  
  // Standard tab-level speech recognition states
  const [recordingField, setRecordingField] = useState<string | null>(null);

  // UI state managers
  const [activeTab, setActiveTab] = useState("synthesis");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  
  // Finalization Screen State
  const [showFinalization, setShowFinalization] = useState(false);
  const [patientData, setPatientData] = useState<Patient | null>(null);
  const [isFetchingPatient, setIsFetchingPatient] = useState(false);

  // Session-based Signature and Stamp states (never stored in Database)
  const [sessionSignature, setSessionSignature] = useState<string | null>(null);
  const [sessionStamp, setSessionStamp] = useState<string | null>(null);
  const [showOfficialPreview, setShowOfficialPreview] = useState(false);

  useEffect(() => {
    // Sync session signature and stamp
    setSessionSignature(sessionStorage.getItem("session_doctor_signature"));
    setSessionStamp(sessionStorage.getItem("session_doctor_stamp"));
  }, [showFinalization]);

  // References to the active SpeechRecognition instances
  const recognitionRef = useRef<any>(null);
  const globalRecognitionRef = useRef<any>(null);

  const SpeechRecognitionAPI =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

  // Fetch patient data on mount or when patientId changes
  useEffect(() => {
    async function fetchPatient() {
      if (!patientId || !supabase) return;
      setIsFetchingPatient(true);
      try {
        const { data, error } = await supabase
          .from("patients")
          .select("*")
          .eq("id", patientId)
          .single();
        
        if (error) throw error;
        setPatientData(data);
      } catch (err) {
        console.error("Error fetching patient data:", err);
      } finally {
        setIsFetchingPatient(false);
      }
    }
    fetchPatient();
  }, [patientId]);

  // Clean up any speech recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
      if (globalRecognitionRef.current) globalRecognitionRef.current.stop();
    };
  }, []);

  // Calculate Age helper
  const calculateAge = (birthDate: string) => {
    if (!birthDate) return "N/A";
    const birth = new Date(birthDate);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  // Standard Voice Recognition per field
  const handleToggleFieldMicrophone = (fieldId: string, currentText: string, setText: (val: string) => void) => {
    if (!SpeechRecognitionAPI) {
      alert("La reconnaissance vocale native n'est pas supportée par ce navigateur.");
      return;
    }

    if (recordingField === fieldId) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setRecordingField(null);
      return;
    }

    if (recognitionRef.current) recognitionRef.current.stop();
    if (globalRecognitionRef.current) {
      globalRecognitionRef.current.stop();
      setIsGlobalRecording(false);
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.lang = "fr-FR";
      recognition.interimResults = false;
      recognition.continuous = false;

      recognition.onstart = () => {
        setRecordingField(fieldId);
      };

      recognition.onerror = (event: any) => {
        console.error("Speech error:", event.error);
        setRecordingField(null);
      };

      recognition.onend = () => {
        setRecordingField(null);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          const space = currentText.trim() ? " " : "";
          setText(currentText + space + transcript);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error("Speech initialization error:", err);
      setRecordingField(null);
    }
  };

  // Global Premium voice recorder
  const handleToggleGlobalMicrophone = () => {
    if (!SpeechRecognitionAPI) {
      alert("La reconnaissance vocale native n'est pas supportée par ce navigateur.");
      return;
    }

    if (isGlobalRecording) {
      if (globalRecognitionRef.current) globalRecognitionRef.current.stop();
      setIsGlobalRecording(false);
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setRecordingField(null);
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.lang = "fr-FR";
      recognition.interimResults = true;
      recognition.continuous = true;

      recognition.onstart = () => setIsGlobalRecording(true);
      recognition.onerror = (event: any) => {
        console.error("Global speech error:", event.error);
        setIsGlobalRecording(false);
      };
      recognition.onend = () => setIsGlobalRecording(false);
      recognition.onresult = (event: any) => {
        let finalTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + " ";
          }
        }
        if (finalTranscript) setRawTranscript(prev => prev + finalTranscript);
      };

      globalRecognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error("Global speech init error:", err);
      setIsGlobalRecording(false);
    }
  };

  const parseAIReport = (reportText: string) => {
    let extractedSynthesis = "";
    let extractedTreatment = "";
    let extractedDiagnosis = "";
    let extractedExams = "";
    let extractedInstructions = "";

    const sections = reportText.split(/###\s+/);
    for (const sec of sections) {
      const lines = sec.trim().split(/\r?\n/);
      if (lines.length === 0) continue;
      const header = lines[0].toUpperCase().trim().replace(/[^A-Z\s]/g, '');
      const body = lines.slice(1).join("\n").trim();

      if (header.includes("SYNTHÈSE CLINIQUE") || header.includes("SYNTHESE CLINIQUE")) extractedSynthesis = body;
      else if (header.includes("ORDONNANCE") || header.includes("TRAITEMENT")) extractedTreatment = body;
      else if (header.includes("COURRIER") || header.includes("REFERRAL")) extractedDiagnosis = body;
      else if (header.includes("EXAMEN") || header.includes("EXAMS")) extractedExams = body;
      else if (header.includes("CONSIGNE") || header.includes("INSTRUCTION")) extractedInstructions = body;
    }

    if (!extractedSynthesis && !extractedTreatment && !extractedDiagnosis && !extractedExams && !extractedInstructions) {
      extractedSynthesis = reportText;
    }

    if (extractedSynthesis) handleAiSummaryChange(extractedSynthesis);
    if (extractedTreatment) handleTreatmentChange(extractedTreatment);
    if (extractedDiagnosis) handleDiagnosisChange(extractedDiagnosis);
    if (extractedExams) handleExamsChange(extractedExams);
    if (extractedInstructions) handleInstructionsChange(extractedInstructions);
  };

  const handleGenerateWithAI = async () => {
    if (!raw_transcript.trim()) {
      alert("Veuillez d'abord enregistrer ou dicter des notes.");
      return;
    }

    setIsGenerating(true);
    setApiError(null);

    try {
      const response = await fetch("/api/generate-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: raw_transcript, mode: "consultation" })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Échec de l'analyse IA.");

      parseAIReport(data.report);
      setActiveTab("synthesis");
    } catch (err: any) {
      console.error("AI Generation error:", err);
      setApiError(err.message || "Erreur assistant IA.");
    } finally {
      setIsGenerating(false);
    }
  };

  // handlePrint logic
  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFillColor(16, 185, 129); 
      doc.rect(0, 0, 210, 8, "F");

      const cabinetName = userProfile?.full_name ? `Cabinet du Dr. ${userProfile.full_name}` : "Cabinet Médical";
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(15, 23, 42); 
      doc.text(cabinetName.toUpperCase(), 20, 25);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139); 
      doc.text("Ordonnance Médicale Officielle", 20, 31);
      doc.text(`Date : ${new Date().toLocaleDateString("fr-FR")}`, 140, 25);
      
      doc.setFillColor(248, 250, 252); 
      doc.setDrawColor(226, 232, 240); 
      doc.roundedRect(20, 38, 170, 22, 2, 2, "FD");
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85); 
      doc.text("DONNÉES PATIENT", 25, 44);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42); 
      const name = patientData ? `${patientData.first_name} ${patientData.last_name}` : "Non spécifié";
      const age = patientData ? calculateAge(patientData.birth_date) : "N/A";
      const gender = patientData ? (patientData.gender === "M" ? "Homme" : "Femme") : "N/A";
      doc.text(`Patient : ${name} (${age} ans) - Genre : ${gender}`, 25, 50);
      doc.text(`Groupe Sanguin : ${patientData?.blood_group || "N/A"}`, 25, 55);
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(16, 185, 129); 
      doc.text("PRESCRIPTIONS & TRAITEMENT", 20, 75);
      
      doc.setDrawColor(16, 185, 129); 
      doc.setLineWidth(0.5);
      doc.line(20, 78, 80, 78);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59); 
      
      const textToRender = treatment && treatment.trim() ? treatment : "Aucun traitement renseigné.";
      const splitText = doc.splitTextToSize(textToRender, 170);
      
      let yPosition = 86;
      const pageHeight = doc.internal.pageSize.height;
      
      for (const line of splitText) {
        if (yPosition > pageHeight - 60) {
          doc.addPage();
          doc.setFillColor(16, 185, 129);
          doc.rect(0, 0, 210, 8, "F");
          yPosition = 25;
        }
        doc.text(line, 20, yPosition);
        yPosition += 7;
      }
      
      // Footer / Signature
      yPosition += 15;
      if (yPosition > pageHeight - 60) {
        doc.addPage();
        doc.setFillColor(16, 185, 129);
        doc.rect(0, 0, 210, 8, "F");
        yPosition = 25;
      }
      
      doc.setDrawColor(226, 232, 240);
      doc.line(120, yPosition, 190, yPosition);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      doc.text("Cachet et Signature du Médecin", 120, yPosition + 5);
      
      const sessSig = sessionStorage.getItem("session_doctor_signature");
      const sessStmp = sessionStorage.getItem("session_doctor_stamp");

      if (sessSig) {
        try {
          doc.addImage(sessSig, "PNG", 120, yPosition + 8, 45, 15);
        } catch (err) {
          console.error("Erreur d'ajout de la signature au PDF:", err);
        }
      } else {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(239, 68, 68);
        doc.text("SIGNATURE NON CONFIGURÉE", 120, yPosition + 12);
        doc.setTextColor(0, 0, 0); // Reset color
      }

      if (sessStmp) {
        try {
          doc.addImage(sessStmp, "PNG", 25, yPosition + 2, 22, 22);
        } catch (err) {
          console.error("Erreur d'ajout du cachet au PDF:", err);
        }
      } else {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(7);
        doc.setTextColor(245, 158, 11);
        doc.text("CACHET PROFESSIONNEL NON CONFIGURÉ", 20, yPosition + 12);
        doc.setTextColor(0, 0, 0); // Reset color
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text(`Dr. ${userProfile?.full_name || "Généraliste"}`, 120, yPosition + 26);
      if (userProfile?.stamp_text) {
        doc.setFontSize(8);
        doc.text(userProfile.stamp_text, 120, yPosition + 31);
      }
      
      doc.save(`ordonnance_${name.replace(/\s+/g, '_')}.pdf`);
    } catch (pdfErr) {
      console.error("PDF error:", pdfErr);
    }
  };

  const handleFinalSave = async () => {
    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    try {
      const response = await fetch("/api/save-medical-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: patientId,
          doctor_id: userProfile?.id,
          appointment_id: appointmentId,
          diagnosis: diagnosis || "Non renseigné",
          treatment: treatment || "Non renseigné",
          ai_summary: ai_summary || "",
          ai_suggestions: `### DEMANDE D'EXAMENS\n${exams}\n\n### CONSIGNES DE SORTIE\n${instructions}`,
          raw_transcript: raw_transcript || ""
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Save failed.");

      setSaveSuccess(true);
      handleDownloadPDF();
      setTimeout(() => setShowFinalization(false), 2000);
    } catch (err: any) {
      setSaveError(err.message || "Erreur de sauvegarde.");
    } finally {
      setIsSaving(false);
    }
  };

  const tabsConfig = [
    { id: "synthesis", label: "Synthèse Clinique", value: ai_summary, setter: handleAiSummaryChange, placeholder: "Entrez la synthèse clinique, antécédents, constantes..." },
    { id: "treatment", label: "Ordonnance & Traitement", value: treatment, setter: handleTreatmentChange, placeholder: "Entrez l'ordonnance complète..." },
    { id: "diagnosis", label: "Courrier Confrère", value: diagnosis, setter: handleDiagnosisChange, placeholder: "Rédigez la lettre d'orientation..." },
    { id: "exams", label: "Demande d'examens", value: exams, setter: handleExamsChange, placeholder: "Renseignez les bilans biologiques..." },
    { id: "instructions", label: "Consignes de Sortie", value: instructions, setter: handleInstructionsChange, placeholder: "Rédigez les conseils hygiéno-diététiques..." },
  ];

  const currentActiveTabConfig = tabsConfig.find(t => t.id === activeTab) || tabsConfig[0];

  // Finalization View Render
  if (showFinalization) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
        <div className="bg-white w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl flex flex-col text-slate-900">
          {/* Header */}
          <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-3xl">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Finalisation et Impression</h2>
                <p className="text-xs text-slate-500">Vérification des documents avant clôture</p>
              </div>
            </div>
            <button onClick={() => setShowFinalization(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-8 space-y-8">
            {/* Patient Header */}
            <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-lg flex flex-wrap gap-8 items-center border border-slate-800">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-sky-500/20 rounded-full flex items-center justify-center border border-sky-500/30">
                  <User className="w-8 h-8 text-sky-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">{patientData ? `${patientData.last_name.toUpperCase()} ${patientData.first_name}` : "Patient inconnu"}</h3>
                  <p className="text-sm text-slate-400">ID: {patientId}</p>
                </div>
              </div>
              <div className="flex gap-6 border-l border-slate-700 pl-6">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-1">Âge</p>
                  <p className="text-sm font-medium">{patientData ? calculateAge(patientData.birth_date) : "N/A"} ans</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-1">Genre</p>
                  <p className="text-sm font-medium">{patientData ? (patientData.gender === "M" ? "Homme" : "Femme") : "N/A"}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-1">Groupe Sanguin</p>
                  <p className="text-sm font-medium text-rose-400">{patientData?.blood_group || "N/A"}</p>
                </div>
              </div>
            </div>

            {/* Document Previews */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4 border border-slate-200 rounded-2xl p-5 bg-slate-50">
                <h4 className="flex items-center gap-2 text-sm font-bold text-slate-700 uppercase tracking-wide">
                  <FileText className="w-4 h-4 text-emerald-500" /> Ordonnance
                </h4>
                <div className="bg-white p-4 rounded-xl border border-slate-200 min-h-[120px] text-xs whitespace-pre-wrap leading-relaxed shadow-sm">
                  {treatment || "Aucun traitement saisi."}
                </div>
              </div>

              <div className="space-y-4 border border-slate-200 rounded-2xl p-5 bg-slate-50">
                <h4 className="flex items-center gap-2 text-sm font-bold text-slate-700 uppercase tracking-wide">
                  <Clipboard className="w-4 h-4 text-sky-500" /> Courrier / Examens
                </h4>
                <div className="bg-white p-4 rounded-xl border border-slate-200 min-h-[120px] text-xs whitespace-pre-wrap leading-relaxed shadow-sm">
                  {diagnosis && <p className="mb-4 font-bold border-b pb-1">Courrier :</p>}
                  {diagnosis}
                  {exams && <p className="mt-4 mb-4 font-bold border-b pb-1">Demande d'examens :</p>}
                  {exams}
                </div>
              </div>
            </div>

            {/* Visualiser le document officiel - Retractable Preview */}
            <div className="border border-slate-200 rounded-3xl overflow-hidden bg-white/50 backdrop-blur-md shadow-sm">
              <button
                type="button"
                onClick={() => setShowOfficialPreview(!showOfficialPreview)}
                className="w-full flex items-center justify-between p-5 bg-slate-50 hover:bg-slate-100/70 transition-all font-bold text-sm text-slate-700 cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <FileText className="w-4 h-4" />
                  </div>
                  <span>👁️ Visualiser le document officiel (Aperçu Impression)</span>
                </div>
                <div className="flex items-center gap-3">
                  {(!sessionSignature || !sessionStamp) && (
                    <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                      ⚠️ Cachet non configuré pour cette session (Requis pour l'export ou l'impression)
                    </span>
                  )}
                  <span className="text-xs text-slate-400 font-medium">
                    {showOfficialPreview ? "Replier" : "Déployer"}
                  </span>
                </div>
              </button>

              {showOfficialPreview && (
                <div className="p-6 md:p-8 bg-slate-100/50 border-t border-slate-200 flex justify-center animate-in fade-in slide-in-from-top-4 duration-250">
                  {/* Realistic Medical Sheet Frame */}
                  <div className="w-full max-w-[650px] bg-white border border-slate-250 rounded-2xl shadow-xl p-8 md:p-12 font-sans text-slate-800 space-y-8 relative overflow-hidden">
                    {/* Top Green Bar */}
                    <div className="absolute top-0 left-0 right-0 h-2 bg-emerald-500"></div>

                    {/* Medical Header */}
                    <div className="flex justify-between items-start border-b border-slate-100 pb-6 text-xs text-slate-500 leading-relaxed">
                      <div>
                        <h5 className="font-headline text-sm font-bold text-slate-800 uppercase">
                          Cabinet Médical de Consultation
                        </h5>
                        <p className="font-semibold text-indigo-600">Dr. {userProfile?.full_name || "Médecin Spécialiste"}</p>
                        <p>Inscrit à l'ordre national des médecins</p>
                        <p>N° RPPS : {userProfile?.rpps_number || "Non configuré"}</p>
                        <p>Téléphone : {userProfile?.phone_number || "Non configuré"}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">Date : {new Date().toLocaleDateString("fr-FR")}</p>
                        <p>Paris, France</p>
                        <p className="mt-2 text-[10px] text-slate-400 font-mono">ID Consultation : CON-IA-{Math.floor(100000 + Math.random() * 900000)}</p>
                      </div>
                    </div>

                    {/* Patient Context */}
                    <div className="bg-slate-50 p-4 rounded-xl text-xs space-y-1">
                      <p className="font-bold text-slate-700">Patient : <span className="font-medium text-slate-600">{patientData ? `${patientData.last_name.toUpperCase()} ${patientData.first_name}` : "Patient inconnu"}</span></p>
                      <div className="flex gap-4 text-[11px] text-slate-500">
                        <span>Âge : {patientData ? calculateAge(patientData.birth_date) : "N/A"} ans</span>
                        <span>•</span>
                        <span>Genre : {patientData?.gender === "M" ? "Homme" : "Femme"}</span>
                      </div>
                    </div>

                    {/* Prescription Body */}
                    <div className="py-4 space-y-4">
                      <h4 className="font-headline text-center font-extrabold text-base text-slate-900 tracking-wider uppercase underline decoration-emerald-500 decoration-2 underline-offset-4">
                        Ordonnance Médicale
                      </h4>
                      <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap min-h-[160px] border-b border-slate-100 pb-6">
                        {treatment || "Aucun traitement spécifié."}
                      </div>
                    </div>

                    {/* Footer Signature and Stamp Area */}
                    <div className="grid grid-cols-2 gap-4 items-end pt-4">
                      
                      {/* Stamp Area (Left) */}
                      <div className="flex flex-col items-start space-y-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Cachet Professionnel</span>
                        {sessionStamp ? (
                          <div className="h-24 w-24 bg-white rounded-full border border-slate-200 flex items-center justify-center p-1 shadow-xs overflow-hidden">
                            <img src={sessionStamp} alt="Cachet" className="max-h-full max-w-full object-contain" />
                          </div>
                        ) : (
                          <div className="h-24 w-full max-w-[120px] rounded-xl border border-dashed border-amber-200 bg-amber-50/40 flex flex-col items-center justify-center p-2 text-center text-[9px] text-amber-700 font-semibold">
                            <span>Cachet non configuré</span>
                          </div>
                        )}
                      </div>

                      {/* Signature Area (Right) */}
                      <div className="flex flex-col items-end space-y-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Signature Numérique</span>
                        {sessionSignature ? (
                          <div className="h-24 w-40 bg-white rounded-xl border border-slate-200 flex items-center justify-center p-2 shadow-xs overflow-hidden">
                            <img src={sessionSignature} alt="Signature" className="max-h-full max-w-full object-contain" />
                          </div>
                        ) : (
                          <div className="h-24 w-full max-w-[160px] rounded-xl border border-dashed border-rose-200 bg-rose-50/40 flex flex-col items-center justify-center p-2 text-center text-[9px] text-rose-700 font-semibold">
                            <span>Signature non configurée</span>
                          </div>
                        )}
                      </div>

                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="p-8 pt-0 flex flex-col sm:flex-row gap-4">
            <button 
              onClick={handlePrint}
              className="flex-1 flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 py-4 rounded-2xl font-bold transition-all"
            >
              <Printer className="w-5 h-5" /> Imprimer les documents
            </button>
            <button 
              onClick={handleFinalSave}
              disabled={isSaving}
              className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white py-4 rounded-2xl font-bold shadow-lg shadow-emerald-600/20 transition-all"
            >
              {isSaving ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              Valider & Générer le PDF
            </button>
          </div>
          
          {saveError && <div className="p-4 bg-rose-50 text-rose-600 text-center text-sm font-medium border-t">{saveError}</div>}
          {saveSuccess && <div className="p-4 bg-emerald-50 text-emerald-600 text-center text-sm font-bold border-t">✅ Consultation enregistrée et statut mis à jour !</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 shadow-2xl space-y-6 text-slate-100">
      
      {/* AI Features Container */}
      <div className="space-y-6">
         {/* premium AI Dictation Zone */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-3 shadow-inner">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-blue-500/10 rounded-lg text-blue-400">
                    <Sparkles className="w-4 h-4 animate-pulse" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-400">Assistant IA Premium Actif</span>
                </div>
                {isGlobalRecording && <span className="text-[10px] bg-rose-500/20 text-rose-400 font-bold px-2.5 py-0.5 rounded-full border border-rose-500/30 animate-pulse">Dictée active...</span>}
              </div>
              <p className="text-xs text-slate-400">Parlez librement. L'IA dispatchera automatiquement vos notes dans les onglets respectifs.</p>
              <div className="flex gap-3">
                <button
                  onClick={handleToggleGlobalMicrophone}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${isGlobalRecording ? "bg-rose-600 text-white animate-pulse" : "bg-slate-800 text-slate-300 border border-slate-700/60"}`}
                >
                  {isGlobalRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  {isGlobalRecording ? "Arrêter l'enregistrement" : "Dictée Globale IA"}
                </button>
                <button onClick={handleGenerateWithAI} disabled={isGenerating || !raw_transcript.trim()} className="flex-[0.5] bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2">
                  {isGenerating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Générer
                </button>
              </div>
            </div>
        </div>

      {/* Tabs Headers */}
      <div className="flex gap-1 overflow-x-auto pb-1.5 border-b border-slate-800">
        {tabsConfig.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border-b-2 transition-all whitespace-nowrap cursor-pointer ${
              activeTab === tab.id 
                ? "border-emerald-500 text-emerald-400 bg-slate-900/50 font-bold" 
                : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Textareas - Editable for everyone */}
      <div className="space-y-4">
          <div className="flex justify-between items-center">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wide">Édition : {currentActiveTabConfig.label}</label>
            {recordingField === currentActiveTabConfig.id && <span className="text-[10px] text-rose-400 font-mono animate-pulse">Micro actif...</span>}
          </div>

          <textarea
            className="w-full h-72 bg-slate-900 border border-slate-800 rounded-2xl p-5 text-slate-100 text-sm leading-relaxed outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-sans resize-none shadow-inner"
            value={currentActiveTabConfig.value}
            onChange={(e) => currentActiveTabConfig.setter(e.target.value)}
            placeholder={currentActiveTabConfig.placeholder}
          />

          <div className="flex justify-between items-center">
            <button
              onClick={() => handleToggleFieldMicrophone(currentActiveTabConfig.id, currentActiveTabConfig.value, currentActiveTabConfig.setter)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${recordingField === currentActiveTabConfig.id ? "bg-rose-600 text-white animate-pulse" : "bg-slate-800 text-slate-300 border border-slate-700/50"}`}
            >
              <Mic className="w-3.5 h-3.5" /> {recordingField === currentActiveTabConfig.id ? "Stop" : "Dictée simple"}
            </button>
            <span className="text-[10px] text-slate-500 font-mono">{currentActiveTabConfig.value.length} caractères</span>
          </div>
      </div>

      {/* 2. Le Parcours Standard - Finalize button */}
      <div className="pt-6 border-t border-slate-800 flex justify-between items-center">
        <div className="text-xs text-slate-500 italic">
          Sauvegarde automatique locale activée...
        </div>
        
        <button
          onClick={() => setShowFinalization(true)}
          className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3.5 rounded-2xl font-bold text-sm shadow-xl shadow-emerald-950/50 flex items-center justify-center gap-2 transition-all active:scale-95"
        >
          <ClipboardCheck className="w-5 h-5" /> 📋 Finaliser la consultation
        </button>
      </div>
    </div>
  );
}

// Re-using check for UI
function ClipboardCheck(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-clipboard-check"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></svg>
  );
}
