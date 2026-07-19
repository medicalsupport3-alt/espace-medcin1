import React, { useState, useEffect } from "react";
import { Calendar, Lock, ChevronLeft, ChevronRight, Clock, Sparkles, FileText, X } from "lucide-react";
import { createClient } from "@supabase/supabase-js";

// Initialize Supabase
const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL;
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || (import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase = (supabaseUrl && supabaseAnonKey) ? createClient(supabaseUrl, supabaseAnonKey) : null;

const WEEK_DAYS = [
  { name: "Lundi", dayIndex: 1 },
  { name: "Mardi", dayIndex: 2 },
  { name: "Mercredi", dayIndex: 3 },
  { name: "Jeudi", dayIndex: 4 },
  { name: "Vendredi", dayIndex: 5 },
  { name: "Samedi", dayIndex: 6 },
  { name: "Dimanche", dayIndex: 0 }
];

const START_HOUR = 8;
const END_HOUR = 18;
const TOTAL_MINUTES = (END_HOUR - START_HOUR) * 60; // 600 mins (08:00 to 18:00)

interface Schedule {
  day_of_week: number;
  is_working_day: boolean;
  work_start_time: string;
  work_end_time: string;
  break_start_time: string;
  break_end_time: string;
}

interface Appointment {
  id: string;
  patient_id: string;
  patient_name: string;
  patient_age: string;
  reason: string;
  start_time: string;
  end_time: string;
  dayIndexInWeek: number; // 0 to 6
}

interface DoctorCalendarProps {
  currentUser?: any;
  setWorkspace?: (ws: "consultation" | "document" | "prescription" | "calendrier" | "patients" | "team" | "manual_consultation" | "settings") => void;
  setActiveAppointment?: (apt: any) => void;
  setInputText?: (txt: string) => void;
  setOutputText?: (txt: string) => void;
  setEditedText?: (txt: string) => void;
  setActiveTab?: (tab: "preview" | "markdown" | "editor") => void;
}

const calculateAge = (birthDateStr: string | null) => {
  if (!birthDateStr) return "Âge non précisé";
  try {
    const birthDate = new Date(birthDateStr);
    if (isNaN(birthDate.getTime())) return "Âge non précisé";
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return `${age} ans`;
  } catch (e) {
    return "Âge non précisé";
  }
};

export default function DoctorCalendar({
  currentUser,
  setWorkspace,
  setActiveAppointment,
  setInputText,
  setOutputText,
  setEditedText,
  setActiveTab
}: DoctorCalendarProps) {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [loading, setLoading] = useState(true);
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);

  const doctorId = currentUser?.id || "demo-doctor-id";

  // Helper to get Monday of the week for a given date
  const getMonday = (d: Date) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - (day === 0 ? 6 : day - 1);
    return new Date(date.setDate(diff));
  };

  const monday = getMonday(currentDate);

  // Generate 7 dates of the week from Monday to Sunday
  const datesOfWeek = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });

  useEffect(() => {
    async function fetchData() {
      if (!currentUser) return;
      setLoading(true);

      if (!supabase) {
        console.warn("Supabase non configuré pour le calendrier - Utilisation du mode Démo local.");
        setLoading(false);
        return;
      }

      const startOfWeek = new Date(monday);
      startOfWeek.setHours(0, 0, 0, 0);
      const endOfWeek = new Date(monday);
      endOfWeek.setDate(monday.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);

      const startOfWeekStr = startOfWeek.toISOString();
      const endOfWeekStr = endOfWeek.toISOString();

      const query = supabase
        .from("appointments")
        .select(`
          id,
          patient_id,
          start_time,
          end_time,
          reason_for_visit,
          patient:patients (id, first_name, last_name, birth_date)
        `)
        .eq("doctor_id", doctorId)
        .gte("start_time", startOfWeekStr)
        .lte("start_time", endOfWeekStr);

      if (currentUser.cabinet_id) {
        query.eq("cabinet_id", currentUser.cabinet_id);
      }

      const [scheduleRes, apptRes] = await Promise.all([
        supabase.from("doctor_schedules").select("*").eq("doctor_id", doctorId),
        query
      ]);

      if (scheduleRes.data) {
        setSchedules(scheduleRes.data);
      }

      if (apptRes.data) {
        const formattedAppts = apptRes.data.map((a: any) => {
          const sDate = new Date(a.start_time);
          const yyyymmdd = sDate.toISOString().split("T")[0];
          
          // Match with day of week (Lundi is 0, Mardi is 1, etc.)
          const dayIndexInWeek = datesOfWeek.findIndex(
            d => d.toISOString().split("T")[0] === yyyymmdd
          );

          return {
            id: a.id,
            patient_id: a.patient_id || a.patient?.id || "",
            patient_name: a.patient ? `${a.patient.first_name || ""} ${a.patient.last_name || ""}`.trim() : "Patient inconnu",
            patient_age: calculateAge(a.patient?.birth_date),
            reason: a.reason_for_visit || "Consultation standard",
            start_time: a.start_time,
            end_time: a.end_time,
            dayIndexInWeek
          };
        });
        setAppointments(formattedAppts);
      }
      setLoading(false);
    }
    fetchData();
  }, [doctorId, currentDate]);

  const getScheduleForDay = (dayIndex: number) => schedules.find(s => s.day_of_week === dayIndex);

  const parseTimeToMinutes = (timeStr: string) => {
    if (!timeStr) return 0;
    const [h, m] = timeStr.split(":").map(Number);
    const calculated = (h - START_HOUR) * 60 + m;
    return Math.max(0, Math.min(TOTAL_MINUTES, calculated));
  };

  const handlePrevWeek = () => {
    const prev = new Date(currentDate);
    prev.setDate(currentDate.getDate() - 7);
    setCurrentDate(prev);
  };

  const handleNextWeek = () => {
    const next = new Date(currentDate);
    next.setDate(currentDate.getDate() + 7);
    setCurrentDate(next);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const getWeekRangeLabel = () => {
    const start = datesOfWeek[0];
    const end = datesOfWeek[6];
    
    const startDay = start.getDate();
    const startMonth = start.toLocaleDateString("fr-FR", { month: "long" });
    const startYear = start.getFullYear();
    
    const endDay = end.getDate();
    const endMonth = end.toLocaleDateString("fr-FR", { month: "long" });
    const endYear = end.getFullYear();
    
    if (startYear !== endYear) {
      return `du ${startDay} ${startMonth} ${startYear} au ${endDay} ${endMonth} ${endYear}`;
    }
    if (startMonth !== endMonth) {
      return `du ${startDay} ${startMonth} au ${endDay} ${endMonth} ${startYear}`;
    }
    return `du ${startDay} au ${endDay} ${startMonth} ${startYear}`;
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-50/30 p-6 min-h-0 w-full" id="calendar-container">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            <Calendar className="w-6 h-6 text-indigo-600" />
            Planning de l'activité
          </h1>
          <p className="text-xs text-slate-500 mt-1 capitalize font-medium">
            Semaine {getWeekRangeLabel()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleToday}
            className="px-4 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-full hover:bg-slate-50 active:bg-slate-100 transition-all cursor-pointer shadow-xs font-sans"
          >
            Aujourd'hui
          </button>
          <div className="flex items-center bg-white border border-slate-200 rounded-full p-1 shadow-xs">
            <button 
              onClick={handlePrevWeek}
              className="p-1.5 hover:bg-slate-50 rounded-full text-slate-600 active:text-slate-900 transition-all cursor-pointer"
              title="Semaine précédente"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-1 text-slate-300">|</span>
            <button 
              onClick={handleNextWeek}
              className="p-1.5 hover:bg-slate-50 rounded-full text-slate-600 active:text-slate-900 transition-all cursor-pointer"
              title="Semaine suivante"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center bg-white border border-slate-150 rounded-3xl p-10 shadow-xs">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" />
            <p className="text-xs text-slate-400 font-bold uppercase tracking-wider font-sans">Chargement de la semaine...</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-auto border border-slate-200/80 rounded-3xl bg-white shadow-sm">
          <div className="min-w-[950px] flex flex-col">
            {/* Header row with day dates */}
            <div className="flex border-b border-slate-150 bg-slate-50/50">
              <div className="w-20 shrink-0 border-r border-slate-150"></div>
              {WEEK_DAYS.map((day, idx) => {
                const date = datesOfWeek[idx];
                const isToday = new Date().toDateString() === date.toDateString();
                return (
                  <div key={day.name} className="flex-1 py-4 border-r border-slate-150 last:border-r-0 flex flex-col items-center justify-center">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-sans">{day.name}</span>
                    <span className={`mt-1.5 text-lg font-black flex items-center justify-center w-9 h-9 rounded-full ${isToday ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 font-sans' : 'text-slate-800'}`}>
                      {date.getDate()}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Grid container with relative coordinates */}
            <div className="flex relative" style={{ height: "700px" }}>
              {/* Time labels column */}
              <div className="w-20 shrink-0 border-r border-slate-150 bg-slate-50/20 flex flex-col justify-between text-right pr-4 select-none font-mono text-slate-400 text-[10px] py-1">
                {Array.from({ length: 11 }).map((_, idx) => {
                  const h = START_HOUR + idx;
                  return (
                    <div key={h} style={{ height: "0px", transform: "translateY(-4px)" }}>
                      {h < 10 ? `0${h}` : h}:00
                    </div>
                  );
                })}
              </div>

              {/* Week columns */}
              <div className="flex-1 flex">
                {WEEK_DAYS.map((day, dayIdx) => {
                  const schedule = getScheduleForDay(day.dayIndex);
                  const isWorkingDay = schedule ? schedule.is_working_day : (day.dayIndex !== 0 && day.dayIndex !== 6);
                  
                  const workStart = schedule?.work_start_time || "08:00";
                  const workEnd = schedule?.work_end_time || "18:00";
                  const breakStart = schedule?.break_start_time || "12:00";
                  const breakEnd = schedule?.break_end_time || "13:00";

                  // Convert all intervals to percentage height coordinates
                  const breakTop = (parseTimeToMinutes(breakStart) / TOTAL_MINUTES) * 100;
                  const breakHeight = ((parseTimeToMinutes(breakEnd) - parseTimeToMinutes(breakStart)) / TOTAL_MINUTES) * 100;

                  const workStartMin = parseTimeToMinutes(workStart);
                  const workEndMin = parseTimeToMinutes(workEnd);
                  
                  const preWorkTop = 0;
                  const preWorkHeight = (workStartMin / TOTAL_MINUTES) * 100;
                  
                  const postWorkTop = (workEndMin / TOTAL_MINUTES) * 100;
                  const postWorkHeight = 100 - postWorkTop;

                  // Appointments filtered for this day
                  const dayAppts = appointments.filter(a => a.dayIndexInWeek === dayIdx);

                  return (
                    <div key={day.name} className="flex-1 border-r border-slate-150 last:border-r-0 relative bg-white">
                      {/* Hour dividers */}
                      {Array.from({ length: 10 }).map((_, idx) => (
                        <div 
                          key={idx} 
                          className="absolute left-0 right-0 border-b border-slate-100" 
                          style={{ top: `${(idx + 1) * 10}%` }}
                        />
                      ))}

                      {/* Repos (Non-working day) */}
                      {!isWorkingDay ? (
                        <div className="absolute inset-0 bg-stripes flex flex-col items-center justify-between p-4">
                          <div className="w-full flex justify-center mt-4">
                            <span className="px-3 py-1 rounded-full bg-slate-150 border border-slate-200 text-slate-400 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                              <Lock className="w-3 h-3 text-slate-400" /> REPOS / FERMÉ
                            </span>
                          </div>
                          <span className="text-slate-300 font-extrabold text-2xl tracking-widest uppercase opacity-40 select-none transform -rotate-12 mb-6">
                            WEEK-END
                          </span>
                        </div>
                      ) : (
                        <>
                          {/* Outside working hours overlays */}
                          {preWorkHeight > 0 && (
                            <div 
                              className="absolute left-0 right-0 bg-slate-50/70 border-b border-slate-100 flex items-center justify-center text-[9px] text-slate-300 font-bold uppercase tracking-wider font-sans"
                              style={{ top: `${preWorkTop}%`, height: `${preWorkHeight}%` }}
                            >
                              Non-travaillé
                            </div>
                          )}
                          {postWorkHeight > 0 && (
                            <div 
                              className="absolute left-0 right-0 bg-slate-50/70 border-t border-slate-100 flex items-center justify-center text-[9px] text-slate-300 font-bold uppercase tracking-wider font-sans"
                              style={{ top: `${postWorkTop}%`, height: `${postWorkHeight}%` }}
                            >
                              Non-travaillé
                            </div>
                          )}

                          {/* Pause déjeuner */}
                          {breakHeight > 0 && (
                            <div 
                              className="absolute left-0 right-0 bg-slate-100/90 border-y border-slate-200/50 flex items-center justify-center gap-1.5 text-slate-400 text-[10px] font-bold tracking-wide shadow-xs font-sans"
                              style={{ top: `${breakTop}%`, height: `${breakHeight}%` }}
                            >
                              <Lock className="w-3.5 h-3.5 text-slate-400" /> PAUSE DÉJEUNER
                            </div>
                          )}

                          {/* Patient appointments */}
                          {dayAppts.map(appt => {
                            const sDate = new Date(appt.start_time);
                            const eDate = new Date(appt.end_time);
                            
                            const startMin = (sDate.getHours() - START_HOUR) * 60 + sDate.getMinutes();
                            const endMin = (eDate.getHours() - START_HOUR) * 60 + eDate.getMinutes();
                            const duration = endMin - startMin;

                            const apptTop = (startMin / TOTAL_MINUTES) * 100;
                            const apptHeight = (duration / TOTAL_MINUTES) * 100;

                            const timeStr = `${sDate.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} - ${eDate.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;

                            return (
                              <div 
                                key={appt.id}
                                onClick={() => setSelectedAppt(appt)}
                                className="absolute left-1 right-1 bg-gradient-to-br from-indigo-50/95 to-sky-50/95 border-l-4 border-l-indigo-500 border border-indigo-200/50 rounded-xl p-2.5 shadow-xs hover:shadow-md hover:scale-[1.01] transition-all cursor-pointer group flex flex-col justify-between overflow-hidden"
                                style={{ top: `${apptTop}%`, height: `${apptHeight}%` }}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-extrabold text-indigo-950 truncate leading-none block font-sans">
                                      {appt.patient_name}
                                    </span>
                                  </div>
                                  <span className="text-[9px] text-indigo-500 font-semibold block mt-1 tracking-tight truncate font-sans">
                                    {appt.reason}
                                  </span>
                                </div>
                                <span className="text-[9px] font-mono font-bold text-indigo-600 bg-indigo-100/50 py-0.5 px-1.5 rounded-md self-start mt-1 leading-none shrink-0">
                                  {timeStr}
                                </span>
                              </div>
                            );
                          })}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Consultation options popup modal */}
      {selectedAppt && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4" onClick={() => setSelectedAppt(null)}>
          <div 
            className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-100 animate-in fade-in-50 zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-950 p-6 text-white relative">
              <button 
                onClick={() => setSelectedAppt(null)}
                className="absolute top-4 right-4 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 p-1.5 rounded-full transition-all cursor-pointer text-sm font-bold flex items-center justify-center w-8 h-8"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-3 mb-2">
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-[10px] font-extrabold uppercase tracking-widest font-sans">
                  Fiche de Consultation
                </span>
              </div>
              <h3 className="text-xl font-extrabold tracking-tight font-sans">{selectedAppt.patient_name}</h3>
              <p className="text-indigo-200 text-xs font-semibold mt-1 font-sans">{selectedAppt.patient_age}</p>
              
              <div className="mt-4 flex items-center gap-2 text-xs text-indigo-200/80 bg-white/5 p-2.5 rounded-xl border border-white/5 font-sans">
                <Clock className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>
                  Le {new Date(selectedAppt.start_time).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} de{" "}
                  <strong>{new Date(selectedAppt.start_time).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</strong> à{" "}
                  <strong>{new Date(selectedAppt.end_time).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</strong>
                </span>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-5">
              <div>
                <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1 font-sans">Motif de visite</h4>
                <p className="text-slate-700 text-sm font-semibold bg-slate-50 border border-slate-100 rounded-xl p-3 font-sans">
                  {selectedAppt.reason}
                </p>
              </div>

              {/* Traiter avec AI Section */}
              <div className="bg-gradient-to-br from-indigo-50/60 to-sky-50/60 border border-indigo-100 rounded-2xl p-5 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full -mr-8 -mt-8 blur-lg group-hover:scale-125 transition-all duration-500" />
                <h4 className="text-indigo-950 text-xs font-extrabold flex items-center gap-2 mb-2 font-sans">
                  <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" /> Traiter avec l'Intelligence Artificielle
                </h4>
                <p className="text-[11px] text-slate-600 font-medium leading-relaxed mb-4 font-sans">
                  L'IA médicale de MedicalSupport va configurer automatiquement le dossier clinique. Utilisez l'assistant intelligent pour dicter vos observations ou générer instantanément l'ordonnance et la synthèse clinique.
                </p>
                <button
                  onClick={() => {
                    const systemPrompt = `=== CLINICAL WORKSPACE ===
Fiche Patient : ${selectedAppt.patient_name}
Motif de la visite : ${selectedAppt.reason}

Bonjour Gemini. Je démarre la consultation avec ce patient. Prépare-toi à analyser notre discussion (via le microphone) pour remplir le dossier médical.`;

                    if (setInputText) setInputText(systemPrompt);
                    if (setOutputText) setOutputText(`### 🚀 Assistant IA\n\n**Dossier de ${selectedAppt.patient_name} chargé. Je vous écoute.**\n\nVous pouvez maintenant activer le microphone du cabinet médical pour dicter les notes cliniques ou taper vos constatations à gauche, puis cliquer sur **Générer le Compte-Rendu** pour obtenir un rapport d'examen structuré.`);
                    if (setEditedText) setEditedText(`### 🚀 Assistant IA\n\n**Dossier de ${selectedAppt.patient_name} chargé. Je vous écoute.**\n\nVous pouvez maintenant activer le microphone du cabinet médical pour dicter les notes cliniques ou taper vos constatations à gauche, puis cliquer sur **Générer le Compte-Rendu** pour obtenir un rapport d'examen structuré.`);
                    if (setActiveTab) setActiveTab("preview");
                    if (setActiveAppointment) {
                      setActiveAppointment({
                        id: selectedAppt.id,
                        patientId: selectedAppt.patient_id,
                        patientName: selectedAppt.patient_name,
                        age: selectedAppt.patient_age,
                        motif: selectedAppt.reason
                      });
                    }
                    if (setWorkspace) setWorkspace("consultation");
                    setSelectedAppt(null);
                  }}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-3 px-4 rounded-xl shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer border border-indigo-700 font-sans"
                >
                  <span>Lancer l'Assistant IA 🚀</span>
                </button>
              </div>

              {/* Consultation Manuelle Section */}
              <div className="border border-slate-150 rounded-2xl p-5 bg-white relative">
                <h4 className="text-slate-800 text-xs font-extrabold flex items-center gap-2 mb-2 font-sans">
                  <FileText className="w-4 h-4 text-slate-500" /> Consultation Manuelle classique
                </h4>
                <p className="text-[11px] text-slate-500 font-medium leading-relaxed mb-4 font-sans">
                  Rédigez manuellement vos comptes-rendus cliniques de façon classique sans aide de l'IA générative.
                </p>
                <button
                  onClick={() => {
                    if (setActiveAppointment) {
                      setActiveAppointment({
                        id: selectedAppt.id,
                        patientId: selectedAppt.patient_id,
                        patientName: selectedAppt.patient_name,
                        age: selectedAppt.patient_age,
                        motif: selectedAppt.reason
                      });
                    }
                    if (setWorkspace) setWorkspace("manual_consultation");
                    setSelectedAppt(null);
                  }}
                  className="w-full bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-bold text-xs py-2.5 px-4 rounded-xl border border-slate-200 hover:border-slate-300 transition-all active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer font-sans"
                >
                  <span>Accéder à l'Espace Manuel 📋</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
