import React, { useState, useEffect, useMemo } from "react";
import { 
  Users, 
  Search, 
  User, 
  Calendar, 
  Activity, 
  Phone, 
  Mail, 
  ShieldAlert, 
  Clock,
  FileText, 
  ChevronRight, 
  ChevronLeft,
  Plus, 
  X,
  Stethoscope,
  Sparkles,
  Lightbulb
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";

// Initialize Supabase on the client side using modern Vite environment variables
const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL;
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || (import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn("ATTENTION : Clés Supabase manquantes dans l'environnement !");
}

const supabase = (supabaseUrl && supabaseAnonKey) ? createClient(supabaseUrl, supabaseAnonKey) : null;

const calculateAge = (birthDateString: string | null | undefined) => {
  if (!birthDateString) return "Non renseigné";
  const today = new Date();
  const birthDate = new Date(birthDateString);
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return `${age} ans`;
};

// Types
interface ConsultationHistory {
  id: string;
  date: string;
  time: string;
  motif: string;
  notes: string;
  prescription?: string;
}

interface Patient {
  id: string;
  name: string;
  age: number;
  gender: "M" | "F";
  birthDate: string;
  phone: string;
  email: string;
  cabinetId: string;
  socialSecurity: string;
  allergies: string[];
  history: ConsultationHistory[];
}

// Dynamic doctor cabinet ID helper
const getDoctorCabinetId = (): string => {
  try {
    const stored = localStorage.getItem("doctor_profile");
    if (stored) {
      const prof = JSON.parse(stored);
      if (prof?.cabinet_id) return prof.cabinet_id;
    }
  } catch (e) {
    console.error("Error reading doctor profile for cabinet ID", e);
  }
  return "cabinet_lsimon";
};

const INITIAL_PATIENTS: Patient[] = [
  {
    id: "pat-1",
    name: "Jean Martin",
    age: 62,
    gender: "M",
    birthDate: "12/04/1964",
    phone: "06 12 34 56 78",
    email: "jean.martin@email.fr",
    cabinetId: "cabinet_lsimon",
    socialSecurity: "1 64 04 75 001 002 03",
    allergies: ["Pénicilline"],
    history: [
      { id: "h-1", date: "08/07/2026", time: "09:00", motif: "Suivi Hypertension", notes: "Tension élevée à 165/95 mmHg. Suspicion de dyspnée de stade II NYHA. Début de traitement par amlodipine 5mg.", prescription: "Amlodipine 5mg (1 comprimé par jour, le matin)" },
      { id: "h-2", date: "15/05/2026", time: "10:30", motif: "Consultation Routine", notes: "Contrôle diabète de type 2 sous metformine. HbA1c stabilisée à 6.8%. Poursuite du traitement actuel.", prescription: "Metformine 1000mg (2 comprimés par jour aux repas)" }
    ]
  },
  {
    id: "pat-2",
    name: "Léo Simon",
    age: 3,
    gender: "M",
    birthDate: "21/08/2023",
    phone: "06 98 76 54 32 (Mère)",
    email: "sophie.simon@email.fr",
    cabinetId: "cabinet_lsimon",
    socialSecurity: "1 23 08 92 123 456 78",
    allergies: ["Aucune"],
    history: [
      { id: "h-3", date: "07/07/2026", time: "15:00", motif: "Otite Aiguë", notes: "Forte fièvre à 38.9°C. Tympan droit congestif, rouge vif et bombant. Otite moyenne aiguë suppurée droite.", prescription: "Amoxicilline sirop pédiatrique (600 mg matin et soir, pendant 8 jours), Doliprane pédiatrique toutes les 6 heures si besoin" }
    ]
  },
  {
    id: "pat-3",
    name: "Alain Dupuis",
    age: 45,
    gender: "M",
    birthDate: "03/11/1980",
    phone: "06 23 45 67 89",
    email: "alain.dupuis@email.fr",
    cabinetId: "cabinet_lsimon",
    socialSecurity: "1 80 11 75 123 456 78",
    allergies: ["Aucune"],
    history: [
      { id: "h-4", date: "06/07/2026", time: "10:30", motif: "Syndrome Grippal", notes: "Température à 39.2°C, fatigue extrême, myalgies intenses et frissons brutaux. Asthme d'effort bien contrôlé.", prescription: "Paracétamol 1g toutes les 6 heures (max 4g/jour) pour douleurs/fièvre, Arrêt de travail de 5 jours" }
    ]
  },
  {
    id: "pat-4",
    name: "Sarah L.",
    age: 28,
    gender: "F",
    birthDate: "17/09/1997",
    phone: "06 34 56 78 90",
    email: "sarah.l@email.fr",
    cabinetId: "cabinet_lsimon",
    socialSecurity: "2 97 09 75 987 654 32",
    allergies: ["Sulfate"],
    history: [
      { id: "h-5", date: "08/07/2026", time: "14:30", motif: "Entorse de Cheville", notes: "Torsion interne de la cheville gauche. Oedème malléole externe. Critères d'Ottawa négatifs. Immobilisation par orthèse.", prescription: "Protocole RICE, Orthèse type Aircast pendant 3 semaines, Paracétamol 1g si douleur" }
    ]
  },
  {
    id: "pat-5",
    name: "Gérard Dubois",
    age: 54,
    gender: "M",
    birthDate: "29/01/1972",
    phone: "06 45 67 89 01",
    email: "gerard.dubois@email.fr",
    cabinetId: "cabinet_lsimon",
    socialSecurity: "1 72 01 75 123 456 78",
    allergies: ["Aucune"],
    history: [
      { id: "h-6", date: "05/07/2026", time: "09:30", motif: "Interprétation Bilan Sanguin", notes: "Dyslipidémie mixte, créatinine élevée à 13.2 mg/L, DFG à 62 mL/min (Insuffisance rénale modérée débutante).", prescription: "Conseils diététiques d'hygiène (réduction sel et lipides saturés), Contrôle sanguin rénal à faire dans 3 mois" }
    ]
  },
  {
    id: "pat-6",
    name: "Nicole Roche",
    age: 67,
    gender: "F",
    birthDate: "05/05/1959",
    phone: "06 56 78 90 12",
    email: "nicole.roche@email.fr",
    cabinetId: "cabinet_lsimon",
    socialSecurity: "2 59 05 75 123 456 78",
    allergies: ["Aspirine"],
    history: [
      { id: "h-7", date: "03/07/2026", time: "11:00", motif: "Toux fébrile (Radio)", notes: "Opacité alvéolaire lobe inférieur droit. Confirmation de pneumopathie bactérienne aiguë franche lobaire droite.", prescription: "Amoxicilline 1g (1 cp x3/jour, 7 jours), Solupred 20mg (2 cp le matin, 5 jours), Paracétamol 1g si besoin" }
    ]
  },
  {
    id: "pat-7",
    name: "Pierre Vasseur",
    age: 71,
    gender: "M",
    birthDate: "14/10/1954",
    phone: "06 67 78 90 12",
    email: "pierre.vasseur@email.fr",
    cabinetId: "cabinet_lsimon",
    socialSecurity: "1 54 10 75 123 456 78",
    allergies: ["Aucune"],
    history: [
      { id: "h-8", date: "07/07/2026", time: "16:00", motif: "Palpitations (ECG)", notes: "ECG révèle fibrillation auriculaire (FA) irrégulière avec fréquence moyenne à 118 bpm. Patient fatigué.", prescription: "Orientation cardiologue, discussion introduction anticoagulants oraux" }
    ]
  },
  {
    id: "pat-foreign",
    name: "Marie Dupont",
    age: 39,
    gender: "F",
    birthDate: "08/08/1986",
    phone: "06 00 00 00 00",
    email: "marie.dupont@email.fr",
    cabinetId: "cabinet_autre",
    socialSecurity: "2 86 08 75 123 456 78",
    allergies: ["Aucune"],
    history: [
      { id: "h-foreign", date: "05/05/2026", time: "11:00", motif: "Consultation Externe", notes: "Patient hors cabinet." }
    ]
  }
];

interface PatientListProps {
  setWorkspace?: (ws: "consultation" | "document" | "prescription" | "calendrier" | "patients" | "team") => void;
  setInputText?: (text: string) => void;
  setOutputText?: (text: string) => void;
  setEditedText?: (text: string) => void;
  setActiveTab?: (tab: "preview" | "markdown" | "editor") => void;
  setActiveAppointment?: (apt: any) => void;
}

export default function PatientList({
  setWorkspace,
  setInputText,
  setOutputText,
  setEditedText,
  setActiveTab,
  setActiveAppointment,
}: PatientListProps = {}) {
  const doctorCabinetId = getDoctorCabinetId();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  
  // New patient state
  const [newName, setNewName] = useState("");
  const [newBirthDate, setNewBirthDate] = useState("");
  const [newAge, setNewAge] = useState("");
  const [newGender, setNewGender] = useState<"M" | "F">("M");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newSecu, setNewSecu] = useState("");
  const [newAllergies, setNewAllergies] = useState("");

  // States to hold real appointments loaded from Supabase table
  const [dbAppointments, setDbAppointments] = useState<any[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);

  // Dynamically compile a fully trace-enabled consultation and report history for this patient
  const combinedHistory = useMemo(() => {
    const list: any[] = [];
    
    // 1. Add mock history
    if (selectedPatient?.history) {
      selectedPatient.history.forEach((h: any) => {
        let ts = 0;
        try {
          if (h.date) {
            const parts = h.date.split('/');
            if (parts.length === 3) {
              ts = new Date(`${parts[2]}-${parts[1]}-${parts[0]}T${h.time || "12:00"}`).getTime();
            }
          }
        } catch (e) {
          console.error(e);
        }
        
        list.push({
          id: `mock-${h.id}`,
          isMock: true,
          timestamp: ts || 0,
          date: h.date,
          time: h.time || "12:00",
          motif: h.motif,
          notes: h.notes,
          prescription: h.prescription,
          doctorName: "Dr. Laurent Simon",
          doctorSpecialty: "Médecin Généraliste",
          aiSummary: "",
          aiSuggestions: ""
        });
      });
    }

    // 2. Add database appointments with or without medical reports
    dbAppointments.forEach((apt: any) => {
      const reports = apt.medical_reports || [];
      const hasReport = reports.length > 0;
      
      let aptTimestamp = 0;
      let dateStr = "Date non spécifiée";
      let timeStr = "Heure non spécifiée";
      
      if (apt.start_time) {
        try {
          const d = new Date(apt.start_time);
          if (!isNaN(d.getTime())) {
            aptTimestamp = d.getTime();
            dateStr = d.toLocaleDateString("fr-FR");
            timeStr = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
          }
        } catch (e) {
          console.error(e);
        }
      }

      const doctorInfo = apt.profiles || apt.doctor || (Array.isArray(apt.profiles) ? apt.profiles[0] : null);
      const docName = doctorInfo?.full_name ? `Dr. ${doctorInfo.full_name}` : "Médecin Cabinet";
      const docSpec = doctorInfo?.specialty ? doctorInfo.specialty : "Généraliste";

      if (hasReport) {
        // Create an entry for each report
        reports.forEach((rep: any, idx: number) => {
          list.push({
            id: `db-report-${rep.id || idx}`,
            isMock: false,
            timestamp: rep.created_at ? new Date(rep.created_at).getTime() : aptTimestamp,
            date: rep.created_at ? new Date(rep.created_at).toLocaleDateString("fr-FR") : dateStr,
            time: rep.created_at ? new Date(rep.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : timeStr,
            motif: apt.reason_for_visit || apt.motif || "Consultation médicale",
            notes: rep.diagnosis || "Aucun détail saisi",
            prescription: rep.treatment || "Aucun traitement prescrit",
            doctorName: docName,
            doctorSpecialty: docSpec,
            aiSummary: rep.ai_summary || "",
            aiSuggestions: rep.ai_suggestions || ""
          });
        });
      } else if (apt.status === "CHECKED_OUT" || apt.status === "checked_out") {
        // Completed but no medical report stored yet
        list.push({
          id: `db-apt-${apt.id}`,
          isMock: false,
          timestamp: aptTimestamp,
          date: dateStr,
          time: timeStr,
          motif: apt.reason_for_visit || apt.motif || "Consultation médicale",
          notes: "Consultation terminée. Aucun compte-rendu médical n'a été enregistré pour ce rendez-vous.",
          prescription: "",
          doctorName: docName,
          doctorSpecialty: docSpec,
          aiSummary: "",
          aiSuggestions: ""
        });
      }
    });

    // Sort descending chronologically
    return list.sort((a, b) => b.timestamp - a.timestamp);
  }, [selectedPatient, dbAppointments]);

  // Fetch appointments from Supabase when a patient is selected
  useEffect(() => {
    if (!selectedPatient) {
      setDbAppointments([]);
      return;
    }

    async function fetchAppointments() {
      try {
        setLoadingAppointments(true);
        if (!supabase) {
          console.warn("Supabase client not initialized (missing environment variables)");
          setDbAppointments([]);
          return;
        }

        // Retrieve current logged in doctor's profile/ID
        let currentUser: any = { id: "demo-doctor-id" };
        try {
          const storedProfile = localStorage.getItem("doctor_profile");
          if (storedProfile) {
            currentUser = JSON.parse(storedProfile);
          }
        } catch (e) {
          console.error("Error reading doctor profile", e);
        }

        // Fetch appointments for this patient from any doctor in the cabinet to maintain complete medical history
        let query = supabase
          .from('appointments')
          .select('*, patient:patients(first_name, last_name, phone, email, birth_date), profiles:doctor_id(full_name, specialty), medical_reports(*)');

        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(selectedPatient.id);
        if (isUUID) {
          query = query.eq('patient_id', selectedPatient.id);
        }

        if (currentUser.cabinet_id) {
          query = query.eq('cabinet_id', currentUser.cabinet_id);
        }

        query = query.order('start_time', { ascending: false });

        const { data, error } = await query;

        console.log("Rendez-vous récupérés pour l'historique global du patient:", data);

        if (error) {
          console.error("Error fetching appointments from Supabase:", error);
          setDbAppointments([]);
          return;
        }

        if (data) {
          // Filter matching appointments by either patient ID or patient name dynamically
          const filtered = data.filter((apt: any) => {
            const aptPatientId = apt.patient_id || apt.patientId;
            
            // Resolve the name of the patient in this appointment using either the joined patient or loaded patients state
            let resolvedPatientName = "";
            if (apt.patient) {
              const fname = apt.patient.first_name || "";
              const lname = apt.patient.last_name || "";
              resolvedPatientName = `${fname} ${lname}`.trim();
            } else {
              const patientFromState = patients.find(p => p.id === aptPatientId);
              resolvedPatientName = patientFromState ? patientFromState.name : "";
            }
            
            const matchesId = aptPatientId && aptPatientId === selectedPatient.id;
            const matchesName = resolvedPatientName && selectedPatient.name && 
              resolvedPatientName.toLowerCase().includes(selectedPatient.name.toLowerCase());
            
            return matchesId || matchesName;
          });
          setDbAppointments(filtered);
        }
      } catch (err) {
        console.error("Unexpected error loading patient appointments:", err);
      } finally {
        setLoadingAppointments(false);
      }
    }

    fetchAppointments();
  }, [selectedPatient]);

  // Load patients from localStorage and merge with real database patients from Supabase
  useEffect(() => {
    async function loadPatientsAndMerge() {
      let basePatients = INITIAL_PATIENTS;
      const stored = localStorage.getItem(`patients_${doctorCabinetId}`);
      if (stored) {
        try {
          basePatients = JSON.parse(stored);
        } catch (e) {
          console.error("Error parsing stored patients", e);
        }
      }

      if (!supabase) {
        setPatients(basePatients);
        return;
      }

      try {
        const { data: dbPatients, error } = await supabase
          .from("patients")
          .select("*");

        if (error) {
          console.error("Error fetching patients from Supabase:", error);
          setPatients(basePatients);
          return;
        }

        if (dbPatients) {
          const mappedPatients: Patient[] = dbPatients.map((p: any) => {
            let ageValue = 30;
            let displayBirthDate = "15/06/1995";
            if (p.birth_date) {
              try {
                const bDate = new Date(p.birth_date);
                if (!isNaN(bDate.getTime())) {
                  const today = new Date();
                  ageValue = today.getFullYear() - bDate.getFullYear();
                  displayBirthDate = bDate.toLocaleDateString("fr-FR");
                }
              } catch (err) {
                console.error(err);
              }
            }

            return {
              id: p.id,
              name: `${p.first_name || ""} ${p.last_name || ""}`.trim() || "Patient Anonyme",
              age: ageValue,
              gender: p.gender === "Femme" || p.gender === "F" ? "F" : "M",
              birthDate: displayBirthDate,
              phone: p.phone || "Non renseigné",
              email: p.email || "Non renseigné",
              cabinetId: p.cabinet_id || doctorCabinetId,
              socialSecurity: "Non renseigné",
              allergies: p.blood_group ? [`Groupe sanguin: ${p.blood_group}`] : ["Aucune"],
              history: []
            };
          });

          const merged = [...basePatients];
          mappedPatients.forEach((mp) => {
            const exists = merged.some(
              (bp) => bp.id === mp.id || bp.name.toLowerCase() === mp.name.toLowerCase()
            );
            if (!exists) {
              merged.push(mp);
            } else {
              const index = merged.findIndex(
                (bp) => bp.name.toLowerCase() === mp.name.toLowerCase()
              );
              if (index !== -1 && merged[index].id.startsWith("pat-")) {
                merged[index].id = mp.id;
                merged[index].phone = mp.phone !== "Non renseigné" ? mp.phone : merged[index].phone;
                merged[index].email = mp.email !== "Non renseigné" ? mp.email : merged[index].email;
              }
            }
          });

          setPatients(merged);
        } else {
          setPatients(basePatients);
        }
      } catch (err) {
        console.error("Unexpected error loading and merging patients:", err);
        setPatients(basePatients);
      }
    }

    loadPatientsAndMerge();
  }, [doctorCabinetId]);

  // Save patients helper
  const savePatients = (newPatientsList: Patient[]) => {
    setPatients(newPatientsList);
    localStorage.setItem(`patients_${doctorCabinetId}`, JSON.stringify(newPatientsList));
  };

  // Filter patients by cabinet ID
  const activeCabinetPatients = patients.filter(p => p.cabinetId === doctorCabinetId);

  // Search filter
  const filteredPatients = activeCabinetPatients.filter(p => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      p.name.toLowerCase().includes(query) ||
      p.phone.includes(query) ||
      p.email.toLowerCase().includes(query) ||
      p.allergies.some(a => a.toLowerCase().includes(query))
    );
  });

  // Calculate stats
  const totalPatients = activeCabinetPatients.length;
  const avgAge = totalPatients > 0 
    ? Math.round(activeCabinetPatients.reduce((sum, p) => sum + p.age, 0) / totalPatients) 
    : 0;
  const maleCount = activeCabinetPatients.filter(p => p.gender === "M").length;
  const femaleCount = activeCabinetPatients.filter(p => p.gender === "F").length;

  // Add Patient action
  const handleAddPatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newBirthDate || !newAge) return;

    const newPatient: Patient = {
      id: `pat-${Date.now()}`,
      name: newName.trim(),
      age: parseInt(newAge) || 30,
      gender: newGender,
      birthDate: newBirthDate,
      phone: newPhone.trim() || "Non renseigné",
      email: newEmail.trim() || "Non renseigné",
      cabinetId: doctorCabinetId,
      socialSecurity: newSecu.trim() || "Non renseigné",
      allergies: newAllergies.trim() ? newAllergies.split(",").map(a => a.trim()) : ["Aucune"],
      history: []
    };

    const updated = [...patients, newPatient];
    savePatients(updated);
    setSelectedPatient(newPatient);
    setShowAddModal(false);

    // Reset fields
    setNewName("");
    setNewBirthDate("");
    setNewAge("");
    setNewGender("M");
    setNewPhone("");
    setNewEmail("");
    setNewSecu("");
    setNewAllergies("");
  };

  return (
    <div className="flex-1 flex flex-col p-4 sm:p-6 bg-slate-50 min-h-0 overflow-y-auto">
      {/* Page Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shrink-0">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-sky-600 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
              Cabinet ID: {doctorCabinetId}
            </span>
            <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
              Cabinet Médical A
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            Suivi Clinique & Dossiers Patients
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Dossiers de santé, fiches de liaison et historique chronologique des consultations.
          </p>
        </div>

        {/* Add Patient Button */}
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-md shadow-indigo-600/10 transition-all flex items-center justify-center gap-2 cursor-pointer self-start sm:self-auto border border-indigo-700"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Créer une fiche</span>
        </button>
      </div>

      {/* Cabinets Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 shrink-0 text-xs">
        <div className="bg-white p-3 border border-slate-200/80 rounded-xl shadow-xs flex flex-col justify-between">
          <span className="text-[9px] uppercase font-bold tracking-wider text-slate-400">Total Fiches</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-xl font-bold text-slate-950">{totalPatients}</span>
            <span className="text-[9px] text-slate-400">actives</span>
          </div>
        </div>
        <div className="bg-white p-3 border border-slate-200/80 rounded-xl shadow-xs flex flex-col justify-between">
          <span className="text-[9px] uppercase font-bold tracking-wider text-slate-400 font-bold text-indigo-500">Moyenne d'Âge</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-xl font-bold text-indigo-950">{avgAge} ans</span>
          </div>
        </div>
        <div className="bg-white p-3 border border-slate-200/80 rounded-xl shadow-xs flex flex-col justify-between">
          <span className="text-[9px] uppercase font-bold tracking-wider text-slate-400">Hommes</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-xl font-bold text-sky-600">{maleCount}</span>
            <span className="text-[9px] text-slate-400">({(totalPatients > 0 ? Math.round((maleCount/totalPatients)*100) : 0)}%)</span>
          </div>
        </div>
        <div className="bg-white p-3 border border-slate-200/80 rounded-xl shadow-xs flex flex-col justify-between">
          <span className="text-[9px] uppercase font-bold tracking-wider text-slate-400">Femmes</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-xl font-bold text-rose-500">{femaleCount}</span>
            <span className="text-[9px] text-slate-400">({(totalPatients > 0 ? Math.round((femaleCount/totalPatients)*100) : 0)}%)</span>
          </div>
        </div>
      </div>

      {/* Main Split Interface */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        {/* Patients Column */}
        <div className={`bg-white border border-slate-200/80 rounded-2xl shadow-sm flex flex-col overflow-hidden ${
          selectedPatient ? "hidden lg:flex lg:col-span-5" : "flex lg:col-span-12"
        }`}>
          {/* Search bar */}
          <div className="p-3.5 border-b border-slate-200 flex items-center gap-2 shrink-0">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrer les dossiers..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50/50 focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 text-xs outline-none transition-all"
              />
            </div>
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery("")}
                className="text-[10px] text-slate-400 hover:text-slate-600 p-1 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer transition-colors shrink-0"
              >
                Vider
              </button>
            )}
          </div>

          {/* Patients Listing */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredPatients.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Users className="w-8 h-8 mx-auto mb-2 text-slate-300 animate-pulse" />
                <p className="text-xs font-semibold text-slate-600">Aucun patient trouvé</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Redéfinissez votre filtre ou créez une fiche.</p>
              </div>
            ) : (
              filteredPatients.map(patient => (
                <div
                  key={patient.id}
                  onClick={() => setSelectedPatient(patient)}
                  className={`p-3.5 flex items-center justify-between cursor-pointer transition-all duration-150 ${
                    selectedPatient?.id === patient.id
                      ? "bg-indigo-50/70 border-l-3 border-indigo-600"
                      : "hover:bg-slate-50/40"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${
                      patient.gender === "F" 
                        ? "bg-rose-50 text-rose-700 border border-rose-100" 
                        : "bg-sky-50 text-sky-700 border border-sky-100"
                    }`}>
                      {patient.name.split(" ").map(n => n[0]).join("")}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-xs truncate">
                        {patient.name}
                      </h3>
                      <div className="flex items-center gap-1 mt-0.5 text-[9px] text-slate-400 font-medium">
                        <span>{patient.gender === "M" ? "Homme" : "Femme"}</span>
                        <span>•</span>
                        <span>{patient.age} ans</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {patient.allergies && patient.allergies[0] !== "Aucune" && (
                      <span className="text-[8px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-1 py-0.2 rounded uppercase flex items-center gap-0.5">
                        <ShieldAlert className="w-2.5 h-2.5 text-amber-600" />
                        Allergie
                      </span>
                    )}
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* History / Detail Panel Column */}
        {selectedPatient ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm flex flex-col lg:col-span-7 overflow-hidden">
            {/* Panel Header */}
            <div className="p-3.5 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setSelectedPatient(null)}
                  className="lg:hidden p-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg mr-1 transition-all cursor-pointer flex items-center gap-0.5 border border-slate-255"
                  title="Retour à la liste"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="text-[10px] font-bold pr-1">Retour</span>
                </button>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                  selectedPatient.gender === "F" 
                    ? "bg-rose-100 text-rose-800" 
                    : "bg-sky-100 text-sky-800"
                }`}>
                  {selectedPatient.name.split(" ").map(n => n[0]).join("")}
                </div>
                <div>
                  <h2 className="font-bold text-slate-900 text-xs">{selectedPatient.name}</h2>
                  <p className="text-[9px] text-slate-400 font-semibold font-mono">Dossier médical rattaché</p>
                </div>
              </div>
              
              <button
                onClick={() => setSelectedPatient(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-200/50 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Panel Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Personal Info Grid */}
              <div className="bg-slate-50 border border-slate-150 rounded-xl p-3 grid grid-cols-2 gap-y-2 gap-x-3 text-[11px]">
                <div className="flex flex-col">
                  <span className="text-[8px] uppercase font-bold text-slate-400">Date de Naissance</span>
                  <span className="font-medium text-slate-700 mt-0.5">{selectedPatient.birthDate} ({selectedPatient.age} ans)</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[8px] uppercase font-bold text-slate-400">Sécurité Sociale</span>
                  <span className="font-mono text-slate-700 mt-0.5">{selectedPatient.socialSecurity}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[8px] uppercase font-bold text-slate-400">Téléphone</span>
                  <span className="font-medium text-slate-700 mt-0.5 flex items-center gap-1.5">
                    <Phone className="w-3 h-3 text-slate-400" />
                    {selectedPatient.phone}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[8px] uppercase font-bold text-slate-400">E-mail</span>
                  <span className="font-medium text-slate-700 mt-0.5 flex items-center gap-1.5 truncate">
                    <Mail className="w-3 h-3 text-slate-400" />
                    {selectedPatient.email}
                  </span>
                </div>
                <div className="col-span-2 flex flex-col pt-1.5 border-t border-slate-200">
                  <span className="text-[8px] uppercase font-bold text-rose-500 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                    Allergies signalées
                  </span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedPatient.allergies.map((allergy, idx) => (
                      <span 
                        key={idx} 
                        className={`text-[8px] font-bold px-2 py-0.5 rounded-full border ${
                          allergy === "Aucune" 
                            ? "bg-slate-100 text-slate-500 border-slate-200" 
                            : "bg-red-50 text-red-700 border-red-200"
                        }`}
                      >
                        {allergy}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Rendez-vous (Supabase appointments table) */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3.5 shadow-xs">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-indigo-600" />
                    Rendez-vous programmés (Table appointments - Supabase)
                  </h3>
                  <span className="text-[9px] uppercase font-bold tracking-wider text-sky-600 bg-sky-50 px-2 py-0.5 rounded border border-sky-200 animate-pulse">
                    En Direct
                  </span>
                </div>

                {loadingAppointments ? (
                  <div className="py-6 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-1">
                    <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                    <span>Recherche des rendez-vous...</span>
                  </div>
                ) : dbAppointments.length === 0 ? (
                  <div className="text-center py-6 bg-slate-50/50 rounded-xl border border-dashed border-slate-200 text-slate-400 text-xs">
                    <Calendar className="w-6 h-6 mx-auto mb-1 text-slate-300" />
                    <p className="font-medium text-slate-500">Aucun rendez-vous planifié dans Supabase</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Visitez l'onglet Calendrier pour planifier un rendez-vous.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 bg-slate-50/50 rounded-xl border border-slate-200/60 overflow-hidden">
                    {dbAppointments.map((apt) => {
                      const motifText = apt.reason_for_visit || apt.motif || "Consultation";
                      const isConfirmed = apt.status === "CONFIRMED" || apt.status === "confirmed" || !apt.status;
                      
                      // Format date/time
                      let displayDate = apt.day || "Date non spécifiée";
                      let displayTime = apt.time || "Heure non spécifiée";
                      
                      if (apt.start_time) {
                        try {
                          const d = new Date(apt.start_time);
                          if (!isNaN(d.getTime())) {
                            displayDate = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
                            displayTime = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
                          }
                        } catch (e) {
                          console.error(e);
                        }
                      }

                      const doctorInfo = apt.profiles || apt.doctor || (Array.isArray(apt.profiles) ? apt.profiles[0] : null);
                      const doctorName = doctorInfo?.full_name ? `Dr. ${doctorInfo.full_name}` : "Médecin Cabinet";
                      const doctorSpecialty = doctorInfo?.specialty ? ` (${doctorInfo.specialty})` : "";

                      return (
                        <div key={apt.id} className="p-3 hover:bg-slate-50 transition-colors flex items-center justify-between gap-4 text-xs">
                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex items-center gap-2 font-bold text-slate-800">
                              <Clock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                              <span className="capitalize">{displayDate} à {displayTime}</span>
                            </div>
                            <p className="text-[11px] text-slate-600 truncate">
                              <span className="text-slate-400 font-medium">Patient :</span> {apt.patient ? `${apt.patient.first_name || ""} ${apt.patient.last_name || ""}`.trim() || "Patient Anonyme" : (apt.patient_id ? `Patient ID: ${apt.patient_id}` : "Nom non renseigné")} {apt.patient?.birth_date ? `(${calculateAge(apt.patient.birth_date)})` : ""}
                            </p>
                            <p className="text-[11px] text-slate-600 truncate">
                              <span className="text-slate-400 font-medium">Motif :</span> {motifText}
                            </p>
                            <p className="text-[11px] text-slate-600 truncate flex items-center gap-1.5 mt-0.5">
                              <span className="text-slate-400 font-medium">Médecin :</span> 
                              <span className="font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded text-[10px]">
                                {doctorName}{doctorSpecialty}
                              </span>
                            </p>
                          </div>
                          
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => {
                                const patientObj = apt.patient;
                                const fname = patientObj?.first_name || selectedPatient?.name.split(" ")[0] || "Patient";
                                const lname = patientObj?.last_name || selectedPatient?.name.split(" ").slice(1).join(" ") || "Anonyme";
                                const bdate = patientObj?.birth_date || "";
                                const age = calculateAge(bdate);
                                const reason = apt.reason_for_visit || apt.motif || "Consultation";
                                
                                const systemPrompt = `[CONTEXTE PATIENT AUTOMATIQUE]
Nom du Patient : ${fname} ${lname}
Âge : ${age}
Motif de la visite : ${reason}

Bonjour Gemini. Je démarre la consultation avec ce patient. Prépare-toi à analyser notre discussion (via le microphone) pour remplir le dossier médical.`;

                                if (setInputText) setInputText(systemPrompt);
                                if (setOutputText) setOutputText(`### 🚀 Assistant IA\n\n**Dossier de ${fname} ${lname} chargé. Je vous écoute.**\n\nVous pouvez maintenant activer le microphone du cabinet médical pour dicter les notes cliniques ou taper vos constatations à gauche, puis cliquer sur **Générer le Compte-Rendu** pour obtenir un rapport d'examen structuré.`);
                                if (setEditedText) setEditedText(`### 🚀 Assistant IA\n\n**Dossier de ${fname} ${lname} chargé. Je vous écoute.**\n\nVous pouvez maintenant activer le microphone du cabinet médical pour dicter les notes cliniques ou taper vos constatations à gauche, puis cliquer sur **Générer le Compte-Rendu** pour obtenir un rapport d'examen structuré.`);
                                if (setActiveTab) setActiveTab("preview");
                                if (setWorkspace) setWorkspace("consultation");
                                if (setActiveAppointment) {
                                  setActiveAppointment({
                                    id: apt.id,
                                    patientId: apt.patient_id || apt.patientId || selectedPatient?.id || "pat-1",
                                    patientName: `${fname} ${lname}`,
                                    age: age,
                                    motif: reason
                                  });
                                }
                              }}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1 cursor-pointer border border-indigo-700"
                            >
                              <span>Consultation 🚀</span>
                            </button>
                            
                            <span className={`text-[9px] font-bold px-2.5 py-0.5 rounded-full border ${
                              isConfirmed 
                                ? "bg-emerald-50 border-emerald-200 text-emerald-700" 
                                : "bg-amber-50 border-amber-200 text-amber-700"
                            }`}>
                              {isConfirmed ? "Confirmé" : "En attente"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Consultation History Timeline */}
              <div>
                <h3 className="font-bold text-slate-900 text-xs flex items-center justify-between gap-1.5 mb-2.5">
                  <span className="flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-indigo-600" />
                    Historique Médical Complet ({combinedHistory.length})
                  </span>
                  <span className="text-[10px] text-indigo-500 font-bold bg-indigo-50/50 px-2 py-0.5 rounded border border-indigo-100">
                    Cabinet Partagé
                  </span>
                </h3>

                {combinedHistory.length === 0 ? (
                  <div className="text-center py-8 bg-slate-50/50 rounded-xl border border-dashed border-slate-200 text-slate-400">
                    <FileText className="w-8 h-8 mx-auto mb-1.5 text-slate-300" />
                    <p className="text-xs font-semibold">Aucun historique de consultation</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Aucun compte-rendu ou consultation n'a été enregistré.</p>
                  </div>
                ) : (
                  <div className="relative pl-3.5 border-l-2 border-slate-200 ml-1.5 space-y-4">
                    {combinedHistory.map(item => (
                      <div key={item.id} className="relative text-xs">
                        {/* Timeline node */}
                        <div className="absolute -left-[21px] top-1.5 w-2 h-2 bg-indigo-600 rounded-full ring-3 ring-white"></div>
                        
                        <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3.5 hover:border-slate-300 hover:shadow-xs transition-all">
                          <div className="flex flex-wrap justify-between items-start gap-2">
                            <div className="space-y-1">
                              <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-1.5 py-0.5 rounded border border-indigo-100">
                                {item.motif}
                              </span>
                              <div className="text-[10px] text-slate-500 font-medium flex items-center gap-1 mt-1">
                                <span className="font-semibold text-indigo-800">{item.doctorName}</span>
                                <span className="text-slate-300">|</span>
                                <span className="text-[9px] text-slate-400 italic">{item.doctorSpecialty}</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="text-[9px] text-slate-500 font-mono block">
                                {item.date} à {item.time}
                              </span>
                              {!item.isMock && (
                                <span className="inline-block text-[8px] uppercase font-bold text-emerald-600 bg-emerald-50 px-1 py-0.2 rounded mt-0.5 border border-emerald-100">
                                  Dossier Réel
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="border-t border-slate-100 pt-2 space-y-2.5">
                            <div>
                              <strong className="text-slate-400 block text-[8px] uppercase font-bold tracking-wider mb-0.5">Observations & Compte-Rendu</strong>
                              <p className="text-slate-700 leading-relaxed font-medium whitespace-pre-wrap">
                                {item.notes}
                              </p>
                            </div>

                            {item.prescription && (
                              <div className="bg-emerald-50/45 p-2 rounded-lg border border-emerald-100/60">
                                <strong className="text-emerald-700 block text-[8px] uppercase font-bold tracking-wider mb-1 flex items-center gap-1">
                                  <Stethoscope className="w-3.5 h-3.5 text-emerald-500" />
                                  Ordonnance / Traitement
                                </strong>
                                <p className="text-emerald-900 font-semibold italic whitespace-pre-wrap">
                                  {item.prescription}
                                </p>
                              </div>
                            )}

                            {item.aiSummary && (
                              <div className="bg-purple-50/45 p-2 rounded-lg border border-purple-100/60">
                                <strong className="text-purple-700 block text-[8px] uppercase font-bold tracking-wider mb-1 flex items-center gap-1">
                                  <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                                  Synthèse IA (Cabinet)
                                </strong>
                                <p className="text-purple-900 font-medium whitespace-pre-wrap">
                                  {item.aiSummary}
                                </p>
                              </div>
                            )}

                            {item.aiSuggestions && (
                              <div className="bg-sky-50/45 p-2 rounded-lg border border-sky-100/60">
                                <strong className="text-sky-700 block text-[8px] uppercase font-bold tracking-wider mb-1 flex items-center gap-1">
                                  <Lightbulb className="w-3.5 h-3.5 text-sky-500" />
                                  Directives IA
                                </strong>
                                <p className="text-sky-900 font-medium whitespace-pre-wrap">
                                  {item.aiSuggestions}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-slate-100 border border-dashed border-slate-200 rounded-2xl lg:col-span-7 flex flex-col items-center justify-center p-6 text-center min-h-[250px]">
            <div className="w-12 h-12 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-300 shadow-xs mb-2">
              <Users className="w-6 h-6 text-indigo-400/80" />
            </div>
            <h3 className="font-bold text-slate-900 text-xs">Sélectionnez un patient</h3>
            <p className="text-[11px] text-slate-400 mt-0.5 max-w-xs leading-relaxed">
              Sélectionnez un dossier à gauche pour afficher ses détails cliniques et son historique de consultation.
            </p>
          </div>
        )}
      </div>

      {/* Add Patient Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <form 
            onSubmit={handleAddPatient}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xl max-w-md w-full relative"
          >
            <button 
              type="button"
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 mb-3 text-indigo-600">
              <Users className="w-4 h-4" />
              <h3 className="font-bold text-slate-900 text-sm">Créer une Fiche Patient</h3>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
              <div className="col-span-2">
                <label className="block text-slate-600 font-bold mb-1">Nom complet *</label>
                <input
                  type="text"
                  required
                  placeholder="ex: Marie Curie"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-bold mb-1">Date de Naissance *</label>
                <input
                  type="text"
                  required
                  placeholder="ex: 07/11/1867"
                  value={newBirthDate}
                  onChange={(e) => setNewBirthDate(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-bold mb-1">Âge *</label>
                <input
                  type="number"
                  required
                  placeholder="ex: 55"
                  value={newAge}
                  onChange={(e) => setNewAge(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-bold mb-1">Genre *</label>
                <select
                  value={newGender}
                  onChange={(e) => setNewGender(e.target.value as "M" | "F")}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium"
                >
                  <option value="M">Masculin</option>
                  <option value="F">Féminin</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 font-bold mb-1">Téléphone</label>
                <input
                  type="text"
                  placeholder="ex: 06 00 00 00 00"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-slate-600 font-bold mb-1">Email</label>
                <input
                  type="email"
                  placeholder="ex: marie.curie@radium.fr"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-slate-600 font-bold mb-1">Sécurité Sociale</label>
                <input
                  type="text"
                  placeholder="ex: 2 67 11 75 999 999 99"
                  value={newSecu}
                  onChange={(e) => setNewSecu(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 font-mono"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-slate-600 font-bold mb-1">Allergies (séparées par virgule)</label>
                <input
                  type="text"
                  placeholder="ex: Pénicilline, Aspirine"
                  value={newAllergies}
                  onChange={(e) => setNewAllergies(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2 rounded-xl transition-all cursor-pointer border border-slate-200"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 rounded-xl transition-all cursor-pointer border border-indigo-700"
              >
                Créer la Fiche
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
