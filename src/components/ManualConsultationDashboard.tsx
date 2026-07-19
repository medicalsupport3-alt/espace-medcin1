import React, { useState, useEffect, useRef } from "react";
import { 
  Mic, 
  MicOff, 
  Save, 
  Download, 
  CheckCircle, 
  AlertCircle, 
  Printer, 
  X, 
  User, 
  FileText, 
  Clipboard, 
  Stethoscope,
  ChevronRight,
  ClipboardCheck
} from "lucide-react";
import { jsPDF } from "jspdf";
import { createClient } from "@supabase/supabase-js";

// Initialize Supabase Client
const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || "";
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || (import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY || "";
const supabase = (supabaseUrl && supabaseAnonKey) ? createClient(supabaseUrl, supabaseAnonKey) : null;

interface ManualConsultationDashboardProps {
  profile: {
    id: string;
    full_name?: string;
    cabinet_id?: string;
    stamp_text?: string;
    [key: string]: any;
  } | null;
  patientId: string;
  appointmentId: string;
  initialMotif?: string;
}

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  birth_date: string;
  gender: string;
  blood_group: string;
}

export default function ManualConsultationDashboard({ profile, patientId, appointmentId, initialMotif }: ManualConsultationDashboardProps) {
  // States for the 5 clinical tabs
  const [synthesis, setSynthesis] = useState("");
  const [treatment, setTreatment] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [exams, setExams] = useState("");
  const [instructions, setInstructions] = useState("");

  // UI state managers
  const [activeTab, setActiveTab] = useState("synthesis");
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [recordingField, setRecordingField] = useState<string | null>(null);
  const [interimSpeech, setInterimSpeech] = useState("");
  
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

  const recognitionRef = useRef<any>(null);
  const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

  // Fetch patient data & prefill manual clinical tabs with info and motif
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

        // Prepopulate text tabs with patient info and motif automatically if they are currently empty
        const patientName = `${data.first_name} ${data.last_name}`;
        const patientAge = calculateAge(data.birth_date);
        const genderText = data.gender === "M" ? "Masculin" : data.gender === "F" ? "Féminin" : data.gender;
        const bloodText = data.blood_group || "Non renseigné";
        const motifText = initialMotif || "Consultation standard";

        const autofillSynthesis = `=== SYNTHÈSE CLINIQUE INITIALE ===
Nom : ${patientName}
Âge : ${patientAge} ans
Genre : ${genderText}
Groupe Sanguin : ${bloodText}

=== MOTIF DE CONSULTATION ===
${motifText}

=== OBSERVATIONS CLINIQUES ===
[Rédiger ici les observations cliniques, les constantes (Tension, Pouls, Température...) et l'examen physique]`;

        const autofillTreatment = `=== ORDONNANCE ===
Patient : ${patientName} (${patientAge} ans)
Date : ${new Date().toLocaleDateString("fr-FR")}

Médicaments prescrits :
1. 
2. 
`;

        const autofillDiagnosis = `=== COURRIER CLINIQUE / COMPTE-RENDU ===
Date : ${new Date().toLocaleDateString("fr-FR")}
Confrère : 

Cher(e) confrère,
Je vous adresse ${patientName}, âgé(e) de ${patientAge} ans, pour...`;

        const autofillExams = `=== DEMANDE D'EXAMENS COMPLÉMENTAIRES ===
Examens biologiques ou d'imagerie prescrits pour ${patientName} :
- 
- `;

        const autofillInstructions = `=== CONSIGNES DE SORTIE ===
Conseils hygiéno-diététiques et consignes de surveillance pour ${patientName} :
1. Surveillance des symptômes :
2. Repos et hydratation :`;

        setSynthesis(prev => prev || autofillSynthesis);
        setTreatment(prev => prev || autofillTreatment);
        setDiagnosis(prev => prev || autofillDiagnosis);
        setExams(prev => prev || autofillExams);
        setInstructions(prev => prev || autofillInstructions);

      } catch (err) {
        console.error("Error fetching patient:", err);
      } finally {
        setIsFetchingPatient(false);
      }
    }
    fetchPatient();
  }, [patientId, initialMotif]);

  // Speech Recognition Cleanup
  useEffect(() => {
    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
    };
  }, []);

  const calculateAge = (birthDate: string) => {
    if (!birthDate) return "N/A";
    const birth = new Date(birthDate);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
    return age;
  };

  const handleToggleFieldMicrophone = (fieldId: string, currentText: string, setText: (val: string) => void) => {
    if (!SpeechRecognitionAPI) {
      alert("Votre navigateur ne prend pas en charge la dictée vocale native. Veuillez utiliser Google Chrome ou Microsoft Edge.");
      return;
    }

    if (recordingField === fieldId) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setRecordingField(null);
      setInterimSpeech("");
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.lang = "fr-FR";
      // Enable continuous dictation so the doctor can speak multiple sentences without stopping
      recognition.continuous = true;
      recognition.interimResults = true;

      let accumulatedText = currentText;

      recognition.onstart = () => {
        setRecordingField(fieldId);
        setInterimSpeech("");
      };

      recognition.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
        setRecordingField(null);
        setInterimSpeech("");
      };

      recognition.onend = () => {
        setRecordingField(null);
        setInterimSpeech("");
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = "";
        let finalTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        if (interimTranscript) {
          setInterimSpeech(interimTranscript);
        }

        if (finalTranscript) {
          setInterimSpeech("");
          const space = accumulatedText.trim() ? " " : "";
          accumulatedText = accumulatedText + space + finalTranscript;
          setText(accumulatedText);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error("Speech recognition start failed:", err);
      setRecordingField(null);
      setInterimSpeech("");
    }
  };

  const handleDownloadPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFillColor(15, 23, 42); // Slate 900
      doc.rect(0, 0, 210, 10, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.setTextColor(15, 23, 42);
      const docTitle = profile?.full_name ? `Dr. ${profile.full_name}` : "Compte Rendu Médical";
      doc.text(docTitle.toUpperCase(), 20, 25);
      
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text("Consultation Médicale Standard", 20, 31);
      doc.text(`Édité le : ${new Date().toLocaleDateString("fr-FR")}`, 140, 25);

      // Patient Info
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(20, 38, 170, 20, 1, 1, "F");
      doc.setFont("helvetica", "bold");
      doc.setTextColor(51, 65, 85);
      doc.text("DÉTAILS DU PATIENT", 25, 44);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(15, 23, 42);
      const name = patientData ? `${patientData.first_name} ${patientData.last_name}` : "Patient";
      doc.text(`${name} - Age: ${calculateAge(patientData?.birth_date || "")} ans - Genre: ${patientData?.gender}`, 25, 51);

      // Treatment / Prescription
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text("ORDONNANCE & TRAITEMENT", 20, 75);
      doc.line(20, 77, 80, 77);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const splitText = doc.splitTextToSize(treatment || "N/A", 170);
      doc.text(splitText, 20, 85);

      // Footer Stamp
      const pageHeight = doc.internal.pageSize.height;
      doc.setDrawColor(226, 232, 240);
      doc.line(120, pageHeight - 45, 190, pageHeight - 45);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      doc.text("Cachet et Signature", 120, pageHeight - 40);

      const sessSig = sessionStorage.getItem("session_doctor_signature");
      const sessStmp = sessionStorage.getItem("session_doctor_stamp");

      if (sessSig) {
        try {
          doc.addImage(sessSig, "PNG", 120, pageHeight - 37, 45, 15);
        } catch (err) {
          console.error("Erreur d'ajout de la signature au PDF:", err);
        }
      } else {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(239, 68, 68);
        doc.text("SIGNATURE NON CONFIGURÉE", 120, pageHeight - 32);
        doc.setTextColor(0, 0, 0); // Reset color
      }

      if (sessStmp) {
        try {
          doc.addImage(sessStmp, "PNG", 25, pageHeight - 43, 22, 22);
        } catch (err) {
          console.error("Erreur d'ajout du cachet au PDF:", err);
        }
      } else {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(7);
        doc.setTextColor(245, 158, 11);
        doc.text("CACHET PROFESSIONNEL NON CONFIGURÉ", 20, pageHeight - 32);
        doc.setTextColor(0, 0, 0); // Reset color
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text(`Dr. ${profile?.full_name || "Généraliste"}`, 120, pageHeight - 20);

      doc.save(`consultation_${name.replace(/\s+/g, "_")}.pdf`);
    } catch (e) {
      console.error(e);
    }
  };

  const handleFinalSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch("/api/save-medical-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: patientId,
          doctor_id: profile?.id,
          appointment_id: appointmentId,
          diagnosis: diagnosis || "Manuel",
          treatment: treatment || "Manuel",
          ai_summary: synthesis,
          ai_suggestions: `EXAMS: ${exams}\nINSTRUCTIONS: ${instructions}`
        })
      });
      if (!response.ok) throw new Error("Save error");
      setSaveSuccess(true);
      handleDownloadPDF();
      setTimeout(() => setShowFinalization(false), 2500);
    } catch (e) {
      setSaveError("Erreur lors de la sauvegarde.");
    } finally {
      setIsSaving(false);
    }
  };

  const tabs = [
    { id: "synthesis", label: "Synthèse Clinique", val: synthesis, set: setSynthesis },
    { id: "treatment", label: "Ordonnance", val: treatment, set: setTreatment },
    { id: "diagnosis", label: "Courrier", val: diagnosis, set: setDiagnosis },
    { id: "exams", label: "Examens", val: exams, set: setExams },
    { id: "instructions", label: "Consignes", val: instructions, set: setInstructions },
  ];

  const currentTab = tabs.find(t => t.id === activeTab)!;

  if (showFinalization) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
        <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl flex flex-col text-slate-900 overflow-hidden">
          <div className="p-6 bg-slate-50 border-b flex justify-between items-center">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <ClipboardCheck className="text-emerald-500" /> Finalisation et Impression
            </h2>
            <button onClick={() => setShowFinalization(false)} className="p-2 hover:bg-slate-200 rounded-full"><X /></button>
          </div>
          
          <div className="p-8 space-y-6 overflow-y-auto max-h-[70vh]">
            <div className="bg-slate-900 text-white p-6 rounded-2xl flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold">{patientData ? `${patientData.last_name.toUpperCase()} ${patientData.first_name}` : "Patient"}</h3>
                <p className="text-xs text-slate-400">Âge: {patientData ? calculateAge(patientData.birth_date) : "N/A"} ans | Genre: {patientData?.gender}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Groupe Sanguin</p>
                <p className="text-rose-400 font-bold">{patientData?.blood_group || "N/A"}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-xs font-bold text-slate-400 uppercase mb-2">Ordonnance</p>
                <div className="text-sm whitespace-pre-wrap min-h-[100px]">{treatment || "Vide"}</div>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-xs font-bold text-slate-400 uppercase mb-2">Courrier / Examens</p>
                <div className="text-sm whitespace-pre-wrap min-h-[100px]">{diagnosis || exams || "Vide"}</div>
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
                        <h5 className="text-sm font-bold text-slate-800 uppercase">
                          Cabinet Médical de Consultation
                        </h5>
                        <p className="font-semibold text-indigo-600">Dr. {profile?.full_name || "Médecin Spécialiste"}</p>
                        <p>Inscrit à l'ordre national des médecins</p>
                        <p>N° RPPS : {profile?.rpps_number || "Non configuré"}</p>
                        <p>Téléphone : {profile?.phone_number || "Non configuré"}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">Date : {new Date().toLocaleDateString("fr-FR")}</p>
                        <p>Paris, France</p>
                        <p className="mt-2 text-[10px] text-slate-400 font-mono">ID Consultation : CON-MAN-{Math.floor(100000 + Math.random() * 900000)}</p>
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
                      <h4 className="text-center font-extrabold text-base text-slate-900 tracking-wider uppercase underline decoration-emerald-500 decoration-2 underline-offset-4">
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

          <div className="p-8 pt-4 flex gap-4 bg-slate-50">
            <button onClick={() => window.print()} className="flex-1 py-4 bg-slate-200 hover:bg-slate-300 rounded-2xl font-bold flex items-center justify-center gap-2">
              <Printer className="w-5 h-5" /> Imprimer
            </button>
            <button onClick={handleFinalSave} disabled={isSaving} className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold flex items-center justify-center gap-2">
              {isSaving ? <RefreshCw className="animate-spin" /> : <Save />} Valider & Générer PDF
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-950 p-6 rounded-3xl border border-slate-800 shadow-2xl space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Stethoscope className="text-sky-500" /> Consultation Standard
        </h2>
        <span className="text-[10px] font-bold px-3 py-1 bg-amber-900/20 text-amber-500 border border-amber-900/50 rounded-full uppercase">
          Mode Manuel Uniquement
        </span>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-slate-800">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-3 text-xs font-bold transition-all border-b-2 whitespace-nowrap ${activeTab === tab.id ? "border-sky-500 text-sky-400 bg-sky-500/5" : "border-transparent text-slate-500 hover:text-slate-300"}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        <textarea
          className="w-full h-80 bg-slate-900 border border-slate-800 rounded-2xl p-6 text-white text-sm leading-relaxed outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 resize-none"
          value={currentTab.val}
          onChange={(e) => currentTab.set(e.target.value)}
          placeholder={`Saisissez manuellement : ${currentTab.label}...`}
        />
        
        {recordingField === currentTab.id && (
          <div className="flex items-center gap-3 p-3.5 bg-rose-950/40 border border-rose-900/60 rounded-xl text-xs text-rose-200 animate-pulse transition-all">
            <span className="relative flex h-3 w-3 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
            </span>
            <div className="flex-1 min-w-0">
              <span className="font-bold">Dictée en cours : </span>
              <span className="italic text-slate-300">
                {interimSpeech || "Parlez maintenant, la reconnaissance vocale continue transcrira automatiquement vos propos..."}
              </span>
            </div>
          </div>
        )}
        
        <div className="flex justify-between items-center">
          <button
            onClick={() => handleToggleFieldMicrophone(currentTab.id, currentTab.val, currentTab.set)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${recordingField === currentTab.id ? "bg-rose-600 text-white animate-pulse" : "bg-slate-800 hover:bg-slate-700 text-slate-200"}`}
          >
            {recordingField === currentTab.id ? <MicOff className="w-4 h-4 text-white" /> : <Mic className="w-4 h-4 text-sky-400" />}
            {recordingField === currentTab.id ? "Arrêter la dictée" : "Activer la Dictée Vocale"}
          </button>
          <span className="text-[10px] text-slate-500 font-mono">{currentTab.val.length} caractères</span>
        </div>
      </div>

      <div className="pt-6 border-t border-slate-800 flex justify-end">
        <button
          onClick={() => setShowFinalization(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-10 py-4 rounded-2xl font-bold text-sm shadow-xl flex items-center gap-2 transition-transform active:scale-95"
        >
          <ClipboardCheck className="w-5 h-5" /> 📋 Finaliser la consultation
        </button>
      </div>
    </div>
  );
}

function RefreshCw(props: any) {
  return <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/></svg>;
}
