import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Stethoscope, 
  Activity, 
  FileText, 
  Clipboard, 
  Copy, 
  Check, 
  Download, 
  Mic, 
  MicOff, 
  Trash2, 
  History, 
  Edit3, 
  AlertTriangle, 
  HeartPulse, 
  Baby, 
  User, 
  Plus, 
  FileCode,
  Sparkles,
  ChevronRight,
  ClipboardCheck,
  RotateCcw,
  Pill,
  Calendar,
  Users,
  X,
  CheckCircle,
  Lock,
  LogOut,
  ShieldAlert,
  Clock,
  Menu,
  Grid,
  Printer,
  Settings
} from "lucide-react";
import Markdown from "react-markdown";
import { jsPDF } from "jspdf";
import DoctorCalendar from "./components/DoctorCalendar";
import PatientList from "./components/PatientList";
import TeamWorkspace from "./components/TeamWorkspace";
import NextAppointmentBanner from "./components/NextAppointmentBanner";
import { SignaturePad } from "./components/SignaturePad";
import RegisterDoctor from "./components/RegisterDoctor";
import ConsultationDashboard from "./components/ConsultationDashboard";
import ManualConsultationDashboard from "./components/ManualConsultationDashboard";
import DoctorSettings from "./components/DoctorSettings";
import { createClient } from "@supabase/supabase-js";

// Initialize Supabase on the client side using modern Vite environment variables
const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL;
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || (import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase = (supabaseUrl && supabaseAnonKey) ? createClient(supabaseUrl, supabaseAnonKey) : null;

// Define clinical scenarios for quick testing
interface Scenario {
  id: string;
  title: string;
  category: string;
  icon: string;
  content: string;
}

const CLINICAL_SCENARIOS: Scenario[] = [
  {
    id: "cardio",
    title: "Cardiologie (Hypertension & Dyspnée)",
    category: "Cardiologie",
    icon: "HeartPulse",
    content: `Patient : Jean Martin, 62 ans. Vient pour essoufflement anormal à l'effort modéré (dyspnée stade II NYHA) depuis 3 semaines, accompagné de céphalées matinales.
Antécédents : Diabète type 2 sous metformine, hypercholestérolémie. Pas d'allergie connue. Tabagisme sevré il y a 10 ans.
Examen : Patient conscient, orienté. Constantes physiques : Tension artérielle élevée à 165/95 mmHg mesurée aux deux bras au repos. Rythme cardiaque régulier à 82 bpm. Poids stable à 88 kg pour 1m78. Auscultation cardiaque : bruits du coeur réguliers, pas de souffle audible. Auscultation pulmonaire : murmure vésiculaire bien perçu, absence de râles.
Diagnostic suspecté : Poussée hypertensive non contrôlée avec insuffisance cardiaque débutante à confirmer.
Plan d'action : Prescrire bilan biologique complet comprenant créatinine, urée, ionogramme sanguin, glycémie à jeun et HbA1c. Demander une échographie cardiaque de repos à réaliser rapidement.
Traitement : Commencer de suite un traitement par amlodipine 5mg, 1 comprimé le matin au petit-déjeuner. Poursuivre la metformine sans changement.
Recommandations : Repos, auto-mesure tensionnelle matin et soir pendant 7 jours, arrêt du sel de table. Consulter en urgence si douleur thoracique ou dyspnée de repos.`
  },
  {
    id: "pediatrie",
    title: "Pédiatrie (Otite Moyenne Aiguë)",
    category: "Pédiatrie",
    icon: "Baby",
    content: `Consultation pédiatrique pour le petit Léo, 3 ans, amené par sa maman. Forte fièvre apparue hier soir mesurée à 38.9°C à la maison. L'enfant pleure beaucoup, se touche sans arrêt l'oreille droite, refuse de s'alimenter et dort très mal. Pas de toux ni d'écoulement nasal franc.
Antécédents : Vaccins à jour. Crèche depuis l'âge de 1 an. Épisode de rhinopharyngite il y a une semaine.
Examen : Poids à 15 kg. Température à la consultation à 38.5°C. À l'otoscopie : oreille gauche normale avec tympan gris et reflets normaux. Oreille droite : tympan congestif, rouge vif, bombant, avec perte des reliefs anatomiques. Gorge : pharynx légèrement érythémateux sans amygdalite purulente. Auscultation cardio-pulmonaire normale. Abdomen souple.
Diagnostic : Otite moyenne aiguë congestive droite suppurée à traiter par antibiothérapie.
Plan : Pas d'examen complémentaire immédiat.
Traitement : Amoxicilline suspension buvable 80 mg/kg/jour soit 600 mg matin et soir pendant 8 jours. Pour la fièvre et la douleur : Doliprane pédiatrique toutes les 6 heures si besoin.
Consignes : Consulter de nouveau si la fièvre persiste au-delà de 48 heures sous antibiotiques ou si apparition d'une tuméfaction derrière l'oreille (mastoïdite). Nettoyage du nez au sérum phy régulier.`
  },
  {
    id: "grippe",
    title: "Médecine Générale (Syndrome Grippal)",
    category: "Générale",
    icon: "Activity",
    content: `Monsieur Dupuis Alain, 45 ans. Vient pour syndrome grippal brutal depuis 48h. Myalgies diffuses sévères, frissons, céphalées intenses, toux sèche irritative et fatigue extrême. Pas de dyspnée.
Antécédents : Asthme d'effort bien contrôlé par Ventoline si besoin.
Examen : Patient fatigué, faciès fébrile. Température à 39.2°C. Pouls à 95 bpm, régulier. Tension artérielle à 120/75 mmHg. Saturation en oxygène à 98% en air ambiant. Auscultation pulmonaire : murmure vésiculaire conservé, pas de foyer pulmonaire, pas de sifflements. Pharynx normal.
Diagnostic retenu : Syndrome grippal aigu (Grippe saisonnière).
Plan d'action : Repos strict au lit, arrêt de travail de 5 jours. Pas d'examens complémentaires requis à ce stade.
Traitement : Paracétamol 1g à prendre toutes les 6 heures (maximum 4g par jour) pour les douleurs et la fièvre. Poursuite du traitement de l'asthme, Ventoline en cas de gêne respiratoire.
Consignes : Bonne hydratation. Surveiller l'apparition de difficultés respiratoires (essoufflement, tachypnée) ou de fièvre persistante au-delà de 5 jours.`
  },
  {
    id: "entorse",
    title: "Traumatologie (Entorse de Cheville)",
    category: "Traumatologie",
    icon: "Stethoscope",
    content: `Madame Sarah L., 28 ans. Chute en escalier ce matin avec torsion interne de la cheville gauche. Sensation de craquement. Douleur immédiate vive, impossibilité de poser le pied par terre au début, marche très douloureuse en boitant. Gonflement rapide de la malléole externe.
Antécédents : Entorse de la même cheville il y a 3 ans sans séquelles. Pas d'autres soucis de santé.
Examen : Cheville gauche oedématiée au niveau de la malléole externe avec ecchymose débutante. Douleur exquise à la palpation du ligament latéral externe (faisceau antérieur). Absence de douleur à la palpation de la base du 5ème métatarsien, du col du péroné, ni de la malléole interne. Flexion/extension de cheville limitée par la douleur. Critères d'Ottawa négatifs pour une fracture mais douleur trop vive pour la marche normale.
Diagnostic suspecté : Entorse du ligament latéral externe de la cheville gauche, suspicion de lésion de gravité moyenne.
Examens demandés : Prescrire radiographie de la cheville gauche face et profil pour éliminer formellement une fracture malléolaire.
Traitement : Protocole RICE (Repos, Glace, Compression par bande cohésive, Élévation). Antalgique : Paracétamol 1g si besoin. Immobilisation transitoire par orthèse de cheville type Aircast pendant 3 semaines.
Consignes : Kinésithérapie de rééducation après disparition de la phase aiguë. Revoir en consultation dans 10 jours avec les radiographies.`
  }
];

const DOCUMENT_SCENARIOS: Scenario[] = [
  {
    id: "bilan_sanguin",
    title: "Bilan Biologique (Dyslipidémie & Rein)",
    category: "Laboratoire",
    icon: "Activity",
    content: `LABORATOIRE D'ANALYSES BIOLOGIQUES - CABINET SIMON
Patient : M. Gérard Dubois, 54 ans. Date du prélèvement : 05/07/2026 à jeun.

BIOCHIMIE SANGUINE :
- Glycémie à jeun : 1.18 g/L (Normes : 0.70 - 1.10) [HORS NORMES]
- Cholestérol Total : 2.65 g/L (Normes : 1.50 - 2.00) [HORS NORMES]
- Triglycérides : 1.95 g/L (Normes : 0.50 - 1.50) [HORS NORMES]
- HDL Cholestérol : 0.38 g/L (Normes : > 0.40) [HORS NORMES]
- LDL Cholestérol (calculé) : 1.88 g/L (Normes de cible thérapeutique : < 1.16) [HORS NORMES]

FONCTION RÉNALE :
- Créatinine plasmatique : 13.2 mg/L (Normes : 7.0 - 12.0) [HORS NORMES]
- Débit de Filtration Glomérulaire (DFG par CKD-EPI) : 62 mL/min/1.73m² (Norme : > 90) [Insuffisance rénale modérée débutante stade 2]
- Urée sanguine : 0.48 g/L (Normes : 0.15 - 0.45) [HORS NORMES]

IONOGRAMME SANGUIN :
- Sodium : 139 mEq/L (Normes : 135 - 145) [Normal]
- Potassium : 4.8 mEq/L (Normes : 3.5 - 5.0) [Normal]
- Chlore : 101 mEq/L (Normes : 98 - 106) [Normal]`
  },
  {
    id: "radio_thoracique",
    title: "Radiologie Thoracique (Suspicion Foyer)",
    category: "Imagerie",
    icon: "FileText",
    content: `CENTRE D'IMAGERIE MÉDICALE DU PARC
Médecin Radiologue : Dr. H. Vance
Patient : Mme Nicole Roche, 67 ans. Date : 03/07/2026

COMPTE-RENDU DE RADIOGRAPHIE DES POUMONS ET DU THORAX (FACE & PROFIL) :

MOTIF DE L'EXAMEN : Toux fébrile depuis 5 jours avec expectorations colorées et douleur basithoracique droite.

RÉSULTATS :
- Présence d'un foyer d'alvéolite systématisé, caractérisé par une opacité homogène de taille moyenne localisée au niveau du lobe inférieur droit, effaçant partiellement le bord droit de la coupole diaphragmatique (signe de la silhouette positif).
- Pas d'anomalie de l'index cardio-thoracique (silhouette cardiaque de taille normale).
- Absence de franc épanchement pleural gazeux ou liquide (les cul-de-sacs pleuraux sont libres de chaque côté).
- Les hiles pulmonaires sont de morphologie et de taille normales.
- Trachée en position médiane. Pas d'adénopathie médiastinale compressive visible.
- Structures osseuses thoraciques intactes, pas de lésion lytique ni de fracture costale récente visible.

CONCLUSION :
Opacité alvéolaire du lobe inférieur droit évoquant fortement une pneumopathie bactérienne aiguë franche lobaire droite.`
  },
  {
    id: "ecg_fa",
    title: "ECG (Fibrillation Auriculaire)",
    category: "Cardiologie",
    icon: "HeartPulse",
    content: `RAPPORT D'ÉLECTROCARDIOGRAMME (ECG) - CLINIQUE DE CARDIOLOGIE
Opérateur : Dr. Laurent Simon
Patient : M. Pierre Vasseur, 71 ans. Date : 07/07/2026.
Circonstances : Palpitations intermittentes à début brusque, fatigue et légers vertiges lors de la station debout prolongée.

PARAMÈTRES DU TRACÉ :
- Vitesse : 25 mm/s. Sensibilité : 10 mm/mV.
- Fréquence cardiaque moyenne : 118 bpm [Tachycardie]
- Rythme : Totalement irrégulier. Absence constante d'ondes P sinusales identifiables, remplacées par des oscillations rapides de la ligne de base (ondes f de fibrillation).
- Espace PR : Non mesurable (absence d'onde P).
- Complexes QRS : Fins (durée à 84 ms), alternance d'amplitude d'un complexe à l'autre.
- Axe de QRS : Normal à +45°.
- Segment ST : Discret sous-décalage cupuliforme de 0.8 mm en V5, V6 et DI sans caractère d'ischémie aiguë circonscrite (aspect pouvant être lié à l'imprégnation ou à la fréquence rapide).
- Onde T : Normales.
- Espace QT corrigé (QTc) : Calculé à 410 ms (normal).

CONCLUSION DU TRACÉ :
Tachyarythmie complète par fibrillation auriculaire (FA) à réponse ventriculaire rapide (environ 118 bpm de moyenne).`
  }
];

const PRESCRIPTION_SCENARIOS: Scenario[] = [
  {
    id: "presc_pneumopathie",
    title: "Pneumopathie (Antibiotiques & Corticoïdes)",
    category: "Infectiologie",
    icon: "Activity",
    content: `Consignes du médecin :
Pour la pneumopathie, on part sur de l'Amoxicilline 1g, un comprimé matin, midi et soir pendant 7 jours complets. C'est important de bien finir la boîte même si ça va mieux. À prendre de préférence au début des repas pour éviter les maux de ventre.
Pour l'inflammation et la toux, on ajoute du Solupred (prednisolone) 20mg, 2 comprimés à dissoudre dans un grand verre d'eau, uniquement le matin au petit-déjeuner pendant 5 jours. Ne le prenez pas le soir car ça empêche de dormir.
En cas de fièvre supérieure à 38.5°C ou maux de tête, prenez 1 comprimé de Paracétamol 1g toutes les 6 heures si besoin (maximum 4 comprimés par jour).
Reposez-vous au maximum. Buvez au moins 1.5L d'eau par jour pour fluidifier les sécrétions.
Pas d'alcool pendant le traitement.
On se revoit dans 10 jours pour un contrôle avec une nouvelle radiographie des poumons si l'état ne s'est pas totalement amélioré. Si vous ressentez une difficulté à respirer d'ici là, contactez-moi ou faites le 15 immédiatement.`
  },
  {
    id: "presc_hypertension",
    title: "Hypertension (Amlodipine & Auto-mesure)",
    category: "Cardiologie",
    icon: "HeartPulse",
    content: `Consignes du médecin :
On va débuter un traitement pour votre tension élevée. Je vous prescris de l'Amlodipine 5mg. Vous prendrez 1 comprimé par jour, chaque matin, au cours du petit-déjeuner. C'est un traitement de fond, à prendre tous les jours à heure régulière.
Comme effets secondaires, surveillez si vous avez les chevilles qui gonflent un peu en fin de journée ou des rougeurs au visage. Si c'est le cas, signalez-le-moi au prochain contrôle.
Au niveau de l'hygiène de vie : réduisez votre consommation de sel de table (évitez de saler deux fois, limitez le fromage et la charcuterie), essayez de marcher 30 minutes par jour et limitez l'alcool.
Je vous demande de faire une auto-mesure tensionnelle à la maison pendant les 7 jours précédant notre prochain rendez-vous. Vous ferez 3 mesures le matin avant le petit-déjeuner et 3 mesures le soir avant le coucher, espacées d'une minute à chaque fois. Notez bien les résultats sur un carnet.
On se revoit dans un mois pour faire le point sur la tolérance et l'efficacité du traitement.`
  },
  {
    id: "presc_otite",
    title: "Otite Pédiatrique (Amoxicilline & Doliprane)",
    category: "Pédiatrie",
    icon: "Baby",
    content: `Consignes du médecin pour le petit Léo (15 kg) :
Pour soigner son otite aiguë, on va lui donner de l'Amoxicilline en sirop (suspension buvable). La dose est de 600 mg (ce qui correspond à la graduation 15kg sur la seringue doseuse), à donner 2 fois par jour, matin et soir, pendant une durée stricte de 8 jours. C'est capital de faire les 8 jours en entier pour éviter les récidives.
Pour calmer la douleur et faire baisser la fièvre, donnez-lui du Doliprane sirop pédiatrique (utiliser la seringue graduée au poids de l'enfant : graduation 15 kg). Vous pouvez lui en donner toutes les 6 heures si la fièvre ou la douleur reviennent, sans dépasser 4 prises par jour.
Lavez-lui le nez avec du sérum physiologique 4 à 6 fois par jour avant les repas pour bien dégager les voies respiratoires, c'est très important pour guérir l'oreille.
Surveillez bien sa température et son comportement. S'il recommence à avoir une forte fièvre après 48h de traitement, s'il vomit ses médicaments, ou si vous remarquez un gonflement rouge derrière l'oreille, ramenez-le-moi immédiatement ou allez aux urgences pédiatriques.
Pas de piscine ni de bains prolongés (pas d'eau dans l'oreille) pendant toute la durée du traitement.
Un contrôle des tympans n'est pas nécessaire s'il guérit bien, mais on se revoit si besoin.`
  }
];

interface HistoryItem {
  id: string;
  timestamp: string;
  motif: string;
  originalText: string;
  generatedText: string;
  mode: "consultation" | "document" | "prescription";
}

export default function App() {
  const [workspace, setWorkspace] = useState<"consultation" | "document" | "prescription" | "calendrier" | "patients" | "team" | "manual_consultation" | "settings">("consultation");
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [inputText, setInputText] = useState("");
  const [outputText, setOutputText] = useState("");
  const [editedText, setEditedText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeAppointment, setActiveAppointment] = useState<any | null>(null);
  const [synthesisText, setSynthesisText] = useState("");
  const [diagnosisText, setDiagnosisText] = useState("");
  const [treatmentText, setTreatmentText] = useState("");
  const [aiSuggestionsText, setAiSuggestionsText] = useState("");
  const [referralText, setReferralText] = useState("");
  const [examsText, setExamsText] = useState("");
  const [instructionsText, setInstructionsText] = useState("");
  const [activeEditorTab, setActiveEditorTab] = useState<"synthesis" | "ordonnance" | "referral" | "exams" | "instructions">("synthesis");
  const editorTabs = [
    { id: "synthesis", label: "Synthèse Clinique", desc: "Symptômes & diagnostic" },
    { id: "ordonnance", label: "Ordonnance", desc: "Médicaments & posologies" },
    { id: "referral", label: "Courrier Confrère", desc: "Orientation spécialiste" },
    { id: "exams", label: "Demande d'Examens", desc: "Radios, labos, bilans" },
    { id: "instructions", label: "Consignes de Sortie", desc: "Conseils de suivi" }
  ];
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [isSavingReport, setIsSavingReport] = useState(false);
  const [activeTab, setActiveTab] = useState<"preview" | "markdown" | "editor">("preview");
  const [isRecording, setIsRecording] = useState(false);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [dictationSupported, setDictationSupported] = useState(false);
  const [activeLoadingStep, setActiveLoadingStep] = useState(0);

  // Authentication & Session States
  const [currentUser, setCurrentUser] = useState<any | null>(() => {
    const saved = localStorage.getItem("doctor_profile");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  // Validation States (Signature & Cachet) - relocated after currentUser declaration to fix block scoping
  const [signatureImage, setSignatureImage] = useState<string | null>(() => {
    return localStorage.getItem("medical_signature") || null;
  });
  const [stampName, setStampName] = useState(() => {
    return localStorage.getItem("stamp_name") || "";
  });
  const [stampSpecialty, setStampSpecialty] = useState(() => {
    return localStorage.getItem("stamp_specialty") || "Médecine Générale";
  });
  const [stampAddress, setStampAddress] = useState(() => {
    return localStorage.getItem("stamp_address") || "12 Rue de la Paix, 75002 Paris";
  });
  const [stampPhone, setStampPhone] = useState(() => {
    return localStorage.getItem("stamp_phone") || "01 42 68 53 00";
  });
  const [stampId, setStampId] = useState(() => {
    return localStorage.getItem("stamp_id") || "RPPS : 10001234567";
  });
  const [includeSignature, setIncludeSignature] = useState(true);
  const [includeStamp, setIncludeStamp] = useState(true);
  const [showStampConfig, setShowStampConfig] = useState(false);
  const [showPremiumLockModal, setShowPremiumLockModal] = useState(false);

  // Sync user profile from Supabase to retrieve has_ai_access and other database properties
  useEffect(() => {
    async function syncUserProfile() {
      if (!currentUser?.id || !supabase) return;
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", currentUser.id)
          .maybeSingle();
        if (data && !error) {
          setCurrentUser((prev: any) => {
            if (!prev) return prev;
            const updated = { ...prev, ...data };
            localStorage.setItem("doctor_profile", JSON.stringify(updated));
            return updated;
          });
        }
      } catch (err) {
        console.error("Failed to sync user profile from Supabase:", err);
      }
    }
    syncUserProfile();
  }, [currentUser?.id]);

  useEffect(() => {
    if (currentUser?.full_name && !localStorage.getItem("stamp_name")) {
      setStampName(currentUser.full_name);
    } else if (!stampName) {
      setStampName(currentUser?.full_name || "Dr. Laurent Simon");
    }
  }, [currentUser]);

  const handleSaveSignature = (dataUrl: string | null) => {
    setSignatureImage(dataUrl);
    if (dataUrl) {
      localStorage.setItem("medical_signature", dataUrl);
    } else {
      localStorage.removeItem("medical_signature");
    }
  };

  const handleUpdateStamp = (field: string, value: string) => {
    if (field === "name") { setStampName(value); localStorage.setItem("stamp_name", value); }
    if (field === "specialty") { setStampSpecialty(value); localStorage.setItem("stamp_specialty", value); }
    if (field === "address") { setStampAddress(value); localStorage.setItem("stamp_address", value); }
    if (field === "phone") { setStampPhone(value); localStorage.setItem("stamp_phone", value); }
    if (field === "id") { setStampId(value); localStorage.setItem("stamp_id", value); }
  };

  const [authTab, setAuthTab] = useState<"login" | "signup">("login");

  // Login States
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginIsSubmitting, setLoginIsSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Doctor Registration States
  const [showSignupModal, setShowSignupModal] = useState(false);
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupName, setSignupName] = useState("");
  const [signupIsSubmitting, setSignupIsSubmitting] = useState(false);
  const [signupError, setSignupError] = useState<string | null>(null);
  const [signupSuccessData, setSignupSuccessData] = useState<any | null>(null);

  const recognitionRef = useRef<any>(null);

  // Handle doctor login with backend
  const handleLoginDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginIsSubmitting(true);

    try {
      const response = await fetch("/api/login-doctor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
        }),
      });

      const rawText = await response.text();
      let data: any;
      try {
        data = JSON.parse(rawText);
      } catch (parseErr) {
        console.error("DEBUG - Réponse brute reçue du serveur (Format Non-JSON) :", rawText);
        console.error("DEBUG - Erreur de parsing JSON :", parseErr);
        throw new Error(
          "Erreur de configuration serveur (Réponse non-JSON, code " + response.status + "). " +
          "Veuillez vérifier les variables de connexion Supabase (SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY) configurées sur l'hébergeur."
        );
      }

      if (!response.ok) {
        throw new Error(data.error || "Adresse e-mail ou mot de passe incorrect.");
      }

      setCurrentUser(data.user);
      localStorage.setItem("doctor_profile", JSON.stringify(data.user));
    } catch (err: any) {
      console.error(err);
      setLoginError(err.message || "Impossible de se connecter au serveur.");
    } finally {
      setLoginIsSubmitting(false);
    }
  };

  // Handle doctor registration with backend
  const handleRegisterDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError(null);
    setSignupIsSubmitting(true);

    try {
      const response = await fetch("/api/register-doctor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          emailDuMedecin: signupEmail,
          password: signupPassword,
          nomMedecin: signupName,
        }),
      });

      const rawText = await response.text();
      let data: any;
      try {
        data = JSON.parse(rawText);
      } catch (parseErr) {
        console.error("DEBUG - Réponse d'inscription brute reçue du serveur (Format Non-JSON) :", rawText);
        console.error("DEBUG - Erreur de parsing JSON :", parseErr);
        throw new Error(
          "Erreur de configuration serveur lors de l'inscription (Réponse non-JSON, code " + response.status + "). " +
          "Veuillez vérifier les variables de connexion Supabase (SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY) configurées sur l'hébergeur."
        );
      }

      if (!response.ok) {
        throw new Error(data.error || "Une erreur est survenue lors de l'inscription.");
      }

      setSignupSuccessData(data.user);
    } catch (err: any) {
      console.error(err);
      setSignupError(err.message || "Impossible de contacter le serveur d'inscription.");
    } finally {
      setSignupIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("doctor_profile");
    sessionStorage.removeItem("session_doctor_signature");
    sessionStorage.removeItem("session_doctor_stamp");
  };

  // Assistant / Team States
  const [assistantName, setAssistantName] = useState("");
  const [assistantEmail, setAssistantEmail] = useState("");
  const [assistantPassword, setAssistantPassword] = useState("");
  const [assistantIsSubmitting, setAssistantIsSubmitting] = useState(false);
  const [assistantSuccess, setAssistantSuccess] = useState<string | null>(null);
  const [assistantError, setAssistantError] = useState<string | null>(null);
  const [assistantsList, setAssistantsList] = useState<any[]>([]);
  const [isLoadingAssistants, setIsLoadingAssistants] = useState(false);

  const fetchCabinetAssistants = async () => {
    if (!currentUser || !currentUser.cabinet_id) return;
    setIsLoadingAssistants(true);
    try {
      const response = await fetch(`/api/cabinet-assistants?cabinet_id=${currentUser.cabinet_id}`);
      const data = await response.json();
      if (response.ok && data.success) {
        setAssistantsList(data.assistants || []);
      } else {
        console.error("Erreur chargement assistants:", data.error);
      }
    } catch (err) {
      console.error("Erreur réseau chargement assistants:", err);
    } finally {
      setIsLoadingAssistants(false);
    }
  };

  useEffect(() => {
    if (workspace === "team" && currentUser?.cabinet_id) {
      fetchCabinetAssistants();
    }
  }, [workspace, currentUser]);

  const handleRegisterAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssistantError(null);
    setAssistantSuccess(null);
    setAssistantIsSubmitting(true);

    try {
      if (!currentUser || !currentUser.cabinet_id) {
        throw new Error("Vous devez être connecté et posséder un cabinet valide pour ajouter un assistant.");
      }

      const response = await fetch("/api/register-assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: assistantEmail,
          password: assistantPassword,
          full_name: assistantName,
          cabinet_id: currentUser.cabinet_id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Une erreur est survenue lors de la création de l'assistant.");
      }

      setAssistantSuccess(`L'assistant "${data.user.full_name}" a été créé avec succès et rattaché à votre cabinet !`);
      setAssistantName("");
      setAssistantEmail("");
      setAssistantPassword("");
      
      // Refresh the assistants list
      fetchCabinetAssistants();
    } catch (err: any) {
      console.error(err);
      setAssistantError(err.message || "Impossible d'enregistrer l'assistant.");
    } finally {
      setAssistantIsSubmitting(false);
    }
  };


  // Loading phase messages adapted to workspaces
  const consultationSteps = [
    "Analyse de la transcription clinique...",
    "Recherche des antécédents médicaux...",
    "Extraction des symptômes et constantes...",
    "Structuration de l'examen physique...",
    "Formulation des conclusions diagnostiques...",
    "Finalisation des recommandations cliniques..."
  ];

  const documentSteps = [
    "Analyse structurée du document médical...",
    "Extraction des valeurs numériques et des unités...",
    "Identification des valeurs hors normes et critiques...",
    "Détection des tendances pathologiques...",
    "Mise en gras des anomalies biologiques ou physiques...",
    "Génération des points d'attention et pistes d'action..."
  ];

  const prescriptionSteps = [
    "Analyse des consignes brutes du praticien...",
    "Simplification du jargon clinique en langage patient...",
    "Structuration de la posologie et de la durée...",
    "Extraction des conseils d'hygiène et précautions...",
    "Mise en page de la fiche d'instructions claire...",
    "Génération du calendrier de suivi..."
  ];

  const loadingSteps = workspace === "consultation" 
    ? consultationSteps 
    : workspace === "document" 
      ? documentSteps 
      : prescriptionSteps;

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setDictationSupported(true);
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "fr-FR";
      
      rec.onresult = (event: any) => {
        let interimTranscript = "";
        let finalTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        if (finalTranscript) {
          setInputText(prev => prev + (prev ? " " : "") + finalTranscript);
        }
      };

      rec.onerror = (event: any) => {
        console.error("Erreur reconnaissance vocale:", event.error);
        setIsRecording(false);
      };

      rec.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = rec;
    }

  }, []);

  // Load History for the logged-in doctor/user dynamically
  useEffect(() => {
    if (!currentUser) {
      setHistory([]);
      return;
    }
    const historyKey = `consultation_history_${currentUser.id || "default"}`;
    const storedHistory = localStorage.getItem(historyKey);
    if (storedHistory) {
      try {
        setHistory(JSON.parse(storedHistory));
      } catch (e) {
        console.error("Erreur de lecture de l'historique", e);
        setHistory([]);
      }
    } else {
      setHistory([]);
    }
  }, [currentUser]);

  // Update step loader sequence
  useEffect(() => {
    let timer: any;
    if (isGenerating) {
      setActiveLoadingStep(0);
      timer = setInterval(() => {
        setActiveLoadingStep((prev) => (prev < loadingSteps.length - 1 ? prev + 1 : prev));
      }, 1500);
    } else {
      setActiveLoadingStep(0);
    }
    return () => clearInterval(timer);
  }, [isGenerating, workspace]);

  // Handle workspace change
  const handleWorkspaceChange = (newWorkspace: "consultation" | "document" | "prescription" | "calendrier" | "patients" | "team" | "manual_consultation" | "settings") => {
    if (newWorkspace === "consultation" && currentUser?.has_ai_access !== true) {
      setShowPremiumLockModal(true);
      return;
    }
    setWorkspace(newWorkspace);
    // Reset temporary states
    setInputText("");
    setOutputText("");
    setEditedText("");
    setSelectedHistoryId(null);
    setError(null);
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    }
  };

  // Audio recording toggle
  const toggleRecording = () => {
    if (!dictationSupported) {
      alert("La dictée vocale n'est pas prise en charge sur ce navigateur. Veuillez utiliser Google Chrome ou Microsoft Edge.");
      return;
    }

    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    } else {
      setIsRecording(true);
      recognitionRef.current?.start();
    }
  };

  // Generate structured report
  const handleGenerate = async () => {
    if (!inputText.trim()) {
      setError(
        workspace === "consultation" 
          ? "Veuillez saisir ou dicter des notes de consultation."
          : workspace === "document"
            ? "Veuillez coller un document médical à synthétiser (labo, radio, ECG)."
            : "Veuillez saisir des consignes de traitement à simplifier pour le patient."
      );
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch("/api/generate-report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content: inputText, mode: workspace }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "La génération a échoué.");
      }

      setOutputText(data.report);
      setEditedText(data.report);
      setActiveTab("preview");

      if (workspace === "consultation") {
        let synthesis = "";
        let ordonnance = "";
        let referral = "";
        let exams = "";
        let instructions = "";

        const sections = data.report.split(/###\s+/);
        for (const sec of sections) {
          const upperSec = sec.trim().toUpperCase();
          if (upperSec.startsWith("SYNTHÈSE CLINIQUE") || upperSec.startsWith("SYNTHESE CLINIQUE")) {
            synthesis = sec.replace(/^(SYNTHÈSE CLINIQUE|SYNTHESE CLINIQUE)\s*\r?\n*/i, "").trim();
          } else if (upperSec.startsWith("ORDONNANCE")) {
            ordonnance = sec.replace(/^(ORDONNANCE)\s*\r?\n*/i, "").trim();
          } else if (upperSec.startsWith("COURRIER CONFRÈRE") || upperSec.startsWith("COURRIER CONFRERE")) {
            referral = sec.replace(/^(COURRIER CONFRÈRE|COURRIER CONFRERE)\s*\r?\n*/i, "").trim();
          } else if (upperSec.startsWith("DEMANDE D'EXAMENS") || upperSec.startsWith("DEMANDE D'EXAMEN") || upperSec.startsWith("DEMANDE EXAMENS")) {
            exams = sec.replace(/^(DEMANDE D'EXAMENS|DEMANDE D'EXAMEN|DEMANDE EXAMENS)\s*\r?\n*/i, "").trim();
          } else if (upperSec.startsWith("CONSIGNES DE SORTIE") || upperSec.startsWith("CONSIGNE DE SORTIE")) {
            instructions = sec.replace(/^(CONSIGNES DE SORTIE|CONSIGNE DE SORTIE)\s*\r?\n*/i, "").trim();
          }
        }

        setSynthesisText(synthesis || data.report);
        setTreatmentText(ordonnance || "");
        setReferralText(referral || "");
        setExamsText(exams || "");
        setInstructionsText(instructions || "");

        // Prefill for compatibility
        setDiagnosisText(synthesis ? (synthesis.split("\n")[0] || "") : "");
        setAiSuggestionsText(`### COURRIER CONFRÈRE\n${referral || "Non applicable"}\n\n### DEMANDE D'EXAMENS\n${exams || "Aucun"}\n\n### CONSIGNES DE SORTIE\n${instructions || "Aucune"}`);
      }

      // Extract a simple Title / Motif for the history item
      let extractedTitle = "";
      if (workspace === "consultation") {
        const motifMatch = data.report.match(/\*\*Motif de consultation\s*:\s*\*\*\s*(.*?)(?=\n|\*|$)/i);
        extractedTitle = motifMatch && motifMatch[1] ? "CR: " + motifMatch[1].trim() : "Compte-Rendu";
      } else if (workspace === "prescription") {
        const titleMatch = data.report.match(/\*\*(.*?)\*\*\s*:/i);
        extractedTitle = titleMatch && titleMatch[1] ? "Instruc: " + titleMatch[1].trim() : "Fiche Patient";
        if (extractedTitle.length > 35) {
          extractedTitle = "Fiche Patient";
        }
      } else {
        const titleMatch = data.report.match(/###\s*(🚩|📊|💡)\s*(.*?)(?=\n|$)/i);
        extractedTitle = titleMatch && titleMatch[2] ? "Synthèse: " + titleMatch[2].trim() : "Synthèse Document";
        if (extractedTitle.length > 35) {
          extractedTitle = "Synthèse Document";
        }
      }

      // Save to local history
      const newItem: HistoryItem = {
        id: Date.now().toString(),
        timestamp: new Date().toLocaleString("fr-FR", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        }),
        motif: extractedTitle,
        originalText: inputText,
        generatedText: data.report,
        mode: workspace as "consultation" | "document" | "prescription"
      };

      const updatedHistory = [newItem, ...history];
      setHistory(updatedHistory);
      const historyKey = `consultation_history_${currentUser?.id || "default"}`;
      localStorage.setItem(historyKey, JSON.stringify(updatedHistory));
      setSelectedHistoryId(newItem.id);

    } catch (err: any) {
      setError(err.message || "Une erreur réseau est survenue.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Save changes from editor tab back to outputText
  const handleSaveEdits = () => {
    setOutputText(editedText);
    
    // Update active history item if selected
    if (selectedHistoryId) {
      const updatedHistory = history.map(item => {
        if (item.id === selectedHistoryId) {
          return { ...item, generatedText: editedText };
        }
        return item;
      });
      setHistory(updatedHistory);
      const historyKey = `consultation_history_${currentUser?.id || "default"}`;
      localStorage.setItem(historyKey, JSON.stringify(updatedHistory));
    }
    setActiveTab("preview");
  };

  // Generate medical document as PDF client-side
  const generatePDF = (title: string, content: string) => {
    try {
      const doc = new jsPDF();
      
      // Header details
      const cabinetName = currentUser?.full_name ? `Cabinet Dr. ${currentUser.full_name}` : "Cabinet Médical Connecté";
      
      // Top background accent band
      doc.setFillColor(14, 165, 233); // Sky-500
      doc.rect(0, 0, 210, 8, "F");

      // Cabinet name
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(15, 23, 42); // Slate-900
      doc.text(cabinetName.toUpperCase(), 20, 25);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139); // Slate-500
      doc.text("Service de Consultation et Suivi Thérapeutique", 20, 31);
      doc.text(`Date d'édition : ${new Date().toLocaleDateString("fr-FR")}`, 140, 25);
      
      // Patient Box
      const patientName = activeAppointment?.patientName || "Patient Anonyme";
      const patientAge = activeAppointment?.age ? `, Âge : ${activeAppointment.age}` : "";
      
      doc.setFillColor(248, 250, 252); // Slate-50
      doc.setDrawColor(226, 232, 240); // Slate-200
      doc.roundedRect(20, 38, 170, 16, 2, 2, "FD");
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85); // Slate-700
      doc.text("DOSSIER PATIENT", 25, 44);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42); // Slate-900
      doc.text(`M./Mme : ${patientName}${patientAge}`, 25, 49);
      
      // Document Title
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(2, 132, 199); // Sky-600
      doc.text(title.toUpperCase(), 20, 68);
      
      // Decorative thin line
      doc.setDrawColor(14, 165, 233); // Sky-500
      doc.setLineWidth(1);
      doc.line(20, 71, 60, 71);
      
      // Body content
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59); // Slate-800
      
      // Split text into lines of 170mm width
      const textToRender = content && content.trim() ? content : "Aucun contenu renseigné.";
      const splitText = doc.splitTextToSize(textToRender, 170);
      
      let yPosition = 79;
      const pageHeight = doc.internal.pageSize.height;
      
      for (const line of splitText) {
        if (yPosition > pageHeight - 50) {
          doc.addPage();
          // Keep sky accent on top of new pages
          doc.setFillColor(14, 165, 233);
          doc.rect(0, 0, 210, 8, "F");
          yPosition = 25;
        }
        doc.text(line, 20, yPosition);
        yPosition += 6;
      }
      
      // Validation box rendering based on toggles
      if (includeSignature || includeStamp) {
        if (yPosition > pageHeight - 65) {
          doc.addPage();
          doc.setFillColor(14, 165, 233);
          doc.rect(0, 0, 210, 8, "F");
          yPosition = 25;
        }
        
        yPosition += 15;

        // 1. Draw Stamp on the left
        if (includeStamp) {
          doc.setFillColor(250, 245, 255); // Purple tint
          doc.setDrawColor(79, 70, 229); // Violet-600
          doc.setLineWidth(0.5);
          doc.roundedRect(20, yPosition, 80, 32, 1, 1, "FD");

          doc.setFont("helvetica", "bold");
          doc.setFontSize(8.5);
          doc.setTextColor(79, 70, 229); // Violet
          doc.text((stampName || "Cabinet Dr. Laurent Simon").toUpperCase(), 24, yPosition + 6);

          doc.setFont("helvetica", "normal");
          doc.setFontSize(7.5);
          doc.setTextColor(79, 70, 229);
          doc.text(stampSpecialty || "Médecine Générale", 24, yPosition + 12);
          
          // Split address if too long
          const splitAddress = doc.splitTextToSize(stampAddress || "Adresse non renseignée", 72);
          doc.text(splitAddress, 24, yPosition + 17);
          
          const phoneY = yPosition + 17 + (splitAddress.length * 4);
          doc.text(`Tél: ${stampPhone || "Non renseigné"}`, 24, Math.min(phoneY, yPosition + 25));

          doc.setDrawColor(124, 58, 237); // Purple border
          doc.line(24, yPosition + 26, 96, yPosition + 26);
          
          doc.setFont("helvetica", "bold");
          doc.setFontSize(7);
          doc.text(stampId || "RPPS : 123456789", 24, yPosition + 30);
        }

        // 2. Draw Signature on the right
        if (includeSignature) {
          doc.setFillColor(250, 250, 250);
          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.5);
          doc.roundedRect(120, yPosition, 70, 32, 1, 1, "FD");
          
          doc.setFont("helvetica", "italic");
          doc.setFontSize(8.5);
          doc.setTextColor(148, 163, 184); // Slate-400
          doc.text("Signature numérique :", 124, yPosition + 6);

          if (signatureImage) {
            try {
              doc.addImage(signatureImage, "PNG", 125, yPosition + 8, 60, 16);
            } catch (err) {
              console.error("Error adding signature image to PDF:", err);
            }
          } else {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(8);
            doc.setTextColor(150, 150, 150);
            doc.text("[Signature non dessinée]", 125, yPosition + 16);
          }
          
          doc.setFont("helvetica", "bold");
          doc.setFontSize(9);
          doc.setTextColor(71, 85, 105); // Slate-600
          doc.text(`Dr. ${currentUser?.full_name || "Référent"}`, 124, yPosition + 28);
        }
      }
      
      // Save
      const cleanPatientName = patientName.replace(/[^a-z0-9]/gi, "_").toLowerCase();
      const cleanTitle = title.replace(/[^a-z0-9]/gi, "_").toLowerCase();
      doc.save(`${cleanTitle}_${cleanPatientName}.pdf`);
    } catch (pdfErr) {
      console.error("PDF Generation error:", pdfErr);
      setError("Erreur lors de la génération locale du PDF.");
    }
  };

  // Direct print option for medical document
  const printDocument = (title: string, content: string) => {
    try {
      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.bottom = "0";
      iframe.style.right = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "none";
      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document || iframe.contentDocument;
      if (!doc) return;

      const patientName = activeAppointment?.patientName || "Patient Anonyme";
      const patientAge = activeAppointment?.age ? `, Âge : ${activeAppointment.age}` : "";
      const cabinetName = currentUser?.full_name ? `Cabinet Dr. ${currentUser.full_name}` : "Cabinet Médical Connecté";

      // Build signature HTML
      let signatureHTML = "";
      if (includeSignature) {
        if (signatureImage) {
          signatureHTML = `<img src="${signatureImage}" style="max-height: 80px; max-width: 180px; display: block; margin-top: 5px;" />`;
        } else {
          signatureHTML = `<div style="height: 60px; display: flex; align-items: center; color: #94a3b8; font-style: italic; font-size: 11px;">[Signature non renseignée]</div>`;
        }
      }

      // Build official stamp HTML
      let stampHTML = "";
      if (includeStamp) {
        stampHTML = `
          <div style="border: 2px dashed #4f46e5; padding: 12px; border-radius: 6px; width: 250px; color: #4f46e5; font-family: sans-serif; font-size: 11px; line-height: 1.4; background-color: #faf5ff; text-align: left;">
            <div style="font-weight: bold; font-size: 12px; margin-bottom: 4px; text-transform: uppercase;">${stampName || cabinetName}</div>
            <div style="font-weight: 500; margin-bottom: 4px;">${stampSpecialty || "Médecine Générale"}</div>
            <div style="margin-bottom: 2px;">📍 ${stampAddress || "Adresse non configurée"}</div>
            <div style="margin-bottom: 2px;">📞 Tél: ${stampPhone || "Non renseigné"}</div>
            <div style="font-weight: 600; font-size: 10px; margin-top: 6px; border-top: 1px solid #e0d7ff; padding-top: 4px;">${stampId || "RPPS : 10001234567"}</div>
          </div>
        `;
      }

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>${title}</title>
          <style>
            body {
              font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
              color: #1e293b;
              margin: 0;
              padding: 40px;
              line-height: 1.6;
              font-size: 14px;
            }
            .header {
              display: flex;
              justify-content: space-between;
              border-bottom: 2px solid #0ea5e9;
              padding-bottom: 15px;
              margin-bottom: 30px;
            }
            .cabinet-title {
              font-size: 18px;
              font-weight: bold;
              text-transform: uppercase;
              color: #0f172a;
            }
            .cabinet-subtitle {
              font-size: 11px;
              color: #64748b;
              margin-top: 4px;
            }
            .date {
              font-size: 12px;
              color: #64748b;
              text-align: right;
            }
            .patient-box {
              background-color: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 6px;
              padding: 12px 16px;
              margin-bottom: 35px;
            }
            .patient-box h3 {
              margin: 0 0 6px 0;
              font-size: 11px;
              color: #475569;
              letter-spacing: 0.05em;
            }
            .patient-box p {
              margin: 0;
              font-size: 15px;
              font-weight: bold;
              color: #0f172a;
            }
            .doc-title {
              font-size: 16px;
              font-weight: bold;
              color: #0284c7;
              text-transform: uppercase;
              margin-bottom: 5px;
              border-bottom: 1px solid #0ea5e9;
              padding-bottom: 4px;
              width: fit-content;
            }
            .content {
              margin-top: 25px;
              white-space: pre-wrap;
              font-size: 14px;
              color: #1e293b;
              min-height: 250px;
            }
            .footer-validation {
              margin-top: 60px;
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              page-break-inside: avoid;
            }
            .stamp-container {
              width: 50%;
            }
            .signature-container {
              width: 45%;
              display: flex;
              flex-direction: column;
              align-items: flex-end;
              text-align: right;
            }
            .signature-title {
              font-size: 11px;
              font-style: italic;
              color: #94a3b8;
              margin-bottom: 8px;
            }
            .signature-name {
              font-weight: bold;
              font-size: 12px;
              color: #475569;
              margin-top: 8px;
            }
            @media print {
              body {
                padding: 20px;
              }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="cabinet-title">${cabinetName}</div>
              <div class="cabinet-subtitle">Service de Consultation et Suivi Thérapeutique</div>
            </div>
            <div class="date">
              Date d'édition : ${new Date().toLocaleDateString("fr-FR")}
            </div>
          </div>
          
          <div class="patient-box">
            <h3>DOSSIER PATIENT</h3>
            <p>M./Mme : ${patientName}${patientAge}</p>
          </div>
          
          <div class="doc-title">${title}</div>
          <div class="content">${content || "Aucun contenu renseigné."}</div>
          
          <div class="footer-validation">
            <div class="stamp-container">
              ${stampHTML}
            </div>
            <div class="signature-container">
              ${includeSignature ? `
                <div class="signature-title">Signature numérique :</div>
                ${signatureHTML}
                <div class="signature-name">Dr. ${currentUser?.full_name || "Référent"}</div>
              ` : ""}
            </div>
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 300);
            };
          </script>
        </body>
        </html>
      `;

      doc.open();
      doc.write(htmlContent);
      doc.close();

      // Clean up iframe after print dialog opens
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 5000);
    } catch (printErr) {
      console.error("Direct printing error:", printErr);
      setError("Erreur lors du lancement de l'impression.");
    }
  };

  const renderValidationHeader = (title: string, content: string, pdfTitle: string) => {
    return (
      <div className="flex flex-col gap-3 mb-2 shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
            {title}
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => printDocument(pdfTitle, content)}
              className="flex items-center justify-center gap-1.5 px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold shadow-sm transition-all cursor-pointer shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimer en direct 🖨️</span>
            </button>
            <button
              type="button"
              onClick={() => generatePDF(pdfTitle, content)}
              className="flex items-center justify-center gap-1.5 px-3 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-[10px] font-bold shadow-sm transition-all cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Télécharger le PDF</span>
            </button>
          </div>
        </div>

        {/* Validation checkboxes and Config toggle link */}
        <div className="flex flex-wrap items-center gap-4 p-2.5 bg-slate-50 border border-slate-200/60 rounded-xl text-xs text-slate-700">
          <div className="flex items-center gap-1.5 font-bold text-[10px] text-slate-500 uppercase tracking-wider mr-1 select-none">
            <span>Validation :</span>
          </div>
          <label className="flex items-center gap-1.5 cursor-pointer select-none font-semibold text-slate-700 hover:text-slate-900">
            <input
              type="checkbox"
              checked={includeSignature}
              onChange={(e) => setIncludeSignature(e.target.checked)}
              className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5 border-slate-300"
            />
            <span>Signature numérique</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer select-none font-semibold text-slate-700 hover:text-slate-900">
            <input
              type="checkbox"
              checked={includeStamp}
              onChange={(e) => setIncludeStamp(e.target.checked)}
              className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5 border-slate-300"
            />
            <span>Cachet médical</span>
          </label>
          <button
            type="button"
            onClick={() => setShowStampConfig(!showStampConfig)}
            className="ml-auto text-[11px] font-bold text-sky-600 hover:text-sky-700 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>⚙️ {showStampConfig ? "Masquer config." : "Configurer Signature / Cachet"}</span>
          </button>
        </div>

        {/* Config Panel Content if toggled */}
        {showStampConfig && (
          <div className="p-4 bg-violet-50/50 border border-violet-100 rounded-xl space-y-4 animate-fadeIn text-left">
            <div className="flex items-center justify-between border-b border-violet-100 pb-1.5">
              <h4 className="text-[11px] font-bold text-indigo-800 uppercase tracking-wider">
                ⚙️ Configuration de la signature et du cachet
              </h4>
              <button
                type="button"
                onClick={() => setShowStampConfig(false)}
                className="text-[10px] text-slate-500 hover:text-slate-800 font-bold uppercase"
              >
                Fermer
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Signature Canvas Box */}
              <div className="space-y-2 bg-white p-3 border border-slate-200 rounded-xl shadow-sm">
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wide">
                  Signature Numérique (Dessin Canvas)
                </label>
                <SignaturePad 
                  onSave={handleSaveSignature} 
                  savedImage={signatureImage} 
                />
                <p className="text-[9px] text-slate-400">
                  Dessinez à la souris ou sur écran tactile. Elle sera apposée sur vos documents PDF et impressions.
                </p>
              </div>

              {/* Stamp Form Box */}
              <div className="space-y-2 bg-white p-3 border border-slate-200 rounded-xl shadow-sm animate-fadeIn">
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wide">
                  Tampon professionnel (Cachet)
                </label>
                <div className="space-y-1.5">
                  <div>
                    <span className="text-[9px] font-semibold text-slate-500">Nom / Cabinet :</span>
                    <input
                      type="text"
                      value={stampName}
                      onChange={(e) => handleUpdateStamp("name", e.target.value)}
                      className="w-full mt-0.5 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
                      placeholder="Dr. Laurent Simon"
                    />
                  </div>
                  <div>
                    <span className="text-[9px] font-semibold text-slate-500">Spécialité :</span>
                    <input
                      type="text"
                      value={stampSpecialty}
                      onChange={(e) => handleUpdateStamp("specialty", e.target.value)}
                      className="w-full mt-0.5 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
                      placeholder="Médecine Générale"
                    />
                  </div>
                  <div>
                    <span className="text-[9px] font-semibold text-slate-500">Adresse d'exercice :</span>
                    <input
                      type="text"
                      value={stampAddress}
                      onChange={(e) => handleUpdateStamp("address", e.target.value)}
                      className="w-full mt-0.5 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
                      placeholder="12 Rue de la Paix, 75002 Paris"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[9px] font-semibold text-slate-500">Téléphone :</span>
                      <input
                        type="text"
                        value={stampPhone}
                        onChange={(e) => handleUpdateStamp("phone", e.target.value)}
                        className="w-full mt-0.5 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
                        placeholder="01 42 68 53 00"
                      />
                    </div>
                    <div>
                      <span className="text-[9px] font-semibold text-slate-500">N° RPPS / ADELI :</span>
                      <input
                        type="text"
                        value={stampId}
                        onChange={(e) => handleUpdateStamp("id", e.target.value)}
                        className="w-full mt-0.5 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
                        placeholder="RPPS : 10001234567"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Stamp Visual Preview */}
            <div className="bg-white border border-slate-200 p-3 rounded-xl flex flex-col sm:flex-row items-center gap-4 justify-between shadow-sm animate-fadeIn">
              <div className="text-left">
                <h5 className="text-[10px] font-bold text-slate-600 uppercase">Aperçu du Cachet Médical</h5>
                <p className="text-[9px] text-slate-400">Rendu imitant le tampon encreur réel sur le PDF final.</p>
              </div>
              
              <div className="border-2 border-double border-indigo-600/80 p-2.5 bg-indigo-50/10 rounded-md text-left min-w-[200px] max-w-sm rotate-[-0.5deg] text-indigo-750 font-mono shadow-[inset_0_0_10px_rgba(79,70,229,0.05)]">
                <div className="font-bold text-[10px] tracking-wide uppercase">{stampName || "Cabinet Dr. Laurent Simon"}</div>
                <div className="text-[8.5px] font-medium mt-0.5">{stampSpecialty}</div>
                <div className="text-[8px] mt-1 leading-normal">📍 {stampAddress}</div>
                <div className="text-[8px] mt-0.5">📞 Tél: {stampPhone}</div>
                <div className="text-[7.5px] font-bold mt-1 border-t border-indigo-200/60 pt-0.5 tracking-wider uppercase">{stampId}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Finalize consultation & save report to database (Active Medical Copilot)
  const handleFinalizeConsultation = async () => {
    if (!activeAppointment) {
      setError("Aucun patient n'est actif actuellement pour enregistrer un dossier médical.");
      return;
    }

    if (!currentUser) {
      setError("Vous devez être connecté pour finaliser une consultation.");
      return;
    }

    setIsSavingReport(true);
    setError(null);
    setSaveSuccess(null);

    try {
      const suggestionsCombined = `### COURRIER CONFRÈRE\n${referralText || "Non renseigné."}\n\n### DEMANDE D'EXAMENS\n${examsText || "Non renseigné."}\n\n### CONSIGNES DE SORTIE\n${instructionsText || "Non renseigné."}`;

      const response = await fetch("/api/save-medical-report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          patient_id: activeAppointment.patientId,
          doctor_id: currentUser.id || "doctor-default-id",
          cabinet_id: currentUser.cabinet_id || "cabinet_lsimon",
          appointment_id: activeAppointment.id,
          diagnosis: synthesisText || "Non renseignée.",
          treatment: treatmentText || "Non renseignée.",
          ai_summary: synthesisText || "Non renseignée.",
          ai_suggestions: suggestionsCombined,
          raw_transcript: inputText
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Impossible de sauvegarder le compte-rendu médical.");
      }

      setSaveSuccess("Le compte-rendu médical a été validé par le médecin et enregistré avec succès dans la base de données !");
      
      // Keep it visible for 5 seconds
      setTimeout(() => {
        setSaveSuccess(null);
      }, 5000);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Erreur de connexion lors de l'enregistrement.");
    } finally {
      setIsSavingReport(false);
    }
  };

  // Copy to clipboard
  const handleCopy = () => {
    navigator.clipboard.writeText(outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Load history item
  const handleSelectHistory = (item: HistoryItem) => {
    setSelectedHistoryId(item.id);
    setWorkspace(item.mode || "consultation");
    setInputText(item.originalText);
    setOutputText(item.generatedText);
    setEditedText(item.generatedText);
    setActiveTab("preview");
    setError(null);

    // Parse into 5 professional tab states
    let synthesis = "";
    let ordonnance = "";
    let referral = "";
    let exams = "";
    let instructions = "";

    const sections = item.generatedText.split(/###\s+/);
    for (const sec of sections) {
      const upperSec = sec.trim().toUpperCase();
      if (upperSec.startsWith("SYNTHÈSE CLINIQUE") || upperSec.startsWith("SYNTHESE CLINIQUE")) {
        synthesis = sec.replace(/^(SYNTHÈSE CLINIQUE|SYNTHESE CLINIQUE)\s*\r?\n*/i, "").trim();
      } else if (upperSec.startsWith("ORDONNANCE")) {
        ordonnance = sec.replace(/^(ORDONNANCE)\s*\r?\n*/i, "").trim();
      } else if (upperSec.startsWith("COURRIER CONFRÈRE") || upperSec.startsWith("COURRIER CONFRERE")) {
        referral = sec.replace(/^(COURRIER CONFRÈRE|COURRIER CONFRERE)\s*\r?\n*/i, "").trim();
      } else if (upperSec.startsWith("DEMANDE D'EXAMENS") || upperSec.startsWith("DEMANDE D'EXAMEN") || upperSec.startsWith("DEMANDE EXAMENS")) {
        exams = sec.replace(/^(DEMANDE D'EXAMENS|DEMANDE D'EXAMEN|DEMANDE EXAMENS)\s*\r?\n*/i, "").trim();
      } else if (upperSec.startsWith("CONSIGNES DE SORTIE") || upperSec.startsWith("CONSIGNE DE SORTIE")) {
        instructions = sec.replace(/^(CONSIGNES DE SORTIE|CONSIGNE DE SORTIE)\s*\r?\n*/i, "").trim();
      }
    }

    setSynthesisText(synthesis || item.generatedText || "");
    setTreatmentText(ordonnance || "");
    setReferralText(referral || "");
    setExamsText(exams || "");
    setInstructionsText(instructions || "");
    setDiagnosisText(synthesis ? (synthesis.split("\n")[0] || "") : "");
    setAiSuggestionsText(`### COURRIER CONFRÈRE\n${referral || "Non applicable"}\n\n### DEMANDE D'EXAMENS\n${exams || "Aucun"}\n\n### CONSIGNES DE SORTIE\n${instructions || "Aucune"}`);
  };

  // Delete history item
  const handleDeleteHistory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = history.filter(item => item.id !== id);
    setHistory(updated);
    const historyKey = `consultation_history_${currentUser?.id || "default"}`;
    localStorage.setItem(historyKey, JSON.stringify(updated));
    if (selectedHistoryId === id) {
      setSelectedHistoryId(null);
      setOutputText("");
      setEditedText("");
    }
  };

  // Reset current workspace
  const handleReset = () => {
    setInputText("");
    setOutputText("");
    setEditedText("");
    setSynthesisText("");
    setTreatmentText("");
    setReferralText("");
    setExamsText("");
    setInstructionsText("");
    setSelectedHistoryId(null);
    setError(null);
  };

  // Pre-load scenario
  const handleLoadScenario = (scenario: Scenario) => {
    setInputText(scenario.content);
    setError(null);
  };

  // Download File helper
  const downloadFile = (format: "md" | "txt") => {
    const blob = new Blob([outputText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    
    const dateStr = new Date().toISOString().slice(0, 10);
    const docType = workspace === "consultation" 
      ? "compte-rendu" 
      : workspace === "document" 
        ? "synthese-document" 
        : "instructions-prescription";
    link.download = `${docType}-${dateStr}.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Filter history items by selected mode to keep sidebar coherent, or show all with tag
  const filteredHistory = history;

  const activeScenarios = workspace === "consultation" 
    ? CLINICAL_SCENARIOS 
    : workspace === "document" 
      ? DOCUMENT_SCENARIOS 
      : PRESCRIPTION_SCENARIOS;

  // 1. If not logged in, render the beautiful login/signup full-screen page
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center items-center p-4 relative overflow-hidden font-sans select-none" id="auth-fullscreen-container">
        {/* Decorative ambient blobs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        
        {authTab === "signup" ? (
          <div className="w-full max-w-md relative z-10 space-y-4">
            <RegisterDoctor />
            <div className="text-center">
              <button
                type="button"
                onClick={() => setAuthTab("login")}
                className="text-xs text-sky-400 hover:text-sky-300 font-semibold underline cursor-pointer transition-all bg-transparent border-none outline-none"
              >
                Déjà inscrit ? Connectez-vous à votre espace cabinet
              </button>
            </div>
          </div>
        ) : (
          /* Centered card container */
          <div className="w-full max-w-lg bg-slate-950/80 backdrop-blur-md border border-slate-800 shadow-2xl rounded-2xl p-8 space-y-6 relative z-10" id="auth-card">
            
            {/* Logo & Header */}
            <div className="text-center space-y-2">
              <div className="w-14 h-14 bg-sky-500/20 text-sky-400 rounded-xl flex items-center justify-center mx-auto border border-sky-500/30 shadow-lg shadow-sky-500/5">
                <Stethoscope className="w-8 h-8" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-white">Assistant Médical Clinique IA</h1>
              <p className="text-xs text-slate-400">Authentification sécurisée & Gestion de Cabinet</p>
            </div>

            {/* Login / Signup Tabs Switcher */}
            <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("login");
                  setLoginError(null);
                  setSignupError(null);
                }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  authTab === "login"
                    ? "bg-sky-600 text-white shadow-md shadow-sky-600/15"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                id="tab-login"
              >
                Connexion
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("signup");
                  setLoginError(null);
                  setSignupError(null);
                }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  authTab as string === "signup"
                    ? "bg-sky-600 text-white shadow-md shadow-sky-600/15"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                id="tab-signup"
              >
                Nouveau Cabinet (Inscription)
              </button>
            </div>

            {/* Error messages */}
            {loginError && (
              <div className="p-3 bg-rose-950/50 border border-rose-800/60 rounded-xl text-xs text-rose-300 flex items-start gap-2.5" id="login-error-alert">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Erreur de connexion</p>
                  <p className="mt-0.5 opacity-90">{loginError}</p>
                </div>
              </div>
            )}

            {/* Form implementation */}
            <form onSubmit={handleLoginDoctor} className="space-y-4" id="login-form">
              <div className="space-y-3.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Adresse E-mail Professionnelle
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <span className="text-xs font-bold font-mono">@</span>
                    </span>
                    <input
                      type="email"
                      required
                      placeholder="ex: dr.simon@cabinet.fr"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all outline-none text-white placeholder-slate-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Mot de passe
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <Lock className="w-4 h-4" />
                    </span>
                    <input
                      type="password"
                      required
                      placeholder="Saisissez votre mot de passe"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all outline-none text-white placeholder-slate-500"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginIsSubmitting}
                className="w-full mt-2 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-md shadow-sky-600/10 transition-all flex items-center justify-center gap-2 cursor-pointer border border-sky-700"
                id="btn-login-submit"
              >
                {loginIsSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Authentification en cours...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Se connecter à mon cabinet</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    );
  }

  // 2. If logged in but not verified, show a gorgeous holding page with demo bypass
  if (currentUser && currentUser.is_verified === false) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 font-sans select-none" id="pending-fullscreen-container">
        <div className="bg-white border border-slate-200 shadow-2xl rounded-2xl p-8 max-w-lg w-full text-center space-y-6" id="pending-card">
          
          {/* Visual Alert Badge */}
          <div className="w-16 h-16 bg-amber-50 border border-amber-200 text-amber-600 rounded-full flex items-center justify-center mx-auto shadow-sm relative">
            <Clock className="w-8 h-8 animate-pulse" />
            <span className="absolute bottom-0 right-0 w-5 h-5 bg-amber-500 text-white rounded-full flex items-center justify-center border-2 border-white">
              <ShieldAlert className="w-3 h-3" />
            </span>
          </div>

          {/* Core messages */}
          <div className="space-y-3">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Accès Clinique En Attente de Validation</h2>
            
            <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-900 leading-relaxed text-left space-y-2">
              <p>⏳ <strong>En cours de validation</strong> : Votre compte médecin est en attente d'approbation manuelle par l'administrateur de la plateforme pour valider votre cabinet et votre droit d'exercice.</p>
              <p className="text-[10px] text-amber-800 opacity-90 font-medium">Pour des raisons de sécurité et de secret médical (conformité RGPD), un cabinet doit d'abord être vérifié avant l'accès aux dossiers patients.</p>
            </div>
          </div>

          {/* User & Cabinet details */}
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-left space-y-2.5 text-xs text-slate-600">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Médecin :</span>
              <strong className="text-slate-800">{currentUser.full_name}</strong>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Adresse E-mail :</span>
              <strong className="text-slate-700">{currentUser.email}</strong>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Cabinet ID :</span>
              <code className="text-slate-700 font-mono text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded">
                {currentUser.cabinet_id}
              </code>
            </div>
          </div>

          {/* Action & Interactive Demo Bypass */}
          <div className="space-y-3.5 pt-2">
            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-left">
              <p className="text-[11px] text-emerald-800 leading-normal font-medium">
                💡 <strong>Mode Démo / Revue</strong> : Vous pouvez instantanément valider votre compte d'exercice ci-dessous pour débloquer et explorer l'intégralité de l'application (SaaS de consultation, calendrier de rendez-vous, dossiers de patients, dictée par micro, etc.).
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const verifiedUser = { ...currentUser, is_verified: true };
                  setCurrentUser(verifiedUser);
                  localStorage.setItem("doctor_profile", JSON.stringify(verifiedUser));
                }}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-emerald-600/10 cursor-pointer"
              >
                Activer l'accès Démo Clinique
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer border border-slate-200"
              >
                <LogOut className="w-4 h-4" />
                <span>Déconnexion</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const workspaceMeta = {
    consultation: {
      breadcrumb: "Cabinet > Assistants IA > Consultation",
      title: "Consultation IA",
      desc: "Transcrivez, structurez et générez des comptes-rendus cliniques intelligents."
    },
    document: {
      breadcrumb: "Cabinet > Assistants IA > Documents",
      title: "Analyse de Documents",
      desc: "Synthétisez instantanément les analyses de laboratoire, comptes-rendus d'imagerie et ECG."
    },
    prescription: {
      breadcrumb: "Cabinet > Assistants IA > Patient",
      title: "Instructions Patient IA",
      desc: "Traduisez les ordonnances et posologies en explications claires pour le patient."
    },
    calendrier: {
      breadcrumb: "Cabinet > Gestion > Calendrier",
      title: "Planning & Calendrier",
      desc: "Visualisez vos rendez-vous cliniques et organisez vos plages de consultation."
    },
    patients: {
      breadcrumb: "Cabinet > Gestion > Patients",
      title: "Dossiers Patients",
      desc: "Consultez l'historique complet des fiches cliniques et les antécédents médicaux."
    },
    team: {
      breadcrumb: "Cabinet > Gestion > Équipe",
      title: "Équipe du Cabinet",
      desc: "Gérez les assistants autorisés à préparer les dossiers cliniques de vos patients."
    },
    settings: {
      breadcrumb: "Cabinet > Configuration > Paramètres",
      title: "Paramètres de Planning",
      desc: "Configurez vos créneaux horaires, durées de consultations et jours de repos."
    },
    manual_consultation: {
      breadcrumb: "Cabinet > Consultation > Saisie Manuelle",
      title: "Consultation Manuelle",
      desc: "Saisie structurée et ordonnances standardisées sans assistance IA."
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7fa] font-sans text-slate-800 flex flex-col md:flex-row antialiased">
      
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex fixed left-6 top-6 bottom-6 w-[280px] bg-white rounded-[24px] flex-col py-8 px-6 z-50 border border-slate-200/50 shadow-sm" id="sidebar">
        <div className="flex flex-col gap-1 mb-10 px-2">
          <h1 className="font-headline text-2xl font-extrabold tracking-tight bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Medical Center</h1>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Premium Care Suite</p>
        </div>
        
        <nav className="flex-1 flex flex-col gap-2 overflow-y-auto no-scrollbar">
          <button 
            onClick={() => {
              if (currentUser?.has_ai_access !== true) {
                setShowPremiumLockModal(true);
              } else {
                handleWorkspaceChange("consultation");
              }
            }}
            className={`flex items-center justify-between gap-2 px-4 py-3 rounded-xl transition-all duration-300 text-left cursor-pointer ${
              currentUser?.has_ai_access !== true
                ? "opacity-60 hover:bg-slate-50 text-slate-500 font-medium"
                : workspace === "consultation" 
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-200 font-bold" 
                  : "text-slate-600 hover:bg-slate-50 font-medium"
            }`}
          >
            <div className="flex items-center gap-4">
              <ClipboardCheck className="w-5 h-5 shrink-0" />
              <span className="text-sm">Consultation IA</span>
            </div>
            {currentUser?.has_ai_access !== true && (
              <Lock className="w-4 h-4 text-slate-400 shrink-0" />
            )}
          </button>

          <button 
            onClick={() => handleWorkspaceChange("calendrier")}
            className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 text-left cursor-pointer ${
              workspace === "calendrier" 
                ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-200 font-bold" 
                : "text-slate-600 hover:bg-slate-50 font-medium"
            }`}
          >
            <Calendar className="w-5 h-5 shrink-0" />
            <span className="text-sm">Planning</span>
          </button>

          <button 
            onClick={() => handleWorkspaceChange("patients")}
            className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 text-left cursor-pointer ${
              workspace === "patients" 
                ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-200 font-bold" 
                : "text-slate-600 hover:bg-slate-50 font-medium"
            }`}
          >
            <Users className="w-5 h-5 shrink-0" />
            <span className="text-sm">Dossiers Patients</span>
          </button>

          <button 
            onClick={() => handleWorkspaceChange("manual_consultation")}
            className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 text-left cursor-pointer ${
              workspace === "manual_consultation" 
                ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-200 font-bold" 
                : "text-slate-600 hover:bg-slate-50 font-medium"
            }`}
          >
            <FileText className="w-5 h-5 shrink-0" />
            <span className="text-sm">Saisie Manuelle</span>
          </button>

          {currentUser?.role === 'MEDECIN' && (
            <>
              <button 
                onClick={() => handleWorkspaceChange("team")}
                className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 text-left cursor-pointer ${
                  workspace === "team" 
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-200 font-bold" 
                    : "text-slate-600 hover:bg-slate-50 font-medium"
                }`}
              >
                <User className="w-5 h-5 shrink-0" />
                <span className="text-sm">Équipe Cabinet</span>
              </button>

              <button 
                onClick={() => handleWorkspaceChange("settings")}
                className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 text-left cursor-pointer ${
                  workspace === "settings" 
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-200 font-bold" 
                    : "text-slate-600 hover:bg-slate-50 font-medium"
                }`}
              >
                <Settings className="w-5 h-5 shrink-0" />
                <span className="text-sm">Paramètres</span>
              </button>
            </>
          )}

          <div className="my-4 border-t border-slate-100"></div>

          {/* AI Assistant (Premium Glow) */}
          <div className="rounded-2xl p-4 bg-gradient-to-br from-indigo-50/70 to-purple-50/70 backdrop-blur-md border border-indigo-100/50 shadow-inner group cursor-pointer hover:bg-indigo-50 transition-all">
            <div className="flex items-center gap-3 mb-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="font-bold text-xs uppercase tracking-tight text-indigo-700">Assistant IA</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-600 font-medium">Analyse intelligente et structuration prédictive de vos comptes-rendus.</p>
          </div>
        </nav>

        <div className="mt-auto flex flex-col gap-1 pt-6 border-t border-slate-100">
          <button 
            onClick={() => {
              setSignupSuccessData(null);
              setSignupError(null);
              setSignupEmail("");
              setSignupPassword("");
              setSignupName("");
              setShowSignupModal(true);
            }}
            className="flex items-center gap-4 px-4 py-3 rounded-xl text-slate-500 hover:bg-slate-50 transition-all duration-300 text-left cursor-pointer"
          >
            <Plus className="w-5 h-5 shrink-0 text-slate-400" />
            <span className="font-medium text-sm">Inscrire Médecin</span>
          </button>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-4 px-4 py-3 rounded-xl text-red-500 hover:bg-red-50 transition-all duration-300 text-left cursor-pointer"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span className="font-medium text-sm">Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Top Header */}
      <header className="fixed top-0 right-0 left-0 md:left-[320px] h-20 flex justify-between items-center px-6 md:px-10 z-40 bg-[#f4f7fa]/80 backdrop-blur-md border-b border-slate-200/40">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setShowMobileMenu(true)}
            className="md:hidden p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 shadow-sm cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center text-white shadow-md shadow-blue-100 shrink-0">
              <Stethoscope className="w-4 h-4" />
            </div>
            <span className="font-headline text-lg font-bold text-slate-800">
              {workspaceMeta[workspace]?.title || "Espace Clinique"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 bg-white/85 border border-slate-200/50 px-4 py-2 rounded-full shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-xs font-semibold text-slate-600">Système Connecté</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden xl:block">
              <p className="text-xs font-bold text-slate-900 truncate max-w-[120px]">{currentUser?.full_name || "Dr. Laurent Simon"}</p>
              <p className="text-[10px] text-slate-500 font-mono truncate max-w-[120px]">ID: {currentUser?.cabinet_id || "cabinet_lsimon"}</p>
            </div>
            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center border border-slate-200/80 shrink-0 shadow-xs">
              <User className="w-5 h-5 text-slate-600" />
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200/80 shadow-[0_-4px_12px_rgba(0,0,0,0.03)] flex justify-around items-center py-2.5 pb-safe px-2 z-40 shrink-0">
        <button
          onClick={() => handleWorkspaceChange("calendrier")}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold cursor-pointer transition-all ${
            workspace === "calendrier" ? "text-blue-600" : "text-slate-400 hover:text-slate-600"
          }`}
        >
          <Calendar className="w-5 h-5" />
          <span>Calendrier</span>
        </button>

        <button
          onClick={() => handleWorkspaceChange("patients")}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold cursor-pointer transition-all ${
            workspace === "patients" ? "text-blue-600" : "text-slate-400 hover:text-slate-600"
          }`}
        >
          <Users className="w-5 h-5" />
          <span>Patients</span>
        </button>

        <button
          onClick={() => {
            if (currentUser?.has_ai_access !== true) {
              setShowPremiumLockModal(true);
            } else {
              handleWorkspaceChange("consultation");
            }
          }}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold cursor-pointer transition-all ${
            currentUser?.has_ai_access !== true
              ? "opacity-60 text-slate-400 hover:text-slate-500"
              : workspace === "consultation" 
                ? "text-blue-600" 
                : "text-slate-400 hover:text-slate-600"
          }`}
        >
          <div className="relative">
            <ClipboardCheck className="w-5 h-5" />
            {currentUser?.has_ai_access !== true && (
              <div className="absolute -top-1 -right-1.5 bg-slate-100 rounded-full p-0.5 border border-white">
                <Lock className="w-2.5 h-2.5 text-slate-500" />
              </div>
            )}
          </div>
          <span>Consultation</span>
        </button>

        <button
          onClick={() => setShowMobileMenu(true)}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold cursor-pointer transition-all ${
            showMobileMenu || ["team", "settings"].includes(workspace) ? "text-blue-600" : "text-slate-400 hover:text-slate-600"
          }`}
        >
          <Grid className="w-5 h-5" />
          <span>Espaces</span>
        </button>
      </div>

      {/* Mobile Drawer Slide-up Menu */}
      <AnimatePresence>
        {showMobileMenu && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMobileMenu(false)}
              className="md:hidden fixed inset-0 bg-black z-50"
            />
            
            {/* Drawer */}
            <motion.div
              initial={{ translateY: "100%" }}
              animate={{ translateY: 0 }}
              exit={{ translateY: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 250 }}
              className="md:hidden fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl border-t border-slate-200 shadow-2xl z-50 p-5 pb-safe max-h-[85vh] overflow-y-auto flex flex-col"
            >
              {/* Drawer handle */}
              <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-5 shrink-0" />

              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                  <Sparkles className="w-4 h-4 text-blue-600 animate-pulse" />
                  Espaces Cliniques & Outils
                </h3>
                <button
                  onClick={() => setShowMobileMenu(false)}
                  className="p-1.5 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Grid of Workspaces */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                <button
                  onClick={() => {
                    if (currentUser?.has_ai_access !== true) {
                      setShowPremiumLockModal(true);
                    } else {
                      handleWorkspaceChange("consultation");
                      setShowMobileMenu(false);
                    }
                  }}
                  className={`p-4 rounded-2xl border text-left flex flex-col gap-2 transition-all cursor-pointer relative ${
                    currentUser?.has_ai_access !== true
                      ? "opacity-60 bg-slate-100/50 border-slate-200/40 text-slate-500"
                      : workspace === "consultation"
                        ? "bg-blue-50 border-blue-200 text-blue-700"
                        : "bg-slate-50/50 border-slate-200/60 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <div className="flex justify-between items-start w-full">
                    <ClipboardCheck className={`w-5 h-5 ${currentUser?.has_ai_access !== true ? "text-slate-400" : "text-blue-600"}`} />
                    {currentUser?.has_ai_access !== true && (
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-xs">Consultation IA</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {currentUser?.has_ai_access !== true ? "Espace Premium 🔒" : "Assistant IA"}
                    </p>
                  </div>
                </button>

                <button
                  onClick={() => {
                    handleWorkspaceChange("manual_consultation");
                    setShowMobileMenu(false);
                  }}
                  className={`p-4 rounded-2xl border text-left flex flex-col gap-2 transition-all cursor-pointer ${
                    workspace === "manual_consultation"
                      ? "bg-blue-50 border-blue-200 text-blue-700"
                      : "bg-slate-50/50 border-slate-200/60 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <FileText className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="font-bold text-xs">Saisie Manuelle</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Sans assistance IA</p>
                  </div>
                </button>

                {currentUser?.role === 'MEDECIN' && (
                  <>
                    <button
                      onClick={() => {
                        handleWorkspaceChange("team");
                        setShowMobileMenu(false);
                      }}
                      className={`p-4 rounded-2xl border text-left flex flex-col gap-2 transition-all cursor-pointer ${
                        workspace === "team"
                          ? "bg-blue-50 border-blue-200 text-blue-700"
                          : "bg-slate-50/50 border-slate-200/60 hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <User className="w-5 h-5 text-amber-600" />
                      <div>
                        <p className="font-bold text-xs">Équipe Cabinet</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">Gérer les assistants</p>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        handleWorkspaceChange("settings");
                        setShowMobileMenu(false);
                      }}
                      className={`p-4 rounded-2xl border text-left flex flex-col gap-2 transition-all cursor-pointer ${
                        workspace === "settings"
                          ? "bg-blue-50 border-blue-200 text-blue-700"
                          : "bg-slate-50/50 border-slate-200/60 hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <Settings className="w-5 h-5 text-indigo-600" />
                      <div>
                        <p className="font-bold text-xs">Paramètres</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">Horaires & RDV</p>
                      </div>
                    </button>
                  </>
                )}
              </div>

              {/* Administrative section */}
              <div className="border-t border-slate-100 pt-4 mb-4">
                <button
                  onClick={() => {
                    setShowMobileMenu(false);
                    setSignupSuccessData(null);
                    setSignupError(null);
                    setSignupEmail("");
                    setSignupPassword("");
                    setSignupName("");
                    setShowSignupModal(true);
                  }}
                  className="w-full py-3 px-4 bg-blue-50 hover:bg-blue-100 border border-blue-100 text-blue-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Inscrire un Médecin</span>
                </button>
              </div>

              {/* Connected User details & Logout */}
              <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between gap-3 mt-auto border border-slate-100">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{currentUser?.full_name || "Dr. Laurent Simon"}</p>
                  <p className="text-[10px] text-slate-500 truncate font-mono mt-0.5">ID: {currentUser?.cabinet_id || "cabinet_lsimon"}</p>
                </div>
                <button
                  onClick={() => {
                    setShowMobileMenu(false);
                    handleLogout();
                  }}
                  className="flex items-center gap-1 px-3 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Se déconnecter</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Pane */}
      <main className="flex-1 md:pl-[326px] pt-24 pb-24 md:pb-8 px-4 md:px-10 flex flex-col min-h-screen">
        
        {/* Breadcrumb & Giant Title Section */}
        <div className="mb-6 shrink-0">
          <nav className="flex items-center gap-1.5 text-xs font-bold text-slate-400 mb-2 tracking-wide uppercase">
            <span>Dashboard</span>
            <span>&gt;</span>
            <span className="text-blue-600 font-extrabold">{workspace === "consultation" || workspace === "document" || workspace === "prescription" ? "Assistants IA" : workspaceMeta[workspace]?.title}</span>
          </nav>
          <h2 className="text-[#0b132b] text-4xl sm:text-5xl font-extrabold tracking-tight">
            {workspaceMeta[workspace]?.title}
          </h2>
          <p className="text-slate-500 mt-2 text-sm md:text-base font-medium">
            {workspaceMeta[workspace]?.desc}
          </p>
        </div>

        {/* Dynamic Next Appointment Countdown Banner */}
        <div className="mb-6 shrink-0">
          <NextAppointmentBanner 
            currentUser={currentUser} 
            setWorkspace={setWorkspace} 
            setInputText={setInputText}
          />
        </div>

        {/* Workspace Display Area with Rounded Card styling */}
        <div className="flex-1 flex flex-col min-h-0">
          {workspace === "consultation" && currentUser?.has_ai_access !== true ? (
            <div className="bg-white rounded-[32px] p-8 md:p-12 shadow-sm border border-slate-100/50 flex-1 flex flex-col items-center justify-center text-center max-w-2xl mx-auto my-6 md:my-12" id="premium-locked-page">
              <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mb-6 shadow-xs border border-indigo-100/30 animate-bounce-slow">
                <Lock className="w-10 h-10 text-indigo-600" />
              </div>
              <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight mb-3">
                Fonctionnalité Premium
              </h3>
              <p className="text-slate-500 text-sm md:text-base leading-relaxed mb-6">
                L'assistant IA clinique est exclusivement réservé aux comptes disposant de l'accès Premium Care.
              </p>
              <div className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200/60 px-4 py-1.5 rounded-full shadow-xs mb-2">
                <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                <span className="text-xs font-semibold text-slate-600">Statut : Standard</span>
              </div>
              <p className="text-xs text-slate-400 mt-4 max-w-md">
                Contactez l'administrateur de votre établissement pour activer votre accès Premium et débloquer les fonctionnalités de co-pilote d'intelligence artificielle clinique.
              </p>
            </div>
          ) : workspace === "calendrier" ? (
            <div className="bg-white rounded-[32px] p-8 shadow-sm border border-slate-100/50 flex-1 flex flex-col min-h-0 overflow-y-auto">
              <DoctorCalendar 
                currentUser={currentUser} 
                setWorkspace={setWorkspace}
                setActiveAppointment={setActiveAppointment}
                setInputText={setInputText}
                setOutputText={setOutputText}
                setEditedText={setEditedText}
                setActiveTab={setActiveTab}
              />
            </div>
          ) : workspace === "patients" ? (
            <div className="bg-white rounded-[32px] p-8 shadow-sm border border-slate-100/50 flex-1 flex flex-col min-h-0 overflow-y-auto">
              <PatientList 
                setWorkspace={setWorkspace} 
                setInputText={setInputText}
                setOutputText={setOutputText}
                setEditedText={setEditedText}
                setActiveTab={setActiveTab}
                setActiveAppointment={setActiveAppointment}
              />
            </div>
          ) : workspace === "team" ? (
            <div className="bg-white rounded-[32px] p-8 shadow-sm border border-slate-100/50 flex-1 flex flex-col min-h-0 overflow-y-auto">
              <TeamWorkspace
                currentUser={currentUser}
                assistantName={assistantName}
                setAssistantName={setAssistantName}
                assistantEmail={assistantEmail}
                setAssistantEmail={setAssistantEmail}
                assistantPassword={assistantPassword}
                setAssistantPassword={setAssistantPassword}
                assistantIsSubmitting={assistantIsSubmitting}
                assistantSuccess={assistantSuccess}
                setAssistantSuccess={setAssistantSuccess}
                assistantError={assistantError}
                setAssistantError={setAssistantError}
                assistantsList={assistantsList}
                isLoadingAssistants={isLoadingAssistants}
                handleRegisterAssistant={handleRegisterAssistant}
                fetchCabinetAssistants={fetchCabinetAssistants}
              />
            </div>
          ) : workspace === "settings" ? (
            <div className="bg-white rounded-[32px] p-8 shadow-sm border border-slate-100/50 flex-1 flex flex-col min-h-0 overflow-y-auto">
              <DoctorSettings currentUser={currentUser} />
            </div>
          ) : workspace === "manual_consultation" ? (
            <div className="bg-white rounded-[32px] p-8 shadow-sm border border-slate-100/50 flex-1 flex flex-col min-h-0 overflow-y-auto space-y-6">
              {activeAppointment && (
                <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-4 flex items-center justify-between gap-3 text-xs shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                      {activeAppointment.patientName.charAt(0)}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">
                        Patient actif : <span className="text-blue-700 font-extrabold">{activeAppointment.patientName}</span> ({activeAppointment.age})
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Motif : <span className="font-medium text-slate-600">{activeAppointment.motif}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setActiveAppointment(null);
                      handleReset();
                    }}
                    className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer transition-colors"
                  >
                    Libérer le patient
                  </button>
                </div>
              )}
              <ManualConsultationDashboard 
                profile={currentUser}
                patientId={activeAppointment?.patientId}
                appointmentId={activeAppointment?.id}
                initialMotif={activeAppointment?.motif}
              />
            </div>
          ) : (
            <div className="bg-white rounded-[32px] shadow-sm border border-slate-100/50 flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
              
              {/* Left Sidebar - Consultation & Document History */}
              <aside className="w-full lg:w-80 bg-slate-50/40 border-b lg:border-b-0 lg:border-r border-slate-150 flex flex-col shrink-0 lg:h-full overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white">
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-xs uppercase tracking-wider">
                    <History className="w-4 h-4 text-slate-500" />
                    <span>Dossiers Cliniques ({filteredHistory.length})</span>
                  </div>
                  <button 
                    onClick={handleReset}
                    className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1 cursor-pointer hover:bg-blue-50 px-2 py-1 rounded-lg transition-colors"
                    title="Nouvelle analyse"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Nouveau
                  </button>
                </div>

                {/* History List */}
                <div className="flex-1 overflow-y-auto p-3 space-y-2 max-h-48 lg:max-h-none">
                  {filteredHistory.length === 0 ? (
                    <div className="text-center py-8 text-slate-400">
                      <Clipboard className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p className="text-xs font-medium">Aucun historique disponible</p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        {workspace === "consultation" 
                          ? "Générez un compte-rendu pour l'enregistrer"
                          : workspace === "document"
                            ? "Générez une synthèse de document pour l'enregistrer"
                            : "Générez des instructions patient pour l'enregistrer"
                        }
                      </p>
                    </div>
                  ) : (
                    filteredHistory.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleSelectHistory(item)}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all duration-150 relative group ${
                          selectedHistoryId === item.id
                            ? "bg-blue-50/50 border-blue-200/60 shadow-xs"
                            : "bg-white hover:bg-slate-50 border-slate-100"
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-[10px] font-mono font-medium text-slate-400">
                            {item.timestamp}
                          </span>
                          <div className="flex items-center gap-1">
                            <span className={`text-[8px] uppercase font-bold px-1.5 py-0.5 rounded ${
                              item.mode === "document" 
                                ? "bg-indigo-50 text-indigo-700 border border-indigo-150"
                                : item.mode === "prescription"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-150"
                                  : "bg-blue-50 text-blue-700 border border-blue-150"
                            }`}>
                              {item.mode === "document" ? "Synthèse" : item.mode === "prescription" ? "Patient" : "Consult."}
                            </span>
                            <button
                              onClick={(e) => handleDeleteHistory(item.id, e)}
                              className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-all cursor-pointer"
                              title="Supprimer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <h4 className="text-xs font-semibold text-slate-800 mt-1.5 line-clamp-1">
                          {item.motif}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                          {item.originalText}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                {/* Guardrails / Medical Guidelines Panel */}
                <div className="p-4 bg-slate-50/50 border-t border-slate-100 hidden lg:block">
                  <div className="flex gap-2 items-start text-xs text-slate-500">
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-700">Sécurité des Données</p>
                      <p className="mt-1 leading-relaxed text-[11px]">
                        {workspace === "consultation"
                          ? "L'extraction de l'assistant médical IA se base exclusivement sur la transcription. Aucune information externe ou fictive n'est inventée."
                          : workspace === "document"
                            ? "L'assistant d'analyse de documents extrait scrupuleusement les valeurs et unités cliniques. Les valeurs hors normes sont identifiées de manière scientifique."
                            : "La fiche d'instructions traduit fidèlement les posologies et recommandations pour le patient en utilisant des termes simples et bienveillants."
                        }
                      </p>
                    </div>
                  </div>
                </div>
              </aside>

              {/* Right Content Area - Main Workspace Grid */}
              <main className="flex-1 grid grid-cols-1 xl:grid-cols-2 overflow-y-auto xl:overflow-hidden h-auto xl:h-full">
                
                {/* Column 1: Input Pane (Saisie, Exemples et Dictée) */}
                <section className="border-b xl:border-b-0 xl:border-r border-slate-200/80 flex flex-col h-[520px] xl:h-full overflow-hidden bg-white">
                  
                  {/* Main Consultation Input Panel */}
                  <div className="flex-1 p-6 flex flex-col min-h-0">
              {activeAppointment && workspace === "consultation" && (
                <div className="bg-sky-50 border border-sky-100 rounded-xl p-3.5 mb-3.5 flex items-center justify-between gap-3 text-xs shadow-sm shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center font-bold">
                      {activeAppointment.patientName.charAt(0)}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">
                        Patient actif : <span className="text-sky-700">{activeAppointment.patientName}</span> ({activeAppointment.age})
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Motif : <span className="font-medium text-slate-600">{activeAppointment.motif}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setActiveAppointment(null);
                      handleReset();
                    }}
                    className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 hover:underline cursor-pointer transition-colors"
                  >
                    Libérer le patient
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-slate-500" />
                  {workspace === "consultation" 
                    ? "Notes de consultation ou transcription brute"
                    : workspace === "document"
                      ? "Copie brute du document (Analyses Labo, ECG, Compte-Rendu Imagerie)"
                      : "Consignes brutes ou dictée rapide du traitement de l'ordonnance"
                  }
                </label>
                
                {/* Voice dictation button */}
                {dictationSupported && (
                  <button
                    onClick={toggleRecording}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-all ${
                      isRecording 
                        ? "bg-rose-500 text-white shadow-md animate-pulse" 
                        : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <MicOff className="w-3.5 h-3.5 text-white" />
                        <span>Dictée en cours...</span>
                        <span className="w-2 h-2 rounded-full bg-white pulse-animation inline-block"></span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5 text-sky-600" />
                        <span>Activer la dictée</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Text Area input */}
              <div className="flex-1 relative flex flex-col min-h-0">
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={
                    workspace === "consultation"
                      ? "Tapez, collez la transcription de la consultation ou cliquez sur 'Activer la dictée' pour parler directement dans le micro du cabinet médical...\n\nExemple : 'Patient : M. Martin, se plaint de vertiges... TA mesurée à 160/95 mmHg.'"
                      : workspace === "document"
                        ? "Collez ici les résultats d'analyses reçus du laboratoire ou le compte-rendu radiologique à synthétiser...\n\nExemple : 'Glycémie : 1.45 g/l (Norme < 1.10) [Elevé] ... Triglycérides : 2.10 g/l.'"
                        : "Saisissez ou dictez les consignes d'ordonnance à transmettre de façon limpide au patient...\n\nExemple : 'Pour sa grippe, on part sur de l'Amoxicilline 1g, un comprimé matin, midi et soir pendant 7 jours...'"
                  }
                  className="w-full flex-1 p-4 rounded-xl border border-slate-200 bg-white shadow-inner focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-sm leading-relaxed resize-none overflow-y-auto outline-none transition-all"
                />
                
                {isRecording && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-rose-50/90 to-transparent p-4 rounded-b-xl border-t border-rose-100 flex items-center justify-center gap-3">
                    <span className="text-xs text-rose-700 font-semibold flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-rose-500 rounded-full animate-ping"></span>
                      Parlez maintenant. Vos mots s'ajoutent en temps réel.
                    </span>
                  </div>
                )}
              </div>

              {/* Error box */}
              {error && (
                <div className="mt-3 p-3 bg-rose-50 rounded-lg border border-rose-100 flex items-start gap-2.5 text-xs text-rose-800">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="mt-4 flex gap-3">
                <button
                  onClick={handleReset}
                  className="px-4 py-3 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-xl font-medium text-sm text-slate-600 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Effacer
                </button>
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating || !inputText.trim()}
                  className={`flex-1 py-3 px-6 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 text-white shadow-lg shadow-sky-500/10 cursor-pointer transition-all ${
                    isGenerating || !inputText.trim()
                      ? "bg-slate-300 cursor-not-allowed shadow-none"
                      : "bg-sky-600 hover:bg-sky-700 hover:shadow-sky-500/20"
                  }`}
                >
                  {isGenerating ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span>Analyse en cours...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {workspace === "consultation" 
                          ? "Générer le Compte-Rendu" 
                          : workspace === "document"
                            ? "Générer la Synthèse de Lecture"
                            : "Générer la Fiche Patient"
                        }
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* Column 2: Output Pane (Rapport structuré Markdown) */}
          <section className="flex flex-col h-[600px] xl:h-full overflow-hidden bg-slate-50/50">
            
            {/* Tab view switcher when output exists */}
            {outputText ? (
              <div className="p-4 border-b border-slate-200/80 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                <div className="flex gap-1.5 bg-slate-100 p-1 rounded-lg self-start">
                  <button
                    onClick={() => setActiveTab("preview")}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                      activeTab === "preview"
                        ? "bg-white text-slate-800 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      Aperçu Structuré
                    </span>
                  </button>
                  <button
                    onClick={() => setActiveTab("markdown")}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                      activeTab === "markdown"
                        ? "bg-white text-slate-800 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <FileCode className="w-3.5 h-3.5" />
                      Code Markdown
                    </span>
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab("editor");
                      setEditedText(outputText);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                      activeTab === "editor"
                        ? "bg-white text-slate-800 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Edit3 className="w-3.5 h-3.5" />
                      {workspace === "consultation" ? "Copilote & Validation 🩺" : "Éditeur Final"}
                    </span>
                  </button>
                </div>

                {/* Quick export tools */}
                <div className="flex items-center gap-1.5 self-end sm:self-auto">
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg cursor-pointer transition-all"
                    title="Copier le document"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 animate-scale" />
                        <span className="text-emerald-700">Copié !</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-500" />
                        <span>Copier</span>
                      </>
                    )}
                  </button>

                  {/* Dropdown or download options */}
                  <div className="flex items-center bg-slate-100 rounded-lg overflow-hidden">
                    <button
                      onClick={() => downloadFile("md")}
                      className="px-2.5 py-1.5 hover:bg-slate-200 text-slate-700 text-xs font-medium flex items-center gap-1 cursor-pointer transition-all border-r border-slate-200"
                      title="Télécharger en Markdown (.md)"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-500" />
                      <span>.MD</span>
                    </button>
                    <button
                      onClick={() => downloadFile("txt")}
                      className="px-2.5 py-1.5 hover:bg-slate-200 text-slate-700 text-xs font-medium flex items-center gap-1 cursor-pointer transition-all"
                      title="Télécharger en Texte (.txt)"
                    >
                      <span>.TXT</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Main Content Area */}
            <div className="flex-1 p-4 overflow-y-auto min-h-0 flex flex-col justify-stretch">
              
              {isGenerating ? (
                /* Sleek Animated Skeleton Loader reflecting AI Steps */
                <div className="flex-1 bg-white border border-slate-200/80 rounded-xl p-6 flex flex-col gap-6 select-none shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-sky-50 flex items-center justify-center text-sky-600">
                        <Activity className="w-5 h-5 animate-pulse text-sky-600" />
                      </div>
                      <div>
                        <div className="h-4 w-40 bg-slate-200 rounded animate-pulse"></div>
                        <div className="h-3 w-56 bg-slate-100 rounded animate-pulse mt-1.5"></div>
                      </div>
                    </div>
                    <div className="h-6 w-24 bg-emerald-50 text-emerald-600 rounded-full animate-pulse"></div>
                  </div>

                  <div className="space-y-5 flex-1">
                    <div className="space-y-2">
                      <div className="h-3 w-1/4 bg-slate-200 rounded animate-pulse"></div>
                      <div className="h-3 w-full bg-slate-100 rounded animate-pulse"></div>
                      <div className="h-3 w-5/6 bg-slate-100 rounded animate-pulse"></div>
                    </div>
                    <div className="space-y-2 pt-2">
                      <div className="h-3 w-1/3 bg-slate-200 rounded animate-pulse"></div>
                      <div className="h-3 w-full bg-slate-100 rounded animate-pulse"></div>
                      <div className="h-3 w-4/5 bg-slate-100 rounded animate-pulse"></div>
                      <div className="h-3 w-5/6 bg-slate-100 rounded animate-pulse"></div>
                    </div>
                    <div className="space-y-2 pt-2">
                      <div className="h-3 w-1/4 bg-slate-200 rounded animate-pulse"></div>
                      <div className="h-3 w-full bg-slate-100 rounded animate-pulse"></div>
                    </div>
                  </div>

                  {/* Pulse process status indicator */}
                  <div className="mt-auto bg-sky-50 border border-sky-100 p-4 rounded-lg flex items-center gap-3">
                    <div className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-sky-500"></span>
                    </div>
                    <span className="text-xs font-semibold text-sky-800 animate-pulse">
                      {loadingSteps[activeLoadingStep]}
                    </span>
                  </div>
                </div>
              ) : outputText ? (
                /* Display Generated Content based on selected tab */
                <div className="flex-1 flex flex-col min-h-0 bg-white border border-slate-200/80 rounded-xl p-6 shadow-sm overflow-hidden">
                  
                  {activeTab === "preview" && (
                    <div className="flex-1 overflow-y-auto pr-2">
                      {/* Strictly formatted Markdown container */}
                      <div className="markdown-body">
                        <Markdown>{outputText}</Markdown>
                      </div>
                    </div>
                  )}

                  {activeTab === "markdown" && (
                    <div className="flex-1 flex flex-col min-h-0">
                      <p className="text-xs font-semibold text-slate-500 mb-2">Structure brute en notation Markdown :</p>
                      <textarea
                        readOnly
                        value={outputText}
                        className="w-full flex-1 p-4 bg-slate-900 text-slate-100 font-mono text-xs rounded-lg resize-none border border-slate-800 outline-none overflow-y-auto"
                        onClick={(e) => (e.target as HTMLTextAreaElement).select()}
                      />
                      <p className="text-[11px] text-slate-400 mt-2">Cliquez pour tout sélectionner.</p>
                    </div>
                  )}

                  {activeTab === "editor" && (
                    <div className="flex-1 flex flex-col min-h-0">
                      {workspace === "consultation" ? (
                        <ConsultationDashboard 
                          profile={currentUser}
                          patientId={activeAppointment?.patientId}
                          appointmentId={activeAppointment?.id}
                          initialSynthesis={synthesisText}
                          initialTreatment={treatmentText}
                          initialDiagnosis={referralText}
                          initialExams={examsText}
                          initialInstructions={instructionsText}
                          onSynthesisChange={setSynthesisText}
                          onTreatmentChange={setTreatmentText}
                          onDiagnosisChange={setReferralText}
                          onExamsChange={setExamsText}
                          onInstructionsChange={setInstructionsText}
                        />
                      ) : (
                        <div className="flex-1 flex flex-col min-h-0">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-semibold text-slate-500">
                              Appliquez vos corrections finales directement ci-dessous :
                            </p>
                            <button
                              onClick={handleSaveEdits}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold cursor-pointer flex items-center gap-1 transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Enregistrer les corrections
                            </button>
                          </div>
                          <textarea
                            value={editedText}
                            onChange={(e) => setEditedText(e.target.value)}
                            className="w-full flex-1 p-4 bg-slate-50 border border-slate-200 rounded-lg font-mono text-xs leading-relaxed resize-none outline-none focus:ring-2 focus:ring-sky-500/20 overflow-y-auto"
                          />
                          <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                            <span>L'historique local sera synchronisé avec vos corrections.</span>
                            <button
                              onClick={() => setEditedText(outputText)}
                              className="text-slate-500 hover:text-slate-800 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              Revenir à l'original
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Warning banner indicating strict rules */}
                  {activeTab === "preview" && (
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                      <span className="flex items-center gap-1 font-medium text-emerald-600">
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        Conforme au format exigé
                      </span>
                      <span>Cabinet Médical - Données locales</span>
                    </div>
                  )}

                </div>
              ) : (
                /* Elegant Interactive Placeholder adjusted to workspace */
                <div className="flex-1 bg-slate-50/50 border border-dashed border-slate-200 rounded-xl p-8 flex flex-col items-center justify-center text-center select-none">
                  <div className="w-16 h-16 bg-white border border-slate-200/80 rounded-2xl flex items-center justify-center text-slate-400 mb-4 shadow-sm">
                    {workspace === "consultation" ? (
                      <Clipboard className="w-8 h-8 text-slate-400" />
                    ) : workspace === "document" ? (
                      <FileCode className="w-8 h-8 text-indigo-400" />
                    ) : (
                      <Pill className="w-8 h-8 text-emerald-500" />
                    )}
                  </div>
                  
                  <h3 className="text-base font-bold text-slate-800">
                    {workspace === "consultation" 
                      ? "Prêt pour la transcription" 
                      : workspace === "document"
                        ? "Prêt pour la synthèse de document"
                        : "Prêt pour la fiche d'instructions patient"
                    }
                  </h3>
                  
                  <p className="text-xs text-slate-500 max-w-sm mt-1.5 leading-relaxed">
                    {workspace === "consultation"
                      ? "Saisissez ou dictez vos constatations cliniques pour générer instantanément un compte-rendu d'analyse structuré au format clinique professionnel."
                      : workspace === "document"
                        ? "Collez un document médical (analyses de laboratoire, comptes-rendus radiologiques, ECG/Cardiologie) pour extraire de suite une synthèse structurée et identifier les valeurs critiques."
                        : "Saisissez les consignes de traitement brutes ou dictez l'ordonnance pour générer une fiche claire et bienveillante destinée au patient."
                    }
                  </p>
                  
                  {workspace === "consultation" ? (
                    <div className="mt-6 flex flex-wrap justify-center gap-2 max-w-md">
                      <span className="bg-white border border-slate-200 text-slate-600 text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-sky-500 rounded-full"></span>
                        1. Motif & Antécédents
                      </span>
                      <span className="bg-white border border-slate-200 text-slate-600 text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                        2. Examen & Constantes
                      </span>
                      <span className="bg-white border border-slate-200 text-slate-600 text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span>
                        3. Diagnostic Suspecté
                      </span>
                      <span className="bg-white border border-slate-200 text-slate-600 text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                        4. Plan d'Action & Recommandations
                      </span>
                    </div>
                  ) : workspace === "document" ? (
                    <div className="mt-6 flex flex-wrap justify-center gap-2 max-w-md">
                      <span className="bg-white border border-slate-200 text-slate-600 text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-rose-500 rounded-full"></span>
                        🚩 Anomalies & Valeurs critiques
                      </span>
                      <span className="bg-white border border-slate-200 text-slate-600 text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-sky-500 rounded-full"></span>
                        📊 Résumé des résultats
                      </span>
                      <span className="bg-white border border-slate-200 text-slate-600 text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                        💡 Points d'attention pour le médecin
                      </span>
                    </div>
                  ) : (
                    <div className="mt-6 flex flex-wrap justify-center gap-2 max-w-md">
                      <span className="bg-white border border-slate-200 text-slate-600 text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                        📋 Traitement Prescrit
                      </span>
                      <span className="bg-white border border-slate-200 text-slate-600 text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                        ⚠️ Conseils & Précautions
                      </span>
                      <span className="bg-white border border-slate-200 text-slate-600 text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-sky-500 rounded-full"></span>
                        📅 Suivi / Prochain RDV
                      </span>
                    </div>
                  )}
                </div>
              )}

            </div>
          </section>

        </main>
      </div>
    )
  }
</div>

      {/* Modern Status Footer */}
      <footer className="bg-white border-t border-slate-200 px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0 mt-auto">
        <div className="text-[10px] text-slate-400 text-center sm:text-right w-full">
          Conformité RGPD & Secret Médical : Les données de consultation restent au sein de l'environnement sécurisé du SaaS.
        </div>
      </footer>
</main>

      {/* Sleek Doctor Registration Modal */}
      <AnimatePresence>
        {showSignupModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in" id="doctor-signup-modal-overlay">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="bg-white border border-slate-200 shadow-2xl rounded-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]"
              id="doctor-signup-modal-content"
            >
              {/* Modal Header */}
              <div className="bg-slate-50 border-b border-slate-100 p-5 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 bg-sky-100 text-sky-700 rounded-lg flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Nouveau Médecin</h3>
                    <p className="text-[10px] text-slate-500">Création de compte via le service administrateur Supabase Bypass</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowSignupModal(false);
                    setSignupSuccessData(null);
                    setSignupError(null);
                  }}
                  className="w-7 h-7 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg flex items-center justify-center transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto flex-1">
                {!signupSuccessData ? (
                  <form onSubmit={handleRegisterDoctor} className="space-y-4">
                    {/* Information Banner */}
                    <div className="p-3 bg-sky-50/50 border border-sky-100 rounded-xl text-[11px] text-sky-800 leading-relaxed">
                      L'inscription utilise directement le client <strong>Supabase Admin côté serveur</strong> pour bypasser le rate limit d'envoi d'e-mails et auto-confirmer l'adresse e-mail dans Supabase Auth.
                    </div>

                    {signupError && (
                      <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold">Échec de l'inscription</p>
                          <p className="mt-0.5 opacity-90">{signupError}</p>
                        </div>
                      </div>
                    )}

                    {/* Form fields */}
                    <div className="space-y-3.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                          Nom Complet du Médecin <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                            <User className="w-4 h-4" />
                          </span>
                          <input
                            type="text"
                            required
                            placeholder="ex: Dr. Julie Bernard"
                            value={signupName}
                            onChange={(e) => setSignupName(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all outline-none bg-slate-50/35"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                          Adresse E-mail Professionnelle <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                            <span className="text-xs font-bold font-mono">@</span>
                          </span>
                          <input
                            type="email"
                            required
                            placeholder="ex: julie.bernard@cabinet.fr"
                            value={signupEmail}
                            onChange={(e) => setSignupEmail(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all outline-none bg-slate-50/35"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                          Mot de passe <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                            <Lock className="w-4 h-4" />
                          </span>
                          <input
                            type="password"
                            required
                            minLength={6}
                            placeholder="Au moins 6 caractères"
                            value={signupPassword}
                            onChange={(e) => setSignupPassword(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all outline-none bg-slate-50/35"
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={signupIsSubmitting}
                      className="w-full mt-2 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-md shadow-sky-600/10 transition-all flex items-center justify-center gap-2 cursor-pointer border border-sky-700"
                    >
                      {signupIsSubmitting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          <span>Création en cours...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Confirmer l'inscription du Médecin</span>
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  /* Success State View */
                  <div className="space-y-5 py-2">
                    <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-md">
                      <CheckCircle className="w-6 h-6" />
                    </div>

                    <div className="text-center">
                      <h4 className="text-sm font-bold text-slate-900">Compte créé avec succès !</h4>
                      <p className="text-[11px] text-slate-500 mt-1">L'utilisateur a été inscrit et configuré via Supabase Admin.</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200/50">
                        <span className="text-slate-500">Nom Complet :</span>
                        <strong className="text-slate-800">{signupSuccessData.full_name}</strong>
                      </div>
                      <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200/50">
                        <span className="text-slate-500">Adresse E-mail :</span>
                        <strong className="text-slate-800">{signupSuccessData.email}</strong>
                      </div>
                      <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200/50">
                        <span className="text-slate-500">Rôle attribué :</span>
                        <span className="bg-sky-50 text-sky-700 font-bold px-2 py-0.5 rounded text-[10px] uppercase tracking-wider border border-sky-100">
                          {signupSuccessData.role}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200/50">
                        <span className="text-slate-500">Compte vérifié :</span>
                        <span className="bg-rose-50 text-rose-700 font-bold px-2 py-0.5 rounded text-[10px] uppercase tracking-wider border border-rose-100 flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          <span>is_verified: false</span>
                        </span>
                      </div>
                      
                      <div className="pt-1.5">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Cabinet ID (généré) :
                        </label>
                        <div className="flex items-center gap-2 bg-white border border-slate-200 p-2 rounded-xl">
                          <code className="text-[11px] font-mono font-medium text-slate-700 flex-1 break-all select-all">
                            {signupSuccessData.cabinet_id}
                          </code>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(signupSuccessData.cabinet_id);
                              alert("Cabinet ID copié dans le presse-papiers !");
                            }}
                            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
                            title="Copier le Cabinet ID"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-[9px] text-slate-400 mt-1 leading-normal">
                          Ce Cabinet ID unique est généré aléatoirement côté serveur et inséré en base de données.
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setShowSignupModal(false);
                        setSignupSuccessData(null);
                        setSignupError(null);
                      }}
                      className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center cursor-pointer shadow-md"
                    >
                      Terminer & Fermer
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Glassmorphism Premium Lock Modal */}
      <AnimatePresence>
        {showPremiumLockModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPremiumLockModal(false)}
              className="absolute inset-0 bg-slate-900/30 backdrop-blur-xs"
            />
            
            {/* Modal Box */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", duration: 0.3 }}
              className="relative w-full max-w-md bg-white/70 backdrop-blur-md border border-white/50 rounded-[28px] p-8 shadow-2xl text-center flex flex-col items-center"
              id="premium-lock-modal"
            >
              {/* Close Button */}
              <button
                onClick={() => setShowPremiumLockModal(false)}
                className="absolute top-4 right-4 p-2 hover:bg-black/5 rounded-full text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-16 h-16 bg-gradient-to-tr from-blue-500/10 to-indigo-500/10 rounded-2xl flex items-center justify-center mb-6 shadow-xs border border-indigo-500/10 animate-bounce-slow">
                <Lock className="w-8 h-8 text-indigo-600" />
              </div>

              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight mb-2">
                Espace Premium
              </h3>
              
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Contactez l'administrateur pour activer l'accès à la Consultation IA.
              </p>

              <button
                onClick={() => setShowPremiumLockModal(false)}
                className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-bold hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/20 active:scale-98 transition-all cursor-pointer text-sm"
              >
                Compris
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
