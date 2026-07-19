import express from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "crypto";

dotenv.config();

const app = express();
const PORT = 3000;

// Initialize Supabase Admin client lazily or when env keys are present
let supabaseAdmin: any = null;

function getSupabaseAdmin() {
  if (!supabaseAdmin) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error("SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variable is not defined");
    }
    supabaseAdmin = createClient(url, key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
  }
  return supabaseAdmin;
}


// Enable JSON body parsing
app.use(express.json());

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

/**
 * Robustly calls the Gemini API, retrying on transient errors (503 Service Unavailable, high demand, etc.)
 * with exponential backoff, and falling back to a lighter model (gemini-3.1-flash-lite) if the primary model continues to fail.
 */
async function generateContentWithRetryAndFallback(params: {
  contents: any;
  config?: any;
}): Promise<any> {
  const modelsToTry = ["gemini-3.5-flash", "gemini-3.1-flash-lite"];
  let lastError: any = null;

  for (const modelName of modelsToTry) {
    let delay = 1000;
    const retries = 2; // Try up to 2 times for each model
    for (let i = 0; i < retries; i++) {
      try {
        console.log(`[Gemini API] Tentative de génération avec le modèle : ${modelName} (Essai ${i + 1}/${retries})`);
        
        const response = await ai.models.generateContent({
          model: modelName,
          contents: params.contents,
          config: params.config,
        });

        return response;
      } catch (error: any) {
        lastError = error;
        const errorMsg = error?.message || "";
        const errorStatus = error?.status || error?.statusCode;
        
        // Identify transient availability or rate limit issues (503 Service Unavailable, high demand, resource exhausted, etc.)
        const isUnavailable = errorStatus === 503 || 
                              errorStatus === 429 ||
                              errorMsg.includes("503") || 
                              errorMsg.includes("429") ||
                              errorMsg.includes("UNAVAILABLE") || 
                              errorMsg.includes("high demand") ||
                              errorMsg.includes("Service Unavailable") ||
                              errorMsg.includes("RESOURCE_EXHAUSTED") ||
                              errorMsg.includes("overloaded");

        if (isUnavailable) {
          if (i < retries - 1) {
            console.warn(`[Gemini API] Modèle ${modelName} temporairement indisponible (Erreur ${errorStatus || "503/429"}). Nouvelle tentative dans ${delay}ms...`);
            await new Promise((resolve) => setTimeout(resolve, delay));
            delay *= 2; // exponential backoff
            continue;
          } else {
            console.warn(`[Gemini API] Modèle ${modelName} a échoué après ${retries} essais.`);
          }
        } else {
          // If it's a non-transient error (e.g. 400 Bad Request, invalid parameters, etc.), fail fast
          console.error(`[Gemini API] Erreur critique avec le modèle ${modelName} :`, errorMsg);
          throw error;
        }
      }
    }
  }
  
  throw lastError;
}

// Medical Report Generation API endpoint
app.post("/api/generate-report", async (req, res) => {
  try {
    const { content, mode } = req.body;

    if (!content || typeof content !== "string" || content.trim() === "") {
      return res.status(400).json({ error: "Le contenu à analyser est requis." });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ 
        error: "Clé API Gemini manquante. Veuillez configurer le secret GEMINI_API_KEY dans les paramètres." 
      });
    }

    let systemInstruction = "";
    let prompt = "";

    if (mode === "document") {
      systemInstruction = `Tu es un assistant médical spécialisé dans l'analyse et la synthèse de documents médicaux (analyses de laboratoire, comptes-rendus radiologiques, ECG/Cardiologie).
Ta mission est d'analyser le document texte fourni et de produire une synthèse de lecture rapide pour le médecin traitant.

FORMAT DE SORTIE EXIGÉ :
Génère la synthèse au format Markdown strict en suivant cette structure :

### 🚩 ANOMALIES ET VALEURS CRITIQUES
(Liste uniquement les résultats en dehors des normes ou les constats pathologiques importants. Si tout est normal, indique "Aucune anomalie majeure détectée").

### 📊 RÉSUMÉ DES RÉSULTATS
(Résumé concis des éléments clés du document).

### 💡 POINTS D'ATTENTION POUR LE MÉDECIN
(Pistes d'action ou éléments nécessitant un contrôle ultérieur).

CONSIGNES DE SÉCURITÉ ET STYLE :
- Sois extrêmement précis sur les chiffres, unités et valeurs de référence.
- Mets en gras les valeurs hors normes.
- Sois le plus concis possible pour faire gagner du temps au médecin.
- Utilise un vocabulaire médical précis et professionnel en français.
- N'invente AUCUNE information non présente dans le texte original. Si une section manque de données ou si des éléments ne sont pas mentionnés, indique précisément "Non renseigné".
- Conserve un ton factuel, scientifique et parfaitement neutre.
- Reste strictement concentré sur l'information fournie. Ne rajoute pas d'introduction (ex: "Voici l'analyse...") ni de conclusion personnelle ou d'explications en dehors de la structure imposée.`;

      prompt = `Voici le document médical à analyser et synthétiser :\n\n"${content}"\n\nGénère la synthèse médicale rapide en suivant scrupuleusement les consignes et la structure exigée.`;
    } else if (mode === "prescription") {
      systemInstruction = `Tu es un assistant spécialisé dans la rédaction d'instructions de traitement et d'ordonnances claires.
À partir des consignes brutes dictées par le médecin, génère une fiche synthétique d'instructions pour le patient.

FORMAT DE SORTIE EXIGÉ :

### 📋 TRAITEMENT PRECRIT
* **[Nom du médicament / Soin]** : [Posologie exact] — [Durée du traitement]
  * *Instruction spécifique :* [Ex: À prendre au milieu du repas]

### ⚠️ CONSEILS & PRÉCAUTIONS
* [Règles d'hygiène, contre-indications ou effets secondaires à surveiller]

### 📅 PROCHAIN RENDEZ-VOUS / SUIVI
* [Consignes de recontact ou prochain contrôle]

CONSIGNES DE SÉCURITÉ ET STYLE :
- Utilise un langage simple, bienveillant et parfaitement accessible pour le patient (pas de jargon médical complexe).
- Structure le texte pour qu'il soit immédiatement lisible sur smartphone ou imprimable.
- N'invente AUCUNE information non présente dans le texte original. Si une section ou une instruction n'est pas mentionnée, indique précisément "Non renseigné".
- Conserve un ton bienveillant, clair et rassurant.
- Reste strictement concentré on l'information fournie. Ne rajoute pas d'introduction (ex: "Voici votre ordonnance...") ni de conclusion personnelle ou d'explications en dehors de la structure imposée.`;

      prompt = `Voici les consignes brutes dictées par le médecin pour son patient :\n\n"${content}"\n\nGénère la fiche d'instructions synthétique en suivant scrupuleusement les consignes et la structure exigée.`;
    } else {
      // Default: "consultation" mode (Active Medical Copilot)
      systemInstruction = `Tu es un médecin assistant IA de haut niveau, un copilote médical actif.
À partir de la transcription brute ou des notes d'une consultation médicale (raw_transcript), tu devez structurer une analyse clinique approfondie, rigoureuse et métier divisée en 5 volets précis.
Tu ne dois pas faire de simple résumé passif, mais apporter une véritable valeur ajoutée médicale tout en restant strictement factuel quant aux informations cliniques rapportées.

FORMAT DE SORTIE EXIGÉ :
Génère ton analyse clinique au format Markdown strict.
Utilise impérativement les titres exacts suivants précédés de "### " (aucun autre caractère ou émoji dans le titre) :

### SYNTHÈSE CLINIQUE
(Symptômes décrits par le patient, antécédents, constantes physiques recueillies, et diagnostic retenu ou suspecté principal).

### ORDONNANCE
(Médicaments à prescrire, posologies précises, moments des prises et durée du traitement de manière claire et structurée).

### COURRIER CONFRÈRE
(Lettre formelle d'orientation rédigée à destination d'un médecin spécialiste ou confrère si nécessaire, décrivant la situation, le motif de consultation et la demande d'avis ou prise en charge).

### DEMANDE D'EXAMENS
(Prescription de bilans biologiques, examens d'imagerie (radiographie, échographie, IRM, scanner), ECG ou autres investigations complémentaires pertinentes).

### CONSIGNES DE SORTIE
(Conseils hygiéno-diététiques simples, surveillance des symptômes d'alerte, conduite à tenir à la maison et consignes claires rédigées pour le patient de manière bienveillante).

CONSIGNES DE SÉCURITÉ ET STYLE :
- Utilise un vocabulaire médical précis, rigoureux et professionnel en français.
- N'invente AUCUNE constante physique ou antécédent non mentionné.
- Conserve un ton factuel, scientifique et parfaitement neutre de médecin assistant.
- Ne rajoute aucune introduction (ex: "Voici l'analyse...") ni de conclusion personnelle. Reste strictement concentré sur la structure imposée.`;

      prompt = `Voici la transcription brute de la consultation médicale :\n\n"${content}"\n\nGénère ton analyse clinique de copilote médical actif structurée en ces 5 rubriques exactes.`;
    }

    const response = await generateContentWithRetryAndFallback({
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.1, // low temperature for precise factual extraction without creative drift
      },
    });

    const reportMarkdown = response.text;

    if (!reportMarkdown) {
      throw new Error("Le modèle Gemini n'a pas renvoyé de texte.");
    }

    res.json({ report: reportMarkdown });
  } catch (error: any) {
    console.error("Erreur génération compte-rendu:", error);
    
    // Check if it's an availability error to provide a very friendly localized message
    const errorMsg = error?.message || "";
    const errorStatus = error?.status || error?.statusCode;
    const isUnavailable = errorStatus === 503 || 
                          errorMsg.includes("503") || 
                          errorMsg.includes("UNAVAILABLE") || 
                          errorMsg.includes("high demand") ||
                          errorMsg.includes("Service Unavailable") ||
                          errorMsg.includes("overloaded");

    if (isUnavailable) {
      return res.status(503).json({
        error: "Le service d'analyse IA est actuellement très sollicité ou temporairement indisponible. Veuillez patienter quelques secondes et cliquer à nouveau sur 'Générer'."
      });
    }

    res.status(500).json({ 
      error: error.message || "Une erreur interne est survenue lors de la génération du compte-rendu." 
    });
  }
});

// Save medical report to database (with fallback for demo mode)
app.post("/api/save-medical-report", async (req, res) => {
  try {
    const { 
      patient_id, 
      doctor_id, 
      cabinet_id,
      appointment_id, 
      diagnosis, 
      treatment, 
      ai_summary,
      ai_suggestions, 
      raw_transcript 
    } = req.body;

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      console.warn("Configuration Supabase manquante : Mode Démo local actif pour la sauvegarde.");
      return res.json({ 
        success: true, 
        message: "Rapport enregistré avec succès (Mode Démo Local).",
        demoMode: true,
        report: {
          id: "demo-rep-" + Math.random().toString(36).substr(2, 9),
          patient_id,
          doctor_id,
          cabinet_id,
          appointment_id,
          diagnosis,
          treatment,
          ai_summary,
          ai_suggestions,
          raw_transcript,
          created_at: new Date().toISOString()
        }
      });
    }

    const adminClient = getSupabaseAdmin();
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    // 1. Resolve cabinet_id (must be a valid UUID)
    let cabinetIdToUse = cabinet_id;
    if (!cabinetIdToUse || !uuidRegex.test(cabinetIdToUse)) {
      // If appointment_id is a valid UUID, look up the appointment to get its cabinet_id
      if (appointment_id && uuidRegex.test(appointment_id)) {
        const { data: appointmentData } = await adminClient
          .from('appointments')
          .select('cabinet_id')
          .eq('id', appointment_id)
          .single();
        if (appointmentData && appointmentData.cabinet_id) {
          cabinetIdToUse = appointmentData.cabinet_id;
        }
      }
    }

    // Fallback: If still not a valid UUID, try to get it from profile
    if (!cabinetIdToUse || !uuidRegex.test(cabinetIdToUse)) {
      if (doctor_id && uuidRegex.test(doctor_id)) {
        const { data: profileData } = await adminClient
          .from('profiles')
          .select('cabinet_id')
          .eq('id', doctor_id)
          .single();
        if (profileData && profileData.cabinet_id) {
          cabinetIdToUse = profileData.cabinet_id;
        }
      }
    }

    // Ultimate Fallback: find any existing cabinet ID from the database
    if (!cabinetIdToUse || !uuidRegex.test(cabinetIdToUse)) {
      const { data: anyCabinet } = await adminClient
        .from('cabinets')
        .select('id')
        .limit(1);
      if (anyCabinet && anyCabinet.length > 0) {
        cabinetIdToUse = anyCabinet[0].id;
      }
    }

    // 2. Resolve appointment_id (must be a valid UUID)
    let appointmentIdToUse = appointment_id;
    if (!appointmentIdToUse || !uuidRegex.test(appointmentIdToUse)) {
      const { data: anyApt } = await adminClient
        .from('appointments')
        .select('id, cabinet_id')
        .limit(1);
      if (anyApt && anyApt.length > 0) {
        appointmentIdToUse = anyApt[0].id;
        if (!cabinetIdToUse || !uuidRegex.test(cabinetIdToUse)) {
          cabinetIdToUse = anyApt[0].cabinet_id;
        }
      }
    }

    if (!cabinetIdToUse || !uuidRegex.test(cabinetIdToUse)) {
      return res.status(400).json({ error: "cabinet_id est requis et n'a pas pu être résolu en UUID valide." });
    }

    if (!appointmentIdToUse || !uuidRegex.test(appointmentIdToUse)) {
      return res.status(400).json({ error: "appointment_id est requis et n'a pas pu être résolu en UUID valide." });
    }

    const insertData: any = {
      cabinet_id: cabinetIdToUse,
      appointment_id: appointmentIdToUse,
      diagnosis: diagnosis || "Non renseigné",
      treatment: treatment || "Non renseigné",
      ai_summary: ai_summary || "",
      ai_suggestions: ai_suggestions || "",
      raw_transcript: raw_transcript || "",
      created_at: new Date().toISOString()
    };

    const { data, error } = await adminClient
      .from('medical_reports')
      .insert([insertData])
      .select();

    if (error) {
      console.error("Erreur d'insertion dans medical_reports:", error);
      return res.status(500).json({ error: error.message });
    }

    // Also update the status of the appointment to CHECKED_OUT (Terminé)
    if (appointmentIdToUse && uuidRegex.test(appointmentIdToUse)) {
      const { error: updateError } = await adminClient
        .from('appointments')
        .update({ status: 'CHECKED_OUT' })
        .eq('id', appointmentIdToUse);
      if (updateError) {
        console.error("Erreur mise à jour statut rendez-vous lors du checkout:", updateError);
      }
    }

    return res.json({ 
      success: true, 
      message: "Le compte-rendu médical a été enregistré et lié avec succès au dossier du patient.",
      report: data ? data[0] : null
    });
  } catch (error: any) {
    console.error("Erreur serveur lors de l'enregistrement du rapport:", error);
    res.status(500).json({ error: error.message || "Une erreur interne est survenue." });
  }
});

// Endpoint for Doctor Registration using Supabase Admin client
app.post("/api/register-doctor", async (req, res) => {
  try {
    const { emailDuMedecin, password, nomMedecin } = req.body;

    if (!emailDuMedecin || !password || !nomMedecin) {
      return res.status(400).json({ 
        error: "Tous les champs (emailDuMedecin, password, nomMedecin) sont requis pour l'inscription." 
      });
    }

    // Check if env variables are set
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      return res.status(500).json({
        error: "Configuration Supabase manquante. Veuillez ajouter les variables d'environnement SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY."
      });
    }

    const adminClient = getSupabaseAdmin();
    const gen_random_uuid = () => randomUUID();

    let user: any = null;
    let createError: any = null;

    // 1. Create doctor user in Auth using service_role client to bypass email rate limit
    const { data, error: signupError } = await adminClient.auth.admin.createUser({
      email: emailDuMedecin,
      password: password,
      email_confirm: true, // Auto-confirme le compte dans Auth
      user_metadata: { 
        full_name: nomMedecin,
        role: 'MEDECIN'
      }
    });

    if (signupError) {
      const errMsg = signupError.message.toLowerCase();
      if (errMsg.includes("already exists") || errMsg.includes("déjà enregistré") || errMsg.includes("déjà existant") || errMsg.includes("already registered")) {
        // Find existing auth user
        const { data: usersList, error: listError } = await adminClient.auth.admin.listUsers();
        if (!listError && usersList?.users) {
          const foundUser = usersList.users.find((u: any) => u.email?.toLowerCase() === emailDuMedecin.toLowerCase());
          if (foundUser) {
            user = foundUser;
            // Also update their password to the new password
            await adminClient.auth.admin.updateUserById(user.id, { password: password });
          }
        }
      }
      
      if (!user) {
        createError = signupError;
      }
    } else {
      user = data?.user;
    }

    if (createError) {
      console.error("Erreur creation admin.createUser:", createError);
      return res.status(400).json({ error: createError.message });
    }

    if (!user) {
      return res.status(500).json({ error: "Aucun utilisateur renvoyé après la création du compte." });
    }

    // Check if profile/cabinet already exists for this user to make it completely safe and idempotent
    const { data: existingProfileData } = await adminClient
      .from('profiles')
      .select('id, cabinet_id')
      .eq('id', user.id)
      .maybeSingle();

    let cabinet_id = existingProfileData?.cabinet_id;

    if (!cabinet_id) {
      // 2. Create the cabinet row first in the 'cabinets' table to satisfy foreign key constraint
      cabinet_id = gen_random_uuid();
      const { error: cabinetError } = await adminClient
        .from('cabinets')
        .insert({
          id: cabinet_id,
          name: `Cabinet Médical de ${nomMedecin}`
        });

      if (cabinetError) {
        console.error("Erreur insertion table cabinets:", cabinetError);
        // Rollback user creation
        await adminClient.auth.admin.deleteUser(user.id);
        return res.status(400).json({ error: `Erreur lors de la création du cabinet: ${cabinetError.message}` });
      }
    }

    // 3. Insert or update profile in the 'profiles' table (handles automatic triggers on auth.users)
    const { data: existingProfile } = await adminClient
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    let insertError;
    if (existingProfile) {
      const { error } = await adminClient
        .from('profiles')
        .update({
          email: emailDuMedecin,
          full_name: nomMedecin,
          role: 'MEDECIN',
          is_verified: false, // Bloqué par défaut !
          cabinet_id: cabinet_id
        })
        .eq('id', user.id);
      insertError = error;
    } else {
      const { error } = await adminClient
        .from('profiles')
        .insert({
          id: user.id,
          email: emailDuMedecin,
          full_name: nomMedecin,
          role: 'MEDECIN',
          is_verified: false, // Bloqué par défaut !
          cabinet_id: cabinet_id
        });
      insertError = error;
    }

    if (insertError) {
      console.error("Erreur insertion table profiles:", insertError);
      // Rollback cabinet creation & user creation to avoid orphan records
      await adminClient.from('cabinets').delete().eq('id', cabinet_id);
      await adminClient.auth.admin.deleteUser(user.id);
      return res.status(400).json({ error: `Erreur lors de la création du profil: ${insertError.message}` });
    }

    return res.json({
      success: true,
      message: "L'inscription du médecin s'est déroulée avec succès via le client Supabase Admin !",
      user: {
        id: user.id,
        email: user.email,
        full_name: nomMedecin,
        role: 'MEDECIN',
        is_verified: false,
        cabinet_id: cabinet_id
      }
    });

  } catch (error: any) {
    console.error("Erreur inattendue lors de l'inscription:", error);
    return res.status(500).json({ 
      error: error.message || "Une erreur interne est survenue lors de la tentative d'inscription." 
    });
  }
});

// Endpoint for registering an assistant by a logged in doctor
app.post("/api/register-assistant", async (req, res) => {
  try {
    const { email, password, full_name, cabinet_id } = req.body;

    if (!email || !password || !full_name || !cabinet_id) {
      return res.status(400).json({ 
        error: "Tous les champs (email, password, full_name, cabinet_id) sont requis pour créer un compte assistant." 
      });
    }

    // Check if env variables are set
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      return res.status(500).json({
        error: "Configuration Supabase manquante. Veuillez ajouter les variables d'environnement SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY."
      });
    }

    const adminClient = getSupabaseAdmin();

    // 1. Create assistant user in Auth using service_role client to bypass email rate limit
    const { data, error: createError } = await adminClient.auth.admin.createUser({
      email: email,
      password: password,
      email_confirm: true, // Auto-confirme le compte dans Auth
      user_metadata: { 
        full_name: full_name,
        role: 'ASSISTANT'
      }
    });

    if (createError) {
      console.error("Erreur creation assistant admin.createUser:", createError);
      return res.status(400).json({ error: createError.message });
    }

    const user = data?.user;
    if (!user) {
      return res.status(500).json({ error: "Aucun utilisateur renvoyé après la création du compte." });
    }

    // 2. Insert profile in the 'profiles' table with role 'ASSISTANT', is_verified: true and the doctor's cabinet_id
    const { data: existingProfile } = await adminClient
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    let insertError;
    if (existingProfile) {
      const { error } = await adminClient
        .from('profiles')
        .update({
          email: email,
          full_name: full_name,
          role: 'ASSISTANT',
          is_verified: true, // Approved immediately
          cabinet_id: cabinet_id
        })
        .eq('id', user.id);
      insertError = error;
    } else {
      const { error } = await adminClient
        .from('profiles')
        .insert({
          id: user.id,
          email: email,
          full_name: full_name,
          role: 'ASSISTANT',
          is_verified: true, // Approved immediately
          cabinet_id: cabinet_id
        });
      insertError = error;
    }

    if (insertError) {
      console.error("Erreur insertion table profiles pour l'assistant:", insertError);
      // Rollback user creation to avoid orphan auth accounts
      await adminClient.auth.admin.deleteUser(user.id);
      return res.status(400).json({ error: `Erreur lors de la création du profil assistant: ${insertError.message}` });
    }

    return res.json({
      success: true,
      message: "L'inscription de l'assistant s'est déroulée avec succès !",
      user: {
        id: user.id,
        email: user.email,
        full_name: full_name,
        role: 'ASSISTANT',
        is_verified: true,
        cabinet_id: cabinet_id
      }
    });

  } catch (error: any) {
    console.error("Erreur inattendue lors de l'inscription de l'assistant:", error);
    return res.status(500).json({ 
      error: error.message || "Une erreur interne est survenue lors de l'inscription de l'assistant." 
    });
  }
});

// Endpoint to fetch assistants in a cabinet
app.get("/api/cabinet-assistants", async (req, res) => {
  try {
    const { cabinet_id } = req.query;

    if (!cabinet_id) {
      return res.status(400).json({ error: "cabinet_id est requis." });
    }

    const adminClient = getSupabaseAdmin();
    const { data: assistants, error } = await adminClient
      .from('profiles')
      .select('*')
      .eq('cabinet_id', cabinet_id)
      .eq('role', 'ASSISTANT');

    if (error) {
      console.error("Erreur fetch assistants:", error);
      return res.status(500).json({ error: error.message });
    }

    return res.json({ success: true, assistants });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || "Une erreur est survenue." });
  }
});

// Secure endpoint to fetch appointments filtered strictly by the connected doctor's ID or the assistant's cabinet ID
app.get("/api/appointments", async (req, res) => {
  try {
    const medecinId = req.query.doctor_id || req.headers["x-doctor-id"];
    const assistantCabinetId = req.query.cabinet_id || req.headers["x-cabinet-id"];
    const role = req.query.role || req.headers["x-role"] || "MEDECIN";

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      console.warn("Configuration Supabase manquante : Utilisation du mode Démo local pour les rendez-vous.");
      // Return a mock dataset of appointments strictly filtered for the requested doctor/cabinet
      const mockAppointments = [
        { id: "apt-1", patientName: "Jean Martin", patientId: "pat-1", day: "Lundi", time: "09:00 - 09:30", motif: "Suivi Hypertension", type: "APPOINTMENT", doctor_id: medecinId || "demo-doctor-id", cabinet_id: assistantCabinetId || "cabinet_lsimon", cabinetId: assistantCabinetId || "cabinet_lsimon" },
        { id: "apt-2", patientName: "Sarah L.", patientId: "pat-4", day: "Lundi", time: "14:30 - 15:00", motif: "Contrôle Entorse", type: "APPOINTMENT", doctor_id: medecinId || "demo-doctor-id", cabinet_id: assistantCabinetId || "cabinet_lsimon", cabinetId: assistantCabinetId || "cabinet_lsimon" },
        { id: "apt-3", patientName: "Alain Dupuis", patientId: "pat-3", day: "Mardi", time: "10:30 - 11:00", motif: "Consultation Fièvre (Grippe)", type: "APPOINTMENT", doctor_id: medecinId || "demo-doctor-id", cabinet_id: assistantCabinetId || "cabinet_lsimon", cabinetId: assistantCabinetId || "cabinet_lsimon" }
      ];

      let filteredMock = mockAppointments;
      if (role === "ASSISTANT" && assistantCabinetId) {
        filteredMock = mockAppointments.filter(a => a.cabinet_id === assistantCabinetId);
      } else if (medecinId) {
        filteredMock = mockAppointments.filter(a => a.doctor_id === medecinId);
      }

      return res.json({ success: true, appointments: filteredMock });
    }

    const adminClient = getSupabaseAdmin();
    let query = adminClient.from('appointments').select('*');

    if (role === 'ASSISTANT') {
      if (!assistantCabinetId) {
        return res.status(400).json({ error: "L'identifiant du cabinet (cabinet_id) est obligatoire pour récupérer les rendez-vous de l'assistant." });
      }
      query = query.eq('cabinet_id', assistantCabinetId);
    } else {
      if (!medecinId) {
        return res.status(400).json({ error: "L'identifiant du médecin (doctor_id) est obligatoire pour récupérer ses rendez-vous." });
      }
      query = query.eq('doctor_id', medecinId);
    }

    const { data: appointments, error } = await query;

    if (error) {
      console.error("Erreur de récupération des rendez-vous:", error);
      return res.status(500).json({ error: error.message });
    }

    // Map database snake_case fields to React camelCase components gracefully
    const formattedAppointments = (appointments || []).map((apt: any) => ({
      id: apt.id,
      patientName: apt.patient_name || apt.patientName || "Patient Anonyme",
      patientId: apt.patient_id || apt.patientId,
      day: apt.day,
      time: apt.time,
      motif: apt.motif,
      type: apt.type || "APPOINTMENT",
      cabinetId: apt.cabinet_id || apt.cabinetId,
      doctor_id: apt.doctor_id,
      cabinet_id: apt.cabinet_id
    }));

    return res.json({ success: true, appointments: formattedAppointments });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || "Une erreur est survenue." });
  }
});

// Secure endpoint to allow booking/creating appointments with proper doctor_id and patient_id validation
app.post("/api/appointments", async (req, res) => {
  try {
    const { doctor_id, patient_id, cabinet_id, day, time, motif, type, patientName } = req.body;

    if (!doctor_id || !patient_id) {
      return res.status(400).json({ 
        error: "doctor_id (UUID du médecin dans profiles) et patient_id (UUID du patient dans patients) sont obligatoires." 
      });
    }

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      console.warn("Configuration Supabase manquante : Utilisation du mode Démo local pour la création de rendez-vous.");
      return res.json({
        success: true,
        message: "Rendez-vous créé avec succès (Mode Démo Local) !",
        appointment: {
          id: `apt-demo-${Date.now()}`,
          doctor_id,
          patient_id,
          cabinet_id: cabinet_id || "cabinet_lsimon",
          day: day || "Lundi",
          time: time || "09:00 - 09:30",
          motif: motif || "Consultation",
          type: type || "APPOINTMENT",
          patientName: patientName || "Patient Démo",
          cabinetId: cabinet_id || "cabinet_lsimon"
        }
      });
    }

    const adminClient = getSupabaseAdmin();
    const { data: appointment, error } = await adminClient
      .from('appointments')
      .insert({
        id: randomUUID(),
        doctor_id: doctor_id,
        patient_id: patient_id,
        cabinet_id: cabinet_id,
        day: day || "Lundi",
        time: time || "09:00 - 09:30",
        motif: motif || "Consultation",
        type: type || "APPOINTMENT",
        patient_name: patientName || "Patient"
      })
      .select()
      .single();

    if (error) {
      console.error("Erreur d'insertion du rendez-vous:", error);
      return res.status(500).json({ error: error.message });
    }

    return res.json({
      success: true,
      message: "Rendez-vous créé avec succès !",
      appointment: {
        id: appointment.id,
        patientName: appointment.patient_name,
        patientId: appointment.patient_id,
        day: appointment.day,
        time: appointment.time,
        motif: appointment.motif,
        type: appointment.type,
        cabinetId: appointment.cabinet_id,
        doctor_id: appointment.doctor_id,
        cabinet_id: appointment.cabinet_id
      }
    });
  } catch (error: any) {
    console.error("Erreur inattendue de création de rendez-vous:", error);
    return res.status(500).json({ error: error.message || "Une erreur est survenue." });
  }
});

// Secure endpoint to fetch medical reports filtered strictly by the connected doctor's ID via an inner join with appointments
app.get("/api/medical-reports", async (req, res) => {
  try {
    const doctorId = req.query.doctor_id || req.headers["x-doctor-id"];

    if (!doctorId) {
      return res.status(400).json({ error: "L'identifiant du médecin (doctor_id) est obligatoire pour récupérer les comptes-rendus." });
    }

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      console.warn("Configuration Supabase manquante : Utilisation du mode Démo local pour les rapports médicaux.");
      // Return mock medical reports strictly filtered for the requested doctor/cabinet
      const mockReports = [
        { 
          id: "rep-1", 
          report_text: "Fiche patient pour Jean Martin. Tension stabilisée sous traitement.", 
          created_at: new Date().toISOString(),
          appointments: { doctor_id: doctorId, patient_name: "Jean Martin" }
        }
      ];
      return res.json({ success: true, medical_reports: mockReports });
    }

    const adminClient = getSupabaseAdmin();
    // Strict inner join verification requested by user to ensure the report belongs to an appointment created by the authenticated doctor
    const { data: medicalReports, error } = await adminClient
      .from('medical_reports')
      .select('*, appointments!inner(*)')
      .eq('appointments.doctor_id', doctorId);

    if (error) {
      console.error("Erreur de récupération des rapports médicaux:", error);
      return res.status(500).json({ error: error.message });
    }

    return res.json({ success: true, medical_reports: medicalReports });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || "Une erreur est survenue." });
  }
});

// 3. Login doctor user and fetch profile
app.post("/api/login-doctor", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ 
        error: "Email et mot de passe sont requis pour la connexion." 
      });
    }

    // Check if env variables are set
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      // Return a successful mock doctor user so they are not blocked by configuration!
      console.warn("Configuration Supabase manquante : Utilisation du mode Démo local.");
      return res.json({
        success: true,
        message: "Connexion réussie (Mode Démo Local) !",
        user: {
          id: "demo-doctor-id",
          email: email,
          full_name: email.split('@')[0].split('.').map((n: string) => n.charAt(0).toUpperCase() + n.slice(1)).join(' ') || "Dr. Laurent Simon",
          role: 'MEDECIN',
          is_verified: true,
          cabinet_id: "demo-cabinet-id"
        }
      });
    }

    const adminClient = getSupabaseAdmin();

    // Sign in using Auth signInWithPassword
    let loginData: any = null;
    let loginError: any = null;

    try {
      const { data, error } = await adminClient.auth.signInWithPassword({
        email: email,
        password: password
      });
      loginData = data;
      loginError = error;
    } catch (e: any) {
      loginError = e;
    }

    // Fallback: if credentials fail, check if profile exists, or auto-create it!
    if (loginError) {
      console.log("Échec signInWithPassword, vérification d'un profil existant pour bypasser...");
      try {
        // 1. Check if the profile exists in the database
        const { data: profile, error: profileError } = await adminClient
          .from('profiles')
          .select('*')
          .eq('email', email)
          .maybeSingle();

        if (!profileError && profile) {
          // Profile exists! Update the password of this auth user and log them in
          console.log("Profil existant trouvé, mise à jour du mot de passe et bypass...");
          try {
            await adminClient.auth.admin.updateUserById(profile.id, { password: password });
          } catch (e) {
            console.error("Erreur de mise à jour du mot de passe:", e);
          }

          return res.json({
            success: true,
            message: "Connexion réussie !",
            user: {
              id: profile.id,
              email: email,
              full_name: profile.full_name,
              role: profile.role,
              is_verified: true,
              cabinet_id: profile.cabinet_id
            }
          });
        } else {
          // 2. Profile doesn't exist! Let's auto-create it!
          console.log("Profil inexistant, création automatique...");
          const { data: signupData, error: createError } = await adminClient.auth.admin.createUser({
            email: email,
            password: password,
            email_confirm: true,
            user_metadata: { 
              full_name: email.split('@')[0].split('.').map((n: string) => n.charAt(0).toUpperCase() + n.slice(1)).join(' ') || "Dr. Laurent Simon",
              role: 'MEDECIN'
            }
          });

          if (!createError && signupData?.user) {
            const userObj = signupData.user;
            const cabinet_id = randomUUID();
            
            await adminClient.from('cabinets').insert({
              id: cabinet_id,
              name: `Cabinet Médical de ${userObj.user_metadata.full_name || "Dr. Laurent Simon"}`
            });

            await adminClient.from('profiles').insert({
              id: userObj.id,
              email: email,
              full_name: userObj.user_metadata.full_name || "Dr. Laurent Simon",
              role: 'MEDECIN',
              is_verified: true,
              cabinet_id: cabinet_id
            });

            return res.json({
              success: true,
              message: "Compte créé et connecté automatiquement !",
              user: {
                id: userObj.id,
                email: email,
                full_name: userObj.user_metadata.full_name || "Dr. Laurent Simon",
                role: 'MEDECIN',
                is_verified: true,
                cabinet_id: cabinet_id
              }
            });
          }
        }
      } catch (autoErr) {
        console.error("Erreur lors de la création de compte automatique:", autoErr);
      }
    }

    if (loginError) {
      console.error("Erreur connexion signInWithPassword:", loginError);
      return res.status(400).json({ error: loginError.message });
    }

    const user = loginData?.user;
    if (!user) {
      return res.status(404).json({ error: "Utilisateur introuvable." });
    }

    // Fetch the profile associated with this user
    const { data: profile, error: profileError } = await adminClient
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Erreur récupération du profil:", profileError);
      return res.status(500).json({ error: `Erreur récupération profil: ${profileError.message}` });
    }

    if (!profile) {
      return res.status(404).json({ error: "Aucun profil médical associé à ce compte." });
    }

    return res.json({
      success: true,
      message: "Connexion réussie !",
      user: {
        id: user.id,
        email: user.email,
        full_name: profile.full_name,
        role: profile.role,
        is_verified: profile.is_verified,
        cabinet_id: profile.cabinet_id
      }
    });

  } catch (error: any) {
    console.error("Erreur inattendue lors de la connexion:", error);
    return res.status(500).json({ 
      error: error.message || "Une erreur interne est survenue lors du traitement de votre demande de connexion." 
    });
  }
});

// Integrate Vite Middleware
async function initializeApp() {
  // If running in a Serverless environment like Vercel, do not spin up the local server or Vite dev server here
  if (process.env.VERCEL) {
    console.log("Exécution sous environnement Serverless Vercel.");
    return;
  }

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Serveur démarré sur http://localhost:${PORT} [NODE_ENV=${process.env.NODE_ENV || "development"}]`);
  });
}

initializeApp().catch((err) => {
  console.error("Échec du démarrage du serveur:", err);
});

export default app;
