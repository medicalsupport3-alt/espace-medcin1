import React from "react";
import { 
  User, 
  Lock, 
  Mail, 
  Users, 
  CheckCircle, 
  AlertTriangle, 
  ShieldCheck, 
  Clock, 
  Sparkles,
  RefreshCw
} from "lucide-react";

interface TeamWorkspaceProps {
  currentUser: any;
  assistantName: string;
  setAssistantName: (val: string) => void;
  assistantEmail: string;
  setAssistantEmail: (val: string) => void;
  assistantPassword: string;
  setAssistantPassword: (val: string) => void;
  assistantIsSubmitting: boolean;
  assistantSuccess: string | null;
  setAssistantSuccess: (val: string | null) => void;
  assistantError: string | null;
  setAssistantError: (val: string | null) => void;
  assistantsList: any[];
  isLoadingAssistants: boolean;
  handleRegisterAssistant: (e: React.FormEvent) => void;
  fetchCabinetAssistants: () => void;
}

export default function TeamWorkspace({
  currentUser,
  assistantName,
  setAssistantName,
  assistantEmail,
  setAssistantEmail,
  assistantPassword,
  setAssistantPassword,
  assistantIsSubmitting,
  assistantSuccess,
  setAssistantSuccess,
  assistantError,
  setAssistantError,
  assistantsList,
  isLoadingAssistants,
  handleRegisterAssistant,
  fetchCabinetAssistants
}: TeamWorkspaceProps) {
  return (
    <div className="flex-1 bg-slate-50 p-6 overflow-y-auto font-sans select-none" id="team-workspace-container">
      {/* Upper header segment */}
      <div className="w-full mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-sky-500/10 text-sky-600 rounded-lg">
              <Users className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Gestion de l'Équipe & Cabinet</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Gérez les assistants autorisés à accéder aux dossiers patients et au calendrier de votre cabinet médical.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setAssistantSuccess(null);
            setAssistantError(null);
            fetchCabinetAssistants();
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 transition-all shadow-sm cursor-pointer self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoadingAssistants ? "animate-spin text-sky-500" : "text-slate-500"}`} />
          <span>Actualiser l'équipe</span>
        </button>
      </div>

      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Register Assistant Form */}
        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6 space-y-6" id="register-assistant-box">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-sm font-bold text-slate-900">Ajouter un nouvel Assistant</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Créez un profil pour votre secrétaire ou assistant médical.</p>
          </div>

          {/* User notifications */}
          {assistantSuccess && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-800 space-y-1" id="assistant-success-alert">
              <div className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Création réussie !</p>
                  <p className="mt-0.5 opacity-90 leading-relaxed">{assistantSuccess}</p>
                </div>
              </div>
            </div>
          )}

          {assistantError && (
            <div className="p-3.5 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-800 flex items-start gap-2" id="assistant-error-alert">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Impossible d'ajouter l'assistant</p>
                <p className="mt-0.5 opacity-90 leading-relaxed">{assistantError}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleRegisterAssistant} className="space-y-4" id="add-assistant-form">
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Nom Complet de l'Assistant
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="ex: Jean Dupont (Secrétaire)"
                    value={assistantName}
                    onChange={(e) => setAssistantName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 focus:bg-white transition-all outline-none text-slate-800 placeholder-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Adresse E-mail Professionnelle
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    required
                    placeholder="ex: jean.dupont@cabinet.fr"
                    value={assistantEmail}
                    onChange={(e) => setAssistantEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 focus:bg-white transition-all outline-none text-slate-800 placeholder-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Mot de passe du compte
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
                    value={assistantPassword}
                    onChange={(e) => setAssistantPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 focus:bg-white transition-all outline-none text-slate-800 placeholder-slate-400"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={assistantIsSubmitting}
              className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-md shadow-sky-600/10 transition-all flex items-center justify-center gap-2 cursor-pointer border border-sky-700"
              id="btn-add-assistant-submit"
            >
              {assistantIsSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Création du compte...</span>
                </>
              ) : (
                <>
                  <Users className="w-4 h-4" />
                  <span>Enregistrer l'Assistant</span>
                </>
              )}
            </button>
          </form>

          <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-[11px] text-slate-500 leading-normal">
            ⚙️ <strong>Mode d'accès immédiat</strong> : L'assistant créé pourra directement se connecter sur la page d'accueil avec son adresse e-mail et son mot de passe.
          </div>
        </div>

        {/* Right Column: Active Cabinet Details & Assistants List */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Cabinet metadata card */}
          <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 relative overflow-hidden shadow-md">
            <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/10 rounded-full blur-2xl pointer-events-none"></div>
            
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="bg-sky-500/20 text-sky-300 font-semibold text-[9px] uppercase px-2 py-0.5 rounded border border-sky-500/30 font-mono tracking-wider">
                  Cabinet ID Clinique
                </span>
                <h4 className="text-base font-bold text-white tracking-tight mt-1.5">
                  Cabinet de {currentUser?.full_name || "votre espace"}
                </h4>
                <div className="flex items-center gap-2 mt-2">
                  <code className="text-sky-300 bg-sky-950/60 border border-sky-900 px-2.5 py-1 rounded text-xs font-mono font-bold select-all">
                    {currentUser?.cabinet_id || "cabinet_id"}
                  </code>
                </div>
              </div>

              <div className="p-3 bg-sky-500/10 border border-sky-500/20 rounded-xl text-sky-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
            </div>

            <div className="mt-5 border-t border-slate-800 pt-4 flex items-center gap-2.5 text-[11px] text-slate-400">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <p>Cette clé unique permet à tous les assistants créés de partager instantanément la base de patients, d'ordonnances et d'agendas.</p>
            </div>
          </div>

          {/* Active assistants list */}
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6" id="assistants-list-box">
            <div className="border-b border-slate-100 pb-4 mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Assistants rattachés ({assistantsList.length})</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Membres de votre équipe ayant accès à la base de données.</p>
              </div>
              
              {isLoadingAssistants && (
                <div className="w-4 h-4 border-2 border-sky-600/30 border-t-sky-600 rounded-full animate-spin"></div>
              )}
            </div>

            {isLoadingAssistants && assistantsList.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-slate-400 space-y-2">
                <div className="w-6 h-6 border-2 border-sky-600/30 border-t-sky-600 rounded-full animate-spin"></div>
                <p className="text-xs">Chargement de la liste des assistants...</p>
              </div>
            ) : assistantsList.length === 0 ? (
              <div className="py-12 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 text-center px-4 space-y-3">
                <div className="w-10 h-10 bg-slate-50 border border-slate-100 rounded-full flex items-center justify-center text-slate-400">
                  <User className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-700">Aucun assistant pour le moment</p>
                  <p className="text-[11px] text-slate-400 max-w-xs leading-relaxed">
                    Utilisez le formulaire à gauche pour enregistrer votre premier assistant médical et lui donner accès au cabinet.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5 max-h-[380px] overflow-y-auto pr-1">
                {assistantsList.map((assistant: any) => (
                  <div 
                    key={assistant.id}
                    className="p-3.5 bg-slate-50 hover:bg-slate-100/60 border border-slate-200/60 rounded-xl transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-sky-50 text-sky-600 rounded-full flex items-center justify-center border border-sky-100 font-bold text-xs uppercase shadow-sm">
                        {assistant.full_name?.charAt(0) || "A"}
                      </div>
                      <div>
                        <h5 className="text-xs font-bold text-slate-900">{assistant.full_name}</h5>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">{assistant.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1 shrink-0">
                        <CheckCircle className="w-3 h-3 text-emerald-600" />
                        <span>Vérifié d'office</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
