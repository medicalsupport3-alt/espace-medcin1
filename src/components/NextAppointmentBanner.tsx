import React, { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { 
  Clock, 
  User, 
  ArrowRight, 
  ChevronDown, 
  ChevronUp, 
  Sparkles, 
  Play, 
  Calendar,
  AlertCircle,
  CheckCircle2,
  BellRing
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL;
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || (import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase = (supabaseUrl && supabaseAnonKey) ? createClient(supabaseUrl, supabaseAnonKey) : null;

interface NextAppointmentBannerProps {
  currentUser: any;
  setWorkspace: (ws: "consultation" | "document" | "prescription" | "calendrier" | "patients" | "team") => void;
  setInputText: (text: string) => void;
}

export default function NextAppointmentBanner({ 
  currentUser, 
  setWorkspace, 
  setInputText 
}: NextAppointmentBannerProps) {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [activeApt, setActiveApt] = useState<any | null>(null);
  const [countdown, setCountdown] = useState<string>("");
  const [status, setStatus] = useState<"upcoming" | "in_progress" | "none">("none");
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  // Helper to generate realistic appointments relative to current time for demo/fallback purposes
  const getMockAppointmentsForToday = () => {
    const now = new Date();
    
    // Create appointments relative to current time:
    // 1. First starting in 12 minutes (immediate countdown)
    const apt1Start = new Date(now.getTime() + 12 * 60 * 1000);
    const apt1End = new Date(apt1Start.getTime() + 30 * 60 * 1000);
    
    // 2. Second starting in 1 hour 45 minutes
    const apt2Start = new Date(now.getTime() + 105 * 60 * 1000);
    const apt2End = new Date(apt2Start.getTime() + 30 * 60 * 1000);
    
    // 3. Third starting in 3 hours 15 minutes
    const apt3Start = new Date(now.getTime() + 195 * 60 * 1000);
    const apt3End = new Date(apt3Start.getTime() + 30 * 60 * 1000);

    return [
      {
        id: "mock-today-1",
        patientName: "Jean Martin",
        reason_for_visit: "Suivi Hypertension (Cardiologie)",
        start_time: apt1Start.toISOString(),
        end_time: apt1End.toISOString(),
        scenarioId: "cardio"
      },
      {
        id: "mock-today-2",
        patientName: "Léo Simon",
        reason_for_visit: "Otite Moyenne Aiguë (Pédiatrie)",
        start_time: apt2Start.toISOString(),
        end_time: apt2End.toISOString(),
        scenarioId: "pediatrie"
      },
      {
        id: "mock-today-3",
        patientName: "Alain Dupuis",
        reason_for_visit: "Syndrome Grippal Aigu",
        start_time: apt3Start.toISOString(),
        end_time: apt3End.toISOString(),
        scenarioId: "grippe"
      }
    ];
  };

  // Fetch appointments for today from Supabase or fallback
  useEffect(() => {
    let active = true;

    const loadData = async () => {
      setLoading(true);
      try {
        if (!supabase) {
          console.log("Supabase non connecté, utilisation des rendez-vous dynamiques simulés.");
          if (active) {
            setAppointments(getMockAppointmentsForToday());
            setLoading(false);
          }
          return;
        }

        const doctorId = currentUser?.id || "demo-doctor-id";
        const todayStr = new Date().toISOString().split("T")[0]; // e.g. "2026-07-14"

        const { data, error } = await supabase
          .from("appointments")
          .select(`
            id,
            start_time,
            end_time,
            status,
            reason_for_visit,
            patient_id,
            patient:patients (first_name, last_name)
          `)
          .eq("doctor_id", doctorId)
          .gte("start_time", `${todayStr}T00:00:00`)
          .lte("start_time", `${todayStr}T23:59:59`)
          .order("start_time", { ascending: true });

        if (error) throw error;

        if (data && data.length > 0) {
          const mapped = data.map((apt: any) => {
            const fname = apt.patient?.first_name || "";
            const lname = apt.patient?.last_name || "";
            const patientName = `${fname} ${lname}`.trim() || "Patient Anonyme";
            
            // Map corresponding pre-defined clinical scenarios if they match
            let scenarioId = "";
            const reasonLower = (apt.reason_for_visit || "").toLowerCase();
            if (reasonLower.includes("hypertension") || reasonLower.includes("cardio") || reasonLower.includes("tension")) {
              scenarioId = "cardio";
            } else if (reasonLower.includes("otite") || reasonLower.includes("enfant") || reasonLower.includes("bébé") || reasonLower.includes("pediatrie")) {
              scenarioId = "pediatrie";
            } else if (reasonLower.includes("grippe") || reasonLower.includes("fièvre") || reasonLower.includes("rhume")) {
              scenarioId = "grippe";
            } else if (reasonLower.includes("entorse") || reasonLower.includes("cheville") || reasonLower.includes("chute")) {
              scenarioId = "entorse";
            }

            return {
              id: apt.id,
              patientName,
              reason_for_visit: apt.reason_for_visit || "Consultation standard",
              start_time: apt.start_time,
              end_time: apt.end_time,
              scenarioId
            };
          });

          if (active) {
            setAppointments(mapped);
          }
        } else {
          // If no appointments in Supabase today, use mock ones
          if (active) {
            setAppointments(getMockAppointmentsForToday());
          }
        }
      } catch (err) {
        console.error("Erreur lors de la récupération du prochain rendez-vous:", err);
        if (active) {
          setAppointments(getMockAppointmentsForToday());
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadData();

    // Refresh appointments every 5 minutes to keep it updated with calendar modifications
    const interval = setInterval(loadData, 5 * 60 * 1000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [currentUser]);

  // Real-time ticking countdown logic
  useEffect(() => {
    if (appointments.length === 0) {
      setActiveApt(null);
      setStatus("none");
      return;
    }

    const timer = setInterval(() => {
      const now = new Date();
      
      // Find the next upcoming appointment or currently active one
      const validApts = appointments
        .map(apt => {
          return {
            ...apt,
            start: new Date(apt.start_time),
            end: new Date(apt.end_time)
          };
        })
        // Sort chronologically
        .sort((a, b) => a.start.getTime() - b.start.getTime());

      // Try to find if there is an appointment currently in progress
      const currentApt = validApts.find(apt => now >= apt.start && now < apt.end);
      
      if (currentApt) {
        setActiveApt(currentApt);
        setStatus("in_progress");
        
        // Calculate minutes remaining
        const diffMs = currentApt.end.getTime() - now.getTime();
        const minsLeft = Math.floor(diffMs / (60 * 1000));
        const secsLeft = Math.floor((diffMs % (60 * 1000)) / 1000);
        setCountdown(`En cours (reste ${minsLeft}m ${secsLeft}s)`);
      } else {
        // Find the next upcoming appointment in the future
        const upcomingApt = validApts.find(apt => now < apt.start);
        
        if (upcomingApt) {
          setActiveApt(upcomingApt);
          setStatus("upcoming");

          const diffMs = upcomingApt.start.getTime() - now.getTime();
          const hrs = Math.floor(diffMs / (3600 * 1000));
          const mins = Math.floor((diffMs % (3600 * 1000)) / (60 * 1000));
          const secs = Math.floor((diffMs % (60 * 1000)) / 1000);

          let displayStr = "";
          if (hrs > 0) {
            displayStr += `${hrs}h `;
          }
          displayStr += `${mins}m ${secs}s`;
          setCountdown(displayStr);
        } else {
          setActiveApt(null);
          setStatus("none");
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [appointments]);

  // Handle CTA action
  const handleStartConsultation = () => {
    if (!activeApt) return;

    // Switch workspace to Consultation
    setWorkspace("consultation");

    // Pre-fill the input text with appropriate clinical instructions/scenarios
    if (activeApt.scenarioId) {
      // Find the corresponding scenario content
      let content = "";
      const sc1 = [
        { id: "cardio", title: "Cardiologie", text: "Patient : Jean Martin, 62 ans..." },
        { id: "pediatrie", title: "Pédiatrie", text: "Consultation pédiatrique pour le petit Léo..." },
        { id: "grippe", title: "Médecine Générale", text: "Monsieur Dupuis Alain, 45 ans..." }
      ];
      // We will look for content in standard scenario files or just set a beautiful starting template
      if (activeApt.scenarioId === "cardio") {
        content = `Patient : ${activeApt.patientName}, 62 ans. Vient pour essoufflement anormal à l'effort modéré (dyspnée stade II NYHA) depuis 3 semaines, accompagné de céphalées matinales.\nAntécédents : Diabète type 2 sous metformine, hypercholestérolémie.\nExamen : Tension artérielle élevée à 165/95 mmHg, rythme cardiaque régulier à 82 bpm.\nDiagnostic suspecté : Poussée hypertensive non contrôlée.`;
      } else if (activeApt.scenarioId === "pediatrie") {
        content = `Patient : Léo Simon (3 ans, amené par sa maman). Forte fièvre apparue hier soir à 38.9°C.\nExamen : Oreille droite rouge, tympan congestif et bombant.\nDiagnostic : Otite moyenne aiguë congestive droite suppurée à traiter par antibiothérapie.`;
      } else if (activeApt.scenarioId === "grippe") {
        content = `Patient : ${activeApt.patientName}, 45 ans. Syndrome grippal brutal depuis 48h (myalgies, frissons, fièvre à 39.2°C, toux sèche).\nDiagnostic : Grippe saisonnière aiguë.\nPlan : Repos strict, antipyrétiques.`;
      } else {
        content = `Patient : ${activeApt.patientName}.\nMotif : ${activeApt.reason_for_visit}.\n\n[Saisissez ici les notes de consultation ou utilisez la dictée vocale...]`;
      }
      setInputText(content);
    } else {
      setInputText(`Patient : ${activeApt.patientName}\nMotif : ${activeApt.reason_for_visit}\n\n[Saisissez ici les notes de consultation ou utilisez la dictée vocale...]`);
    }
  };

  const formatTimeSlot = (startTimeStr: string, endTimeStr: string) => {
    try {
      const s = new Date(startTimeStr);
      const e = new Date(endTimeStr);
      const sh = String(s.getHours()).padStart(2, "0");
      const sm = String(s.getMinutes()).padStart(2, "0");
      const eh = String(e.getHours()).padStart(2, "0");
      const em = String(e.getMinutes()).padStart(2, "0");
      return `${sh}:${sm} - ${eh}:${em}`;
    } catch (e) {
      return "Horaire non défini";
    }
  };

  if (loading) {
    return (
      <div className="bg-slate-50 border-b border-slate-200 py-3 px-4 sm:px-6 flex items-center justify-between text-slate-400 text-xs font-mono animate-pulse">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 animate-spin text-sky-500" />
          <span>Chargement du prochain rendez-vous...</span>
        </div>
      </div>
    );
  }

  if (status === "none" || !activeApt) {
    return (
      <div className="bg-slate-50 border-b border-slate-200/60 py-3 px-4 sm:px-6 flex items-center justify-between text-slate-500 text-xs font-medium">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>Aucun autre rendez-vous programmé aujourd'hui.</span>
        </div>
        <button 
          onClick={() => setWorkspace("calendrier")}
          className="text-sky-600 hover:text-sky-700 text-xs font-bold flex items-center gap-1 cursor-pointer transition-all"
        >
          <span>Ouvrir l'agenda</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="border-b border-slate-200 bg-gradient-to-r from-sky-500/5 via-sky-600/[0.02] to-transparent relative overflow-hidden transition-all">
      {/* Background soft lighting glow */}
      <div className="absolute -left-10 -top-10 w-40 h-40 bg-sky-500/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute right-10 -bottom-10 w-40 h-40 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />

      <AnimatePresence initial={false} mode="wait">
        {!isCollapsed ? (
          <motion.div
            key="expanded"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="px-4 py-3.5 sm:px-6 sm:py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            id="next-apt-widget"
          >
            {/* Left section: Info & Details */}
            <div className="flex items-start sm:items-center gap-3.5">
              <div className={`p-2.5 rounded-xl shrink-0 ${
                status === "in_progress" 
                  ? "bg-rose-50 text-rose-600 border border-rose-100 shadow-sm animate-pulse" 
                  : "bg-sky-50 text-sky-600 border border-sky-100/80 shadow-sm"
              }`}>
                {status === "in_progress" ? (
                  <BellRing className="w-5 h-5" />
                ) : (
                  <Clock className="w-5 h-5" />
                )}
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center flex-wrap gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase border ${
                    status === "in_progress"
                      ? "bg-rose-500 text-white border-rose-500 shadow-sm"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200/60"
                  }`}>
                    {status === "in_progress" ? (
                      <>
                        <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
                        En cours
                      </>
                    ) : (
                      "Prochain rdv"
                    )}
                  </span>
                  
                  <span className="text-xs font-mono font-bold text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {formatTimeSlot(activeApt.start_time, activeApt.end_time)}
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <span className="text-sky-700">{activeApt.patientName}</span>
                  <span className="text-slate-300 font-normal">|</span>
                  <span className="text-slate-600 font-medium text-xs sm:text-sm truncate max-w-[200px] sm:max-w-xs">{activeApt.reason_for_visit}</span>
                </h3>
              </div>
            </div>

            {/* Right section: Countdown Timer & CTAs */}
            <div className="flex flex-wrap items-center gap-3 md:self-center">
              {/* Countdown badge */}
              <div className={`px-4 py-2 rounded-xl border font-mono font-bold text-sm flex items-center gap-2 shadow-sm ${
                status === "in_progress"
                  ? "bg-rose-50/70 border-rose-100 text-rose-700"
                  : "bg-sky-500/10 border-sky-200 text-sky-700"
              }`}>
                <span className="text-[11px] font-sans text-slate-500 font-medium tracking-wide uppercase">Compte à rebours :</span>
                <span className="text-base tracking-tight tabular-nums flex items-center gap-1">
                  {countdown}
                </span>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleStartConsultation}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-sky-600/10 cursor-pointer"
                  id="btn-start-countdown-apt"
                >
                  <Play className="w-3.5 h-3.5 fill-white text-white" />
                  <span>Démarrer</span>
                </button>

                <button
                  onClick={() => setWorkspace("calendrier")}
                  className="flex items-center gap-1 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                  id="btn-view-calendar"
                >
                  <span>Agenda</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>

                <button
                  onClick={() => setIsCollapsed(true)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100/80 rounded-lg transition-all cursor-pointer"
                  title="Réduire"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="collapsed"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.20, ease: "easeInOut" }}
            className="px-4 py-1.5 sm:px-6 flex items-center justify-between text-xs font-medium text-slate-600 bg-slate-50 border-b border-slate-200/40 cursor-pointer"
            onClick={() => setIsCollapsed(false)}
          >
            <div className="flex items-center gap-2 flex-1 min-w-0 py-0.5">
              <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold tracking-wider uppercase ${
                status === "in_progress" ? "bg-rose-500 text-white" : "bg-sky-100 text-sky-800"
              }`}>
                {status === "in_progress" ? "En cours" : "Prochain"}
              </span>
              <strong className="text-slate-800 truncate">{activeApt.patientName}</strong>
              <span className="text-slate-400 shrink-0">|</span>
              <span className="text-slate-500 truncate text-[11px] shrink-0">{formatTimeSlot(activeApt.start_time, activeApt.end_time)}</span>
              <span className="text-slate-400 shrink-0">|</span>
              <span className="font-mono font-bold text-sky-700 shrink-0">{countdown}</span>
            </div>
            
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] text-sky-600 font-bold hover:underline">Développer</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
