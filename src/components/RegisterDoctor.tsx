import React, { useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { 
  User, 
  Mail, 
  Lock, 
  Phone, 
  Stethoscope, 
  CheckCircle2, 
  Loader2, 
  ShieldAlert, 
  ArrowRight,
  Sparkles,
  ShieldCheck
} from "lucide-react";

// Initialize Supabase Client using standard Vite environment variables
const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || "";
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || (import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY || "";
const supabase = (supabaseUrl && supabaseAnonKey) ? createClient(supabaseUrl, supabaseAnonKey) : null;

// Available medical specialties for the dropdown selector
const MEDICAL_SPECIALTIES = [
  { value: "Médecine Générale", label: "Médecine Générale (Généraliste)" },
  { value: "Pédiatrie", label: "Pédiatrie (Pédiatre)" },
  { value: "Cardiologie", label: "Cardiologie (Cardiologue)" },
  { value: "Dermatologie", label: "Dermatologie (Dermatologue)" },
  { value: "Gynécologie", label: "Gynécologie" },
  { value: "Ophtalmologie", label: "Ophtalmologie" },
  { value: "Psychiatrie", label: "Psychiatrie" },
  { value: "Radiologie", label: "Radiologie" },
  { value: "Neurologie", label: "Neurologie" },
  { value: "Orthopédie", label: "Chirurgie Orthopédique" },
  { value: "Autre", label: "Autre spécialité médicale" }
];

export default function RegisterDoctor() {
  // Form States
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [specialty, setSpecialty] = useState("");

  // UI Flow States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Handle Form Submission
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Basic Validation
    if (!supabase) {
      setErrorMessage("Erreur de configuration : Le client Supabase n'est pas initialisé (clés d'API manquantes).");
      return;
    }

    if (!fullName.trim() || !email.trim() || !password || !phone.trim() || !specialty) {
      setErrorMessage("Veuillez remplir tous les champs obligatoires du formulaire.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Inscribe the user in Supabase Auth (supabase.auth.signUp)
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password: password,
        options: {
          data: {
            full_name: fullName.trim(),
            role: "MEDECIN"
          }
        }
      });

      if (signUpError) {
        throw new Error(signUpError.message);
      }

      const user = data?.user;
      if (!user) {
        throw new Error("L'inscription s'est terminée sans renvoyer d'utilisateur.");
      }

      // Generate a new unique Cabinet ID for the practitioner
      const cabinetId = window.crypto?.randomUUID ? window.crypto.randomUUID() : "cab-" + Math.random().toString(36).substring(2, 11);

      // 2. Create the Cabinet row in the 'cabinets' table first
      const { error: cabinetError } = await supabase
        .from("cabinets")
        .insert([
          {
            id: cabinetId,
            name: `Cabinet Médical de ${fullName.trim()}`
          }
        ]);

      if (cabinetError) {
        console.error("Erreur de création de cabinet lors de l'inscription:", cabinetError);
      }

      // 3. Upsert data in public.profiles (since a DB trigger might already have created an empty row on auth.users insert)
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          email: email.trim(),
          full_name: fullName.trim(),
          role: "MEDECIN",
          is_verified: false, // En attente d'approbation manuelle ou validation ordinale
          has_ai_access: false, // Désactivé par défaut
          phone: phone.trim(),
          specialty: specialty,
          cabinet_id: cabinetId
        });

      if (profileError) {
        console.error("Erreur d'enregistrement du profil praticien:", profileError);
        throw new Error(profileError.message || "Impossible de mettre à jour les informations du profil médical.");
      }

      // 4. Show the comforting waiting / validation screen on success
      setIsSuccess(true);
    } catch (err: any) {
      console.error("Erreur lors de l'inscription:", err);
      
      // Localize standard Supabase errors for a better medical experience
      let userFriendlyMsg = err.message || "Une erreur inattendue est survenue.";
      if (userFriendlyMsg.includes("User already registered") || userFriendlyMsg.includes("already exists")) {
        userFriendlyMsg = "Cette adresse e-mail professionnelle est déjà associée à un compte existant.";
      } else if (userFriendlyMsg.includes("Password should be")) {
        userFriendlyMsg = "Le mot de passe doit être plus fort (au moins 6 caractères).";
      } else if (userFriendlyMsg.includes("invalid email")) {
        userFriendlyMsg = "Le format de l'adresse e-mail saisie n'est pas valide.";
      }
      
      setErrorMessage(userFriendlyMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Rendering the waiting screen upon successful registration
  if (isSuccess) {
    return (
      <div className="w-full max-w-md mx-auto bg-white border border-slate-200/80 rounded-2xl shadow-xl p-8 text-center animate-fadeIn">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 mb-6 border border-emerald-100 shadow-sm">
          <CheckCircle2 className="w-8 h-8 animate-pulse" />
        </div>
        
        <h3 className="text-xl font-bold text-slate-900 tracking-tight mb-3">
          Demande d'accès enregistrée !
        </h3>
        
        <div className="space-y-4 text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
          <p className="font-medium text-slate-800">
            Votre inscription est bien enregistrée. Notre équipe valide actuellement votre compte professionnel. Vous recevrez un e-mail de confirmation très bientôt.
          </p>
          <p className="text-xs text-slate-400 bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-start gap-2 text-left">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Afin de préserver le secret médical et la sécurité du dossier patient, chaque accès médecin est soumis à une vérification rigoureuse du numéro RPPS.
            </span>
          </p>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100">
          <div className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-400">
            <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
            Statut : En cours de validation par l'administrateur
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto bg-white border border-slate-200/80 rounded-2xl shadow-xl overflow-hidden animate-fadeIn">
      {/* Brand Header */}
      <div className="p-6 bg-gradient-to-br from-indigo-900 to-slate-900 text-white text-left relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none transform translate-x-4 -translate-y-4">
          <Stethoscope className="w-40 h-40" />
        </div>
        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-wider mb-3 border border-indigo-500/30">
            <Sparkles className="w-3 h-3" />
            SaaS Médical Multi-Tenant
          </div>
          <h2 className="text-xl font-bold tracking-tight">Inscription Praticien</h2>
          <p className="text-xs text-slate-300 mt-1">Créez votre compte de cabinet et accédez aux services.</p>
        </div>
      </div>

      <div className="p-6">
        {/* Error Alert Box */}
        {errorMessage && (
          <div className="mb-4 p-3.5 bg-red-50 border border-red-100 text-red-700 rounded-xl text-xs flex items-start gap-2.5 text-left animate-shake">
            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div className="font-medium">{errorMessage}</div>
          </div>
        )}

        <form onSubmit={handleSignUp} className="space-y-4 text-left">
          {/* Full Name */}
          <div>
            <label htmlFor="fullName" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Nom complet du Praticien *
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <User className="w-4 h-4" />
              </span>
              <input
                id="fullName"
                type="text"
                required
                placeholder="Dr. Jean Dupont"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-600 focus:bg-white transition-all outline-none text-slate-800 placeholder-slate-400 font-medium"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label htmlFor="email" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Adresse e-mail professionnelle *
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </span>
              <input
                id="email"
                type="email"
                required
                placeholder="jean.dupont@ordre-medecins.fr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-600 focus:bg-white transition-all outline-none text-slate-800 placeholder-slate-400 font-medium"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Mot de passe sécurisé *
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </span>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                placeholder="Au moins 6 caractères requis"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-600 focus:bg-white transition-all outline-none text-slate-800 placeholder-slate-400 font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Phone */}
            <div>
              <label htmlFor="phone" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                N° de Téléphone *
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Phone className="w-4 h-4" />
                </span>
                <input
                  id="phone"
                  type="tel"
                  required
                  placeholder="06 12 34 56 78"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-600 focus:bg-white transition-all outline-none text-slate-800 placeholder-slate-400 font-medium"
                />
              </div>
            </div>

            {/* Specialty */}
            <div>
              <label htmlFor="specialty" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Spécialité Médicale *
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Stethoscope className="w-4 h-4" />
                </span>
                <select
                  id="specialty"
                  required
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-600 focus:bg-white transition-all outline-none text-slate-800 placeholder-slate-400 font-medium appearance-none cursor-pointer"
                >
                  <option value="" disabled>Sélectionner...</option>
                  {MEDICAL_SPECIALTIES.map((spec) => (
                    <option key={spec.value} value={spec.value}>
                      {spec.label}
                    </option>
                  ))}
                </select>
                <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 20 20">
                    <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                  </svg>
                </span>
              </div>
            </div>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-4 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-600/10 transition-all flex items-center justify-center gap-2 cursor-pointer border border-indigo-700 hover:scale-[1.01] active:scale-[0.99]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Inscription en cours...</span>
              </>
            ) : (
              <>
                <span>Créer mon compte professionnel</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>

      <div className="p-4 bg-slate-50/80 border-t border-slate-100 text-[10px] text-slate-400 text-center flex items-center justify-center gap-1.5 select-none">
        <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
        SaaS médical certifié HDS • Données de santé protégées
      </div>
    </div>
  );
}
