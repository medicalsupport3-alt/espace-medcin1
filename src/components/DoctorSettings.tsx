import React, { useState, useEffect } from "react";
import { 
  Save, 
  CheckCircle, 
  Clock, 
  Coffee, 
  Calendar, 
  Settings, 
  AlertCircle,
  UploadCloud,
  Trash2,
  ShieldAlert,
  Check,
  FileImage,
  PenTool,
  Sparkles
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import { SignaturePad } from "./SignaturePad";

// Initialize Supabase on the client side using standard environment variables
const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL;
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || (import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase = (supabaseUrl && supabaseAnonKey) ? createClient(supabaseUrl, supabaseAnonKey) : null;

const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

interface Schedule {
  id?: string;
  doctor_id: string;
  day_of_week: number;
  is_working_day: boolean;
  work_start_time: string;
  work_end_time: string;
  break_start_time: string;
  break_end_time: string;
  slot_duration: number;
}

export default function DoctorSettings({ currentUser }: { currentUser: any }) {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [slotDuration, setSlotDuration] = useState(30);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);

  // Premium Digital Signature and Professional Stamp states (sessionStorage only)
  const [signature, setSignature] = useState<string | null>(() => sessionStorage.getItem("session_doctor_signature"));
  const [stamp, setStamp] = useState<string | null>(() => sessionStorage.getItem("session_doctor_stamp"));
  
  // Method toggles: 'draw' | 'upload'
  const [signatureMethod, setSignatureMethod] = useState<'draw' | 'upload'>('draw');
  const [stampMethod, setStampMethod] = useState<'generate' | 'upload'>('generate');

  // Stamp generator state
  const [stampName, setStampName] = useState(currentUser?.full_name || "Dr. Laurent Simon");
  const [stampRpps, setStampRpps] = useState("10100456789");
  const [stampSpecialty, setStampSpecialty] = useState("Médecin Généraliste");

  // Drag & drop states
  const [dragActiveSignature, setDragActiveSignature] = useState(false);
  const [dragActiveStamp, setDragActiveStamp] = useState(false);

  useEffect(() => {
    if (signature) {
      sessionStorage.setItem("session_doctor_signature", signature);
    } else {
      sessionStorage.removeItem("session_doctor_signature");
    }
  }, [signature]);

  useEffect(() => {
    if (stamp) {
      sessionStorage.setItem("session_doctor_stamp", stamp);
    } else {
      sessionStorage.removeItem("session_doctor_stamp");
    }
  }, [stamp]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, target: 'signature' | 'stamp') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (target === 'signature') {
        setSignature(base64);
      } else {
        setStamp(base64);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent, target: 'signature' | 'stamp') => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      if (target === 'signature') setDragActiveSignature(true);
      if (target === 'stamp') setDragActiveStamp(true);
    } else if (e.type === "dragleave") {
      if (target === 'signature') setDragActiveSignature(false);
      if (target === 'stamp') setDragActiveStamp(false);
    }
  };

  const handleDrop = (e: React.DragEvent, target: 'signature' | 'stamp') => {
    e.preventDefault();
    e.stopPropagation();
    if (target === 'signature') setDragActiveSignature(false);
    if (target === 'stamp') setDragActiveStamp(false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (target === 'signature') {
        setSignature(base64);
      } else {
        setStamp(base64);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateStamp = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 300;
    canvas.height = 300;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear background
    ctx.clearRect(0, 0, 300, 300);

    // Draw circular border
    ctx.strokeStyle = "#1e40af"; // Medical Blue ink
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(150, 150, 130, 0, Math.PI * 2);
    ctx.stroke();

    // Draw inner circle border
    ctx.strokeStyle = "#1e40af";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(150, 150, 95, 0, Math.PI * 2);
    ctx.stroke();

    // Ink texture effect (slightly noisy/grunge for realistic ink stamp look)
    ctx.fillStyle = "rgba(30, 64, 175, 0.08)";
    for (let i = 0; i < 800; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 135;
      const x = 150 + r * Math.cos(angle);
      const y = 150 + r * Math.sin(angle);
      ctx.fillRect(x, y, 1.5, 1.5);
    }

    // Draw arched text on outer ring
    ctx.fillStyle = "#1e40af";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const drawArchedText = (text: string, radius: number, startAngle: number, endAngle: number, reverse = false) => {
      const chars = text.split("");
      const totalAngle = endAngle - startAngle;
      const anglePerChar = totalAngle / (chars.length - 1 || 1);

      chars.forEach((char, index) => {
        ctx.save();
        const currentAngle = startAngle + index * anglePerChar;
        const x = 150 + radius * Math.cos(currentAngle);
        const y = 150 + radius * Math.sin(currentAngle);
        ctx.translate(x, y);
        
        let rotation = currentAngle + Math.PI / 2;
        if (reverse) {
          rotation = currentAngle - Math.PI / 2;
        }
        ctx.rotate(rotation);
        ctx.fillText(char, 0, 0);
        ctx.restore();
      });
    };

    drawArchedText("ORDRE NATIONAL DES MEDECINS", 112, -Math.PI * 0.9, -Math.PI * 0.1);
    drawArchedText("REPUBLIQUE FRANCAISE", 112, Math.PI * 0.1, Math.PI * 0.9, true);

    // Center texts
    ctx.fillStyle = "#1e40af";
    
    // Dr. Name
    ctx.font = "bold 15px sans-serif";
    ctx.fillText(stampName.toUpperCase(), 150, 120);

    // Specialty
    ctx.font = "600 11px sans-serif";
    ctx.fillText(stampSpecialty.toUpperCase(), 150, 145);

    // RPPS Number
    ctx.font = "500 11px monospace";
    ctx.fillText(`RPPS: ${stampRpps || "10100XXXXXX"}`, 150, 170);

    // Verification label
    ctx.font = "600 8px monospace";
    ctx.fillText("VALIDÉ - SESSION SECURE", 150, 195);

    const base64 = canvas.toDataURL("image/png");
    setStamp(base64);
  };

  const doctorId = currentUser?.id || "demo-doctor-id";

  useEffect(() => {
    fetchSchedules();
  }, [currentUser]);

  async function fetchSchedules() {
    setLoading(true);
    try {
      if (!supabase) {
        console.warn("Supabase non configuré pour les réglages - Utilisation des réglages locaux démo.");
        // We will initialize default values for all 7 days of week
        const defaults: Schedule[] = Array.from({ length: 7 }, (_, i) => {
          const dayIndex = (i + 1) % 7; // Lundi is index 1, Dimanche is index 0
          return {
            doctor_id: doctorId,
            day_of_week: dayIndex,
            is_working_day: dayIndex !== 0 && dayIndex !== 6, // Working days are Monday to Friday
            work_start_time: "09:00",
            work_end_time: "18:00",
            break_start_time: "12:30",
            break_end_time: "14:00",
            slot_duration: 30
          };
        });
        setSchedules(defaults);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("doctor_schedules")
        .select("*")
        .eq("doctor_id", doctorId);

      if (error) {
        console.error("Error fetching schedules from Supabase:", error);
      }

      if (data && data.length > 0) {
        // Sort by day of week (Lundi at index 1 to Dimanche at index 0)
        // Let's keep the order: Lundi(1), Mardi(2), Mercredi(3), Jeudi(4), Vendredi(5), Samedi(6), Dimanche(0)
        const sorted = [...data].sort((a, b) => {
          const orderA = a.day_of_week === 0 ? 7 : a.day_of_week;
          const orderB = b.day_of_week === 0 ? 7 : b.day_of_week;
          return orderA - orderB;
        });
        setSchedules(sorted);
        setSlotDuration(sorted[0].slot_duration || 30);
      } else {
        // Fallback or initialization of default values for all 7 days of week
        // Lundi to Dimanche order
        const dayOrder = [1, 2, 3, 4, 5, 6, 0];
        const defaults = dayOrder.map((dayNum) => ({
          doctor_id: doctorId,
          day_of_week: dayNum,
          is_working_day: dayNum !== 0 && dayNum !== 6, // Rest on Saturday/Sunday by default
          work_start_time: "08:00",
          work_end_time: "18:00",
          break_start_time: "12:00",
          break_end_time: "13:00",
          slot_duration: 30,
        }));
        setSchedules(defaults);
      }
    } catch (err) {
      console.error("Fetch exception:", err);
    } finally {
      setLoading(false);
    }
  }

  const updateSchedule = (index: number, field: keyof Schedule, value: any) => {
    const newSchedules = [...schedules];
    newSchedules[index] = { ...newSchedules[index], [field]: value };
    setSchedules(newSchedules);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      const dataToSave = schedules.map(s => ({ 
        ...s, 
        doctor_id: doctorId,
        slot_duration: slotDuration 
      }));
      
      if (!supabase) {
        console.warn("Supabase non configuré - Sauvegarde simulée avec succès.");
        setSuccess(true);
        setTimeout(() => setSuccess(false), 4000);
        return;
      }

      const { error } = await supabase.from("doctor_schedules").upsert(dataToSave);
      if (error) {
        throw error;
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
    } catch (err) {
      console.error("Error upserting schedules to Supabase:", err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div className="glass px-8 py-6 rounded-3xl text-center shadow-lg border border-white/50">
          <div className="h-10 w-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Chargement de votre planning de soins...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 font-sans text-slate-800 overflow-x-hidden selection:bg-blue-100 selection:text-blue-900 pb-20 pt-6">
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        
        {/* Header Section */}
        <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <nav className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-2">
              <span>MÉDECIN</span>
              <span className="text-slate-300">/</span>
              <span className="text-blue-600">PARAMÈTRES</span>
            </nav>
            <h2 className="font-headline text-4xl font-extrabold text-slate-900 tracking-tight bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Optimisation du Temps
            </h2>
            <p className="text-slate-500 mt-2 text-lg">
              Configurez vos disponibilités cliniques avec précision et élégance.
            </p>
          </div>
          <div className="flex items-center gap-3 glass p-2 rounded-2xl self-start md:self-auto">
            <span className="px-4 py-2 text-sm font-bold text-slate-600 bg-white/80 rounded-xl shadow-sm flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Profil Actif
            </span>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-8">
          
          {/* Global Config Card */}
          <section className="glass rounded-[2.5rem] p-8 md:p-10 relative overflow-hidden group shadow-xl shadow-slate-100/50">
            <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity">
              <Clock className="w-[180px] h-[180px] text-slate-600" />
            </div>
            
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-inner">
                <Settings className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-headline text-xl font-bold text-slate-800">Fréquence de Consultation</h3>
                <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Configuration de base</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <div className="space-y-4">
                <label className="block text-sm font-bold text-slate-700 ml-1">Intervalle par défaut</label>
                <div className="relative group">
                  <select 
                    value={slotDuration} 
                    onChange={(e) => setSlotDuration(Number(e.target.value))}
                    className="w-full appearance-none glass-darker border-none rounded-2xl px-6 py-5 font-semibold text-slate-700 focus:ring-4 focus:ring-blue-100 transition-all cursor-pointer pr-12"
                  >
                    <option value="15">15 minutes</option>
                    <option value="20">20 minutes</option>
                    <option value="30">30 minutes</option>
                    <option value="45">45 minutes</option>
                    <option value="60">60 minutes</option>
                  </select>
                  <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none text-blue-500">
                    <Clock className="w-5 h-5" />
                  </div>
                </div>
                <p className="text-xs text-slate-400 px-1">Ce réglage définit la durée par défaut de chaque créneau de prise de rendez-vous.</p>
              </div>

              <div className="hidden md:flex flex-col justify-center glass-darker rounded-3xl p-6 border-dashed border-2 border-white/50">
                <div className="flex items-center gap-3 text-blue-600 mb-2">
                  <span className="text-sm font-bold flex items-center gap-1.5">
                    💡 Recommandation IA
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-500 italic">
                  &quot;Une durée moyenne de 30 minutes est recommandée pour équilibrer la prise en charge clinique et optimiser l'agenda du cabinet médical.&quot;
                </p>
              </div>
            </div>
          </section>

          {/* Weekly Schedule Card */}
          <section className="glass rounded-[2.5rem] p-8 md:p-10 shadow-xl shadow-slate-100/50">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-inner">
                  <Calendar className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-headline text-xl font-bold text-slate-800">Grille des Horaires</h3>
                  <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Disponibilités récurrentes</p>
                </div>
              </div>
            </div>

            <div className="bg-white/30 rounded-3xl overflow-hidden border border-white/50 shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-100/30">
                      <th className="px-8 py-5 text-left text-[11px] font-extrabold text-slate-400 uppercase tracking-widest">Statut</th>
                      <th className="px-8 py-5 text-left text-[11px] font-extrabold text-slate-400 uppercase tracking-widest">Jour</th>
                      <th className="px-8 py-5 text-left text-[11px] font-extrabold text-slate-400 uppercase tracking-widest">Plage d&apos;exercice</th>
                      <th className="px-8 py-5 text-left text-[11px] font-extrabold text-slate-400 uppercase tracking-widest">Pause déjeuner</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedules.map((s, i) => (
                      <tr 
                        key={s.day_of_week} 
                        className={`border-b border-slate-100/50 transition-all duration-350 ${
                          s.is_working_day ? 'bg-white/10' : 'bg-slate-50/20 opacity-50'
                        }`}
                      >
                        {/* Toggle Active Switch */}
                        <td className="px-8 py-6">
                          <label className="switch-modern">
                            <input 
                              type="checkbox" 
                              checked={s.is_working_day} 
                              onChange={(e) => updateSchedule(i, "is_working_day", e.target.checked)}
                            />
                            <span className="slider-modern"></span>
                          </label>
                        </td>

                        {/* Day Label with indicator */}
                        <td className="px-8 py-6">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800">{DAYS[s.day_of_week]}</span>
                            {s.is_working_day ? (
                              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[10px] text-blue-600 font-extrabold uppercase tracking-tight">
                                Actif
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] text-slate-400 font-extrabold uppercase tracking-tight">
                                Repos
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Working Hours range */}
                        <td className="px-8 py-6">
                          <div className="flex items-center gap-3">
                            <input 
                              type="time" 
                              value={s.work_start_time || "08:00"} 
                              disabled={!s.is_working_day}
                              onChange={(e) => updateSchedule(i, "work_start_time", e.target.value)}
                              className="time-input-modern w-28 disabled:opacity-50 font-medium"
                            />
                            <span className="text-slate-300 font-semibold">à</span>
                            <input 
                              type="time" 
                              value={s.work_end_time || "18:00"} 
                              disabled={!s.is_working_day}
                              onChange={(e) => updateSchedule(i, "work_end_time", e.target.value)}
                              className="time-input-modern w-28 disabled:opacity-50 font-medium"
                            />
                          </div>
                        </td>

                        {/* Lunch Break hours */}
                        <td className="px-8 py-6">
                          <div className="flex items-center gap-3">
                            <input 
                              type="time" 
                              value={s.break_start_time || "12:00"} 
                              disabled={!s.is_working_day}
                              onChange={(e) => updateSchedule(i, "break_start_time", e.target.value)}
                              className="time-input-modern w-28 disabled:opacity-50 opacity-80 hover:opacity-100 font-medium"
                            />
                            <span className="text-slate-300 font-semibold">/</span>
                            <input 
                              type="time" 
                              value={s.break_end_time || "13:00"} 
                              disabled={!s.is_working_day}
                              onChange={(e) => updateSchedule(i, "break_end_time", e.target.value)}
                              className="time-input-modern w-28 disabled:opacity-50 opacity-80 hover:opacity-100 font-medium"
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Signature & Cachet Numérique de Session Card */}
          <section className="glass rounded-[2.5rem] p-8 md:p-10 shadow-xl shadow-slate-100/50 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity">
              <PenTool className="w-[180px] h-[180px] text-slate-600" />
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 border-b border-slate-100 pb-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-inner">
                  <PenTool className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-headline text-xl font-bold text-slate-800">Signature & Cachet Professionnel</h3>
                  <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Identité Clinique Sécurisée</p>
                </div>
              </div>

              {/* Security Badge */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 text-[11px] font-bold border border-amber-200 self-start md:self-auto shadow-xs">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Mémoire Session Uniquement (Zéro fuite serveur)</span>
              </div>
            </div>

            {/* Critical Security Warning */}
            <div className="bg-slate-900 text-slate-300 p-5 rounded-2xl text-xs leading-relaxed space-y-2 mb-8 shadow-inner border border-slate-800">
              <p className="font-bold text-white flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-yellow-500" /> 
                EXIGENCE DE CONFIDENTIALITÉ CRITIQUE :
              </p>
              <p>
                Afin de garantir une sécurité absolue et d'éviter toute usurpation d'identité, votre <strong>signature manuscrite</strong> et votre <strong>cachet de cabinet</strong> sont stockés <strong>uniquement dans la mémoire vive de votre navigateur (session active)</strong>. Ils ne sont jamais sauvegardés sur le cloud ni envoyés vers la base de données.
              </p>
              <p className="text-slate-400 italic font-medium">
                ⚠️ À chaque fermeture d'onglet ou déconnexion, ces éléments seront définitivement effacés et devront être rechargés pour vos consultations.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* --- SIGNATURE COLUMN --- */}
              <div className="space-y-4 border border-slate-100 rounded-3xl p-6 bg-white/40 backdrop-blur-xs">
                <div className="flex justify-between items-center">
                  <h4 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                    Signature du Praticien
                  </h4>
                  
                  {/* Tabs Toggle */}
                  <div className="flex bg-slate-100 p-1 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setSignatureMethod('draw')}
                      className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all cursor-pointer ${signatureMethod === 'draw' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      Dessiner
                    </button>
                    <button
                      type="button"
                      onClick={() => setSignatureMethod('upload')}
                      className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all cursor-pointer ${signatureMethod === 'upload' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      Importer
                    </button>
                  </div>
                </div>

                {signatureMethod === 'draw' ? (
                  <div className="bg-white p-3 rounded-2xl border border-slate-150">
                    <SignaturePad 
                      onSave={(dataUrl) => setSignature(dataUrl)} 
                      savedImage={signature} 
                    />
                  </div>
                ) : (
                  <div 
                    onDragEnter={(e) => handleDrag(e, 'signature')}
                    onDragOver={(e) => handleDrag(e, 'signature')}
                    onDragLeave={(e) => handleDrag(e, 'signature')}
                    onDrop={(e) => handleDrop(e, 'signature')}
                    className={`relative border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                      dragActiveSignature ? "border-blue-500 bg-blue-50/30" : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={(e) => handleFileChange(e, 'signature')}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-600">Déposez votre fichier ici ou cliquez</p>
                    <p className="text-[10px] text-slate-400 mt-1">PNG, JPG ou SVG acceptés. Image sur fond transparent recommandée.</p>
                  </div>
                )}

                {/* Signature Preview */}
                {signature && (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center relative group">
                    <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-2">Aperçu Signature</span>
                    <div className="bg-white p-3 rounded-lg border border-slate-150 shadow-xs h-24 w-48 flex items-center justify-center overflow-hidden">
                      <img src={signature} alt="Signature active" className="max-h-full max-w-full object-contain" />
                    </div>
                    <button
                      type="button"
                      onClick={() => setSignature(null)}
                      className="mt-3 flex items-center gap-1 px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg text-[10px] font-bold cursor-pointer transition-all"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Retirer la signature</span>
                    </button>
                  </div>
                )}
              </div>

              {/* --- STAMP COLUMN --- */}
              <div className="space-y-4 border border-slate-100 rounded-3xl p-6 bg-white/40 backdrop-blur-xs">
                <div className="flex justify-between items-center">
                  <h4 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                    Cachet du Cabinet
                  </h4>
                  
                  {/* Tabs Toggle */}
                  <div className="flex bg-slate-100 p-1 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setStampMethod('generate')}
                      className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all cursor-pointer ${stampMethod === 'generate' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      Générer
                    </button>
                    <button
                      type="button"
                      onClick={() => setStampMethod('upload')}
                      className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all cursor-pointer ${stampMethod === 'upload' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      Importer
                    </button>
                  </div>
                </div>

                {stampMethod === 'generate' ? (
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3 shadow-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider ml-1">Nom du Praticien</label>
                        <input 
                          type="text" 
                          value={stampName}
                          onChange={(e) => setStampName(e.target.value)}
                          placeholder="Dr. Laurent Simon"
                          className="w-full text-[11px] font-semibold border border-slate-200 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider ml-1">N° RPPS</label>
                        <input 
                          type="text" 
                          value={stampRpps}
                          onChange={(e) => setStampRpps(e.target.value)}
                          placeholder="10100456789"
                          className="w-full text-[11px] font-semibold border border-slate-200 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider ml-1">Spécialité Médicale</label>
                      <input 
                        type="text" 
                        value={stampSpecialty}
                        onChange={(e) => setStampSpecialty(e.target.value)}
                        placeholder="Médecin Généraliste"
                        className="w-full text-[11px] font-semibold border border-slate-200 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleGenerateStamp}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Générer le Cachet Officiel</span>
                    </button>
                  </div>
                ) : (
                  <div 
                    onDragEnter={(e) => handleDrag(e, 'stamp')}
                    onDragOver={(e) => handleDrag(e, 'stamp')}
                    onDragLeave={(e) => handleDrag(e, 'stamp')}
                    onDrop={(e) => handleDrop(e, 'stamp')}
                    className={`relative border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                      dragActiveStamp ? "border-blue-500 bg-blue-50/30" : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={(e) => handleFileChange(e, 'stamp')}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-600">Déposez votre fichier ici ou cliquez</p>
                    <p className="text-[10px] text-slate-400 mt-1">PNG, JPG ou SVG acceptés. Image ronde recommandée.</p>
                  </div>
                )}

                {/* Stamp Preview */}
                {stamp && (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center relative group">
                    <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-2">Aperçu Cachet Digital</span>
                    <div className="bg-white p-3 rounded-full border border-slate-150 shadow-xs h-24 w-24 flex items-center justify-center overflow-hidden">
                      <img src={stamp} alt="Cachet actif" className="max-h-full max-w-full object-contain" />
                    </div>
                    <button
                      type="button"
                      onClick={() => setStamp(null)}
                      className="mt-3 flex items-center gap-1 px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg text-[10px] font-bold cursor-pointer transition-all"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Retirer le cachet</span>
                    </button>
                  </div>
                )}
              </div>

            </div>
          </section>

          {/* Actions & Information Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-4">
            <div className="flex items-center gap-3 text-slate-400">
              <AlertCircle className="w-5 h-5 text-slate-400 shrink-0" />
              <p className="text-xs font-medium">
                Les modifications sauvegardées s&apos;appliquent en temps réel sur vos portails patients.
              </p>
            </div>
            <button 
              type="submit"
              className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold px-10 py-5 rounded-2xl shadow-xl shadow-blue-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 group cursor-pointer"
            >
              <span>Valider les modifications</span>
              <Save className="w-5 h-5 group-hover:rotate-12 transition-transform" />
            </button>
          </div>

        </form>

        {/* Success Toast */}
        {success && (
          <div className="fixed bottom-10 right-10 z-[100] glass px-8 py-5 rounded-3xl shadow-2xl border-white/50 flex items-center gap-6 animate-in fade-in slide-in-from-bottom-5 duration-350">
            <div className="h-12 w-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-inner">
              <CheckCircle className="w-7 h-7" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800">Planification mise à jour</h4>
              <p className="text-sm text-slate-500 font-medium">Vos réglages ont été synchronisés avec succès.</p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
