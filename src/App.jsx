import { useState, useCallback } from "react";

const CV_CONTENT = `ADRIEN NEYRON — DÉVELOPPEUR WEB & INTÉGRATEUR D'APPLICATIONS MÉTIERS

EXPÉRIENCES:
- Développeur Front-End, Direction Générale des Finances Publiques (2023-2025)
  Vue.js 3, TypeScript, FastAPI, PostgreSQL, GitLab CI/CD
  Réduction de 50% du temps de traitement sur outil métier stratégique
- Développeur Web Projets Clients (2021-2023): JS, TypeScript, Node.js, API, workflows
- Responsable d'Activités UCPA (2011-2021): management 25 personnes, 500+ collaborateurs formés

COMPÉTENCES: Vue.js 3, JavaScript, TypeScript, Node.js, FastAPI, PostgreSQL, MongoDB,
Tailwind, Git, GitLab CI/CD, Agile/Scrum, Prompt engineering, automatisation IA

FORMATION: Concepteur-Développeur Applications Web & Mobile RNCP Niv.6 (2023), Master STAPS (2009)
LANGUES: Français natif, Anglais C1`;

const LM_TEMPLATE = `Je suis un développeur web spécialisé Vue.js/TypeScript avec une forte appétence pour l'automatisation IA.
Après 10 ans de management à l'UCPA, j'ai choisi le développement applicatif.
Titulaire d'un RNCP Niveau 6, j'ai contribué à la refonte d'un outil métier à la DGFiP (Vue.js, TypeScript, FastAPI, PostgreSQL).
Habitué aux environnements Agile, autonome et force de proposition, j'apprécie les contextes où les décisions sont collectives.`;

const SCORE_COLORS = {
  high: { bg: "#EAF3DE", text: "#3B6D11", border: "#639922" },
  mid:  { bg: "#FAEEDA", text: "#854F0B", border: "#BA7517" },
  low:  { bg: "#FCEBEB", text: "#A32D2D", border: "#E24B4A" },
};

function getScoreStyle(score) {
  if (score >= 7) return SCORE_COLORS.high;
  if (score >= 5) return SCORE_COLORS.mid;
  return SCORE_COLORS.low;
}

function ScoreBadge({ score }) {
  const s = getScoreStyle(score);
  return (
    <span style={{
      background: s.bg, color: s.text, border: `1px solid ${s.border}`,
      borderRadius: 6, padding: "2px 10px", fontWeight: 500, fontSize: 13
    }}>
      {score}/10
    </span>
  );
}

function Spinner() {
  return (
    <span style={{ display: "inline-block", width: 16, height: 16, border: "2px solid currentColor",
      borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
  );
}

const SAMPLE_JOBS = [
  {
    id: 1, title: "Développeur Front-End Vue.js", company: "Startup SaaS B2B",
    location: "Lyon (remote 3j/sem)", source: "WTTJ",
    description: `Nous cherchons un développeur Vue.js 3 / TypeScript expérimenté pour rejoindre notre équipe produit.
Stack : Vue.js 3, TypeScript, Vite, Pinia, Tailwind CSS, FastAPI (Python), PostgreSQL.
Environnement Agile, revue de code systématique, CI/CD GitLab.
Vous participez à la conception des fonctionnalités, rédigez les specs techniques et implémentez en autonomie.
CDI, Lyon 7, 45-55K selon profil.`
  },
  {
    id: 2, title: "Ingénieur Full-Stack JS", company: "ESN grande taille",
    location: "Paris (full présentiel)", source: "Indeed",
    description: `Mission en régie chez client grand compte bancaire.
React, Angular ou Vue.js selon les projets. Java Spring Boot côté back.
Profil Bac+5 exigé, 3 ans min sur React ou Angular. Habilitation secret défense requise.
TJM 450-500€. Démarrage immédiat.`
  },
  {
    id: 3, title: "Développeur Vue.js / Automatisation", company: "HelloCSE",
    location: "Lyon (hybride)", source: "LinkedIn",
    description: `HelloCSE développe une plateforme SaaS pour les CSE (comités sociaux économiques).
Stack Vue.js 3, TypeScript, Node.js, PostgreSQL. Principes DDD, tests, CI/CD.
Nous cherchons quelqu'un qui aime comprendre les besoins métier et proposer des solutions pragmatiques.
CDI, 42-50K, équipe de 8 développeurs, décisions techniques collectives.`
  },
];

const STATUS_OPTIONS = ["À traiter", "LM générée", "Approuvée", "Envoyée", "Relance", "Refus"];
const STATUS_COLORS = {
  "À traiter":   { bg: "#E6F1FB", color: "#185FA5" },
  "LM générée":  { bg: "#EAF3DE", color: "#3B6D11" },
  "Approuvée":   { bg: "#E1F5EE", color: "#0F6E56" },
  "Envoyée":     { bg: "#FAEEDA", color: "#854F0B" },
  "Relance":     { bg: "#EEEDFE", color: "#534AB7" },
  "Refus":       { bg: "#FCEBEB", color: "#A32D2D" },
};

export default function App() {
  const [jobs, setJobs] = useState(SAMPLE_JOBS.map(j => ({
    ...j, score: null, scoreReason: null, lm: null,
    status: "À traiter", loading: false, lmLoading: false
  })));
  const [activeTab, setActiveTab] = useState("pipeline");
  const [selectedJob, setSelectedJob] = useState(null);
  const [pasteText, setPasteText] = useState("");
  const [adding, setAdding] = useState(false);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [emailPreview, setEmailPreview] = useState(null);

  const callClaude = useCallback(async (prompt, system) => {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        system: system || "Tu es un expert en recrutement et développement web.",
        messages: [{ role: "user", content: prompt }]
      })
    });
    const data = await res.json();
    return data.content?.[0]?.text || "";
  }, []);

  const scoreJob = useCallback(async (jobId) => {
    setJobs(prev => prev.map(j => j.id === jobId ? { ...j, loading: true } : j));
    const job = jobs.find(j => j.id === jobId);
    try {
      const prompt = `Tu es un expert en recrutement tech. Évalue la compatibilité entre ce candidat et cette offre.

PROFIL CANDIDAT:
${CV_CONTENT}

OFFRE:
Titre: ${job.title}
Entreprise: ${job.company}
Lieu: ${job.location}
Description: ${job.description}

Réponds UNIQUEMENT en JSON valide, sans markdown, sans backticks:
{"score": 8, "raison": "Explication courte en 2 phrases max", "points_forts": ["point 1", "point 2"], "points_faibles": ["point 1"]}`;

      const raw = await callClaude(prompt, "Tu es un expert recrutement. Réponds uniquement en JSON valide, sans backtick ni markdown.");
      const cleaned = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      setJobs(prev => prev.map(j => j.id === jobId ? {
        ...j, loading: false,
        score: parsed.score,
        scoreReason: parsed.raison,
        pointsForts: parsed.points_forts || [],
        pointsFaibles: parsed.points_faibles || [],
      } : j));
    } catch {
      setJobs(prev => prev.map(j => j.id === jobId ? { ...j, loading: false, score: 0, scoreReason: "Erreur d'analyse" } : j));
    }
  }, [jobs, callClaude]);

  const scoreAll = useCallback(async () => {
    setGlobalLoading(true);
    for (const job of jobs) {
      if (job.score === null) await scoreJob(job.id);
    }
    setGlobalLoading(false);
  }, [jobs, scoreJob]);

  const generateLM = useCallback(async (jobId) => {
    setJobs(prev => prev.map(j => j.id === jobId ? { ...j, lmLoading: true } : j));
    const job = jobs.find(j => j.id === jobId);
    try {
      const prompt = `Génère une lettre de motivation professionnelle pour ce développeur.

PROFIL:
${CV_CONTENT}

MODÈLE DE STYLE (inspire-toi du ton, pas du contenu mot pour mot):
${LM_TEMPLATE}

OFFRE CIBLE:
Titre: ${job.title}
Entreprise: ${job.company}
Lieu: ${job.location}
Description: ${job.description}

Consignes:
- 3 paragraphes max, ton professionnel mais direct
- Cite spécifiquement l'entreprise et ses produits/contexte
- Mets en avant Vue.js 3, TypeScript, et l'expérience DGFiP
- Mentionne l'expérience en management comme atout de compréhension métier
- Commence par "Madame, Monsieur,"
- Termine par formule de politesse classique
- N'invente PAS de données non présentes dans le profil`;

      const lm = await callClaude(prompt, "Tu es expert en rédaction de lettres de motivation pour développeurs web. Écris en français, ton direct et professionnel.");
      setJobs(prev => prev.map(j => j.id === jobId ? {
        ...j, lmLoading: false, lm, status: "LM générée"
      } : j));
    } catch {
      setJobs(prev => prev.map(j => j.id === jobId ? { ...j, lmLoading: false } : j));
    }
  }, [jobs, callClaude]);

  const addJobFromPaste = useCallback(async () => {
    if (!pasteText.trim()) return;
    setAdding(true);
    try {
      const prompt = `Extrais les infos de cette offre d'emploi en JSON. Réponds uniquement en JSON valide sans markdown:
{"title": "...", "company": "...", "location": "...", "source": "Manuel", "description": "..."}

TEXTE DE L'OFFRE:
${pasteText}`;
      const raw = await callClaude(prompt, "Extrais uniquement les infos demandées en JSON valide sans backtick.");
      const cleaned = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      const newJob = { ...parsed, id: Date.now(), score: null, scoreReason: null, lm: null, status: "À traiter", loading: false, lmLoading: false };
      setJobs(prev => [...prev, newJob]);
      setPasteText("");
    } catch {
      alert("Impossible de parser l'offre. Vérifiez le texte.");
    }
    setAdding(false);
  }, [pasteText, callClaude]);

  const previewEmail = useCallback((job) => {
    if (!job.lm) return;
    setEmailPreview({
      to: `recrutement@${job.company.toLowerCase().replace(/\s+/g, "")}.com`,
      subject: `Candidature ${job.title} – Adrien Neyron`,
      body: job.lm,
      job
    });
  }, []);

  const updateStatus = (jobId, status) => {
    setJobs(prev => prev.map(j => j.id === jobId ? { ...j, status } : j));
  };

  const sortedJobs = [...jobs].sort((a, b) => (b.score || 0) - (a.score || 0));

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 900, margin: "0 auto", padding: "0 0 60px" }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .job-card { animation: fadeIn 0.3s ease; }
        .tab-btn { border: none; background: none; cursor: pointer; padding: 8px 16px; font-size: 14px; border-bottom: 2px solid transparent; color: #888; transition: all 0.15s; }
        .tab-btn.active { border-bottom-color: #185FA5; color: #185FA5; font-weight: 500; }
        .btn-primary { background: #185FA5; color: white; border: none; border-radius: 6px; padding: "8px 16px"; cursor: pointer; font-size: 13px; font-weight: 500; display: inline-flex; align-items: center; gap: 6px; }
        .btn-ghost { background: transparent; border: 1px solid #d3d1c7; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 13px; color: #444; display: inline-flex; align-items: center; gap: 5px; }
        .btn-ghost:hover { background: #f1efe8; }
        textarea { width: 100%; border: 1px solid #d3d1c7; border-radius: 8px; padding: 10px 12px; font-size: 13px; font-family: inherit; resize: vertical; box-sizing: border-box; }
        select { border: 1px solid #d3d1c7; border-radius: 5px; padding: 4px 8px; font-size: 12px; }
      `}</style>

      {/* Header */}
      <div style={{ background: "#042C53", color: "white", padding: "20px 24px", borderRadius: "0 0 12px 12px", marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>🎯 Job Search AI</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13, opacity: 0.7 }}>Adrien Neyron · Vue.js / TypeScript / Automatisation</p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ background: "rgba(255,255,255,0.15)", borderRadius: 6, padding: "4px 10px", fontSize: 12 }}>
              {jobs.filter(j => j.score !== null).length}/{jobs.length} scorées
            </span>
            <span style={{ background: "rgba(255,255,255,0.15)", borderRadius: 6, padding: "4px 10px", fontSize: 12 }}>
              {jobs.filter(j => j.status === "Envoyée").length} envoyées
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ borderBottom: "1px solid #e5e3dc", marginBottom: 20, paddingLeft: 8 }}>
        {[["pipeline", "📋 Pipeline"], ["add", "➕ Ajouter une offre"], ["stats", "📊 Stats"]].map(([id, label]) => (
          <button key={id} className={`tab-btn ${activeTab === id ? "active" : ""}`} onClick={() => setActiveTab(id)}>{label}</button>
        ))}
      </div>

      {/* TAB: Pipeline */}
      {activeTab === "pipeline" && (
        <div style={{ padding: "0 8px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <p style={{ margin: 0, fontSize: 14, color: "#666" }}>{jobs.length} offres · Triées par score de pertinence</p>
            <button className="btn-primary" onClick={scoreAll} disabled={globalLoading}
              style={{ background: "#185FA5", color: "white", border: "none", borderRadius: 6, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 6 }}>
              {globalLoading ? <Spinner /> : "⚡"} Scorer toutes les offres
            </button>
          </div>

          {sortedJobs.map(job => {
            const sc = getScoreStyle(job.score || 0);
            const stColor = STATUS_COLORS[job.status] || {};
            return (
              <div key={job.id} className="job-card" style={{
                border: "1px solid #d3d1c7", borderRadius: 10, marginBottom: 12,
                background: "white", overflow: "hidden"
              }}>
                <div style={{ padding: "14px 16px", borderBottom: job.score !== null ? "1px solid #f1efe8" : "none" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: 15, fontWeight: 600 }}>{job.title}</span>
                        {job.score !== null && <ScoreBadge score={job.score} />}
                        <span style={{ fontSize: 11, background: stColor.bg, color: stColor.color, borderRadius: 5, padding: "2px 8px", fontWeight: 500 }}>
                          {job.status}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, color: "#666" }}>
                        {job.company} · {job.location} · <span style={{ color: "#185FA5" }}>{job.source}</span>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                      <button className="btn-ghost" onClick={() => scoreJob(job.id)} disabled={job.loading}>
                        {job.loading ? <Spinner /> : "🔍"} {job.score !== null ? "Re-scorer" : "Scorer"}
                      </button>
                      {job.score >= 6 && (
                        <button className="btn-ghost" onClick={() => generateLM(job.id)} disabled={job.lmLoading}>
                          {job.lmLoading ? <Spinner /> : "✍️"} {job.lm ? "Régénérer LM" : "Générer LM"}
                        </button>
                      )}
                      {job.lm && (
                        <button className="btn-ghost" style={{ borderColor: "#185FA5", color: "#185FA5" }} onClick={() => previewEmail(job)}>
                          📧 Email
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {job.score !== null && (
                  <div style={{ padding: "10px 16px", background: "#fafaf8", fontSize: 13 }}>
                    <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
                      <div style={{ flex: 1 }}>
                        <span style={{ color: "#666" }}>Analyse : </span>{job.scoreReason}
                      </div>
                      {job.pointsForts?.length > 0 && (
                        <div style={{ flexShrink: 0 }}>
                          {job.pointsForts.map((p, i) => (
                            <span key={i} style={{ display: "inline-block", background: "#EAF3DE", color: "#3B6D11", borderRadius: 4, padding: "1px 7px", fontSize: 11, marginRight: 4 }}>✓ {p}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 12, color: "#888" }}>Statut :</span>
                      <select value={job.status} onChange={e => updateStatus(job.id, e.target.value)}>
                        {STATUS_OPTIONS.map(s => <option key={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                )}

                {job.lm && (
                  <div style={{ padding: "10px 16px", borderTop: "1px solid #f1efe8" }}>
                    <div style={{ fontSize: 12, color: "#888", marginBottom: 6 }}>Lettre de motivation générée :</div>
                    <div style={{ fontSize: 12, color: "#333", lineHeight: 1.7, whiteSpace: "pre-wrap",
                      maxHeight: selectedJob === job.id ? "none" : 80,
                      overflow: selectedJob === job.id ? "visible" : "hidden",
                      background: "#f8f8f6", borderRadius: 6, padding: "8px 12px" }}>
                      {job.lm}
                    </div>
                    <button style={{ marginTop: 4, background: "none", border: "none", cursor: "pointer", fontSize: 12, color: "#185FA5" }}
                      onClick={() => setSelectedJob(selectedJob === job.id ? null : job.id)}>
                      {selectedJob === job.id ? "▲ Réduire" : "▼ Lire en entier"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB: Ajouter */}
      {activeTab === "add" && (
        <div style={{ padding: "0 8px", maxWidth: 680 }}>
          <h3 style={{ marginTop: 0, fontSize: 16 }}>Coller une offre d'emploi</h3>
          <p style={{ fontSize: 13, color: "#666" }}>
            Copie le texte complet d'une offre depuis Indeed, LinkedIn ou WTTJ et colle-le ci-dessous.
            Claude va l'analyser et l'ajouter au pipeline automatiquement.
          </p>
          <textarea rows={10} value={pasteText} onChange={e => setPasteText(e.target.value)}
            placeholder="Colle ici le texte de l'offre d'emploi (titre, entreprise, description, lieu…)" />
          <div style={{ marginTop: 10 }}>
            <button onClick={addJobFromPaste} disabled={adding || !pasteText.trim()}
              style={{ background: "#185FA5", color: "white", border: "none", borderRadius: 6, padding: "10px 20px", cursor: "pointer", fontSize: 14, fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 8 }}>
              {adding ? <><Spinner /> Analyse en cours…</> : "➕ Ajouter au pipeline"}
            </button>
          </div>
          <div style={{ marginTop: 24, padding: 16, background: "#E6F1FB", borderRadius: 8, fontSize: 13 }}>
            <strong style={{ color: "#185FA5" }}>💡 Prochaine étape : scraping automatique</strong>
            <p style={{ margin: "8px 0 0", color: "#444" }}>
              Un script Claude Code peut scraper automatiquement les offres correspondant à ta recherche
              sur WTTJ et Indeed. Dis-moi <em>"Génère le script de scraping"</em> pour l'étape suivante.
            </p>
          </div>
        </div>
      )}

      {/* TAB: Stats */}
      {activeTab === "stats" && (
        <div style={{ padding: "0 8px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 20 }}>
            {[
              { label: "Offres analysées", value: jobs.filter(j => j.score !== null).length, color: "#185FA5" },
              { label: "Score moyen", value: jobs.filter(j => j.score).length ? Math.round(jobs.filter(j => j.score).reduce((a, b) => a + b.score, 0) / jobs.filter(j => j.score).length * 10) / 10 : "—", color: "#3B6D11" },
              { label: "LM générées", value: jobs.filter(j => j.lm).length, color: "#534AB7" },
            ].map(({ label, value, color }) => (
              <div key={label} style={{ background: "#f8f8f6", borderRadius: 8, padding: "16px", textAlign: "center", border: "1px solid #e5e3dc" }}>
                <div style={{ fontSize: 28, fontWeight: 600, color }}>{value}</div>
                <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>{label}</div>
              </div>
            ))}
          </div>
          <h4 style={{ fontSize: 14, color: "#444", marginBottom: 10 }}>Répartition par statut</h4>
          {STATUS_OPTIONS.map(status => {
            const count = jobs.filter(j => j.status === status).length;
            const pct = Math.round((count / jobs.length) * 100);
            const sc = STATUS_COLORS[status] || {};
            return (
              <div key={status} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                <span style={{ width: 90, fontSize: 12, color: "#666" }}>{status}</span>
                <div style={{ flex: 1, background: "#f1efe8", borderRadius: 4, height: 18, overflow: "hidden" }}>
                  <div style={{ width: `${pct}%`, background: sc.color || "#185FA5", height: "100%", borderRadius: 4, minWidth: count > 0 ? 24 : 0, transition: "width 0.4s" }} />
                </div>
                <span style={{ width: 20, fontSize: 12, color: "#888", textAlign: "right" }}>{count}</span>
              </div>
            );
          })}

          <div style={{ marginTop: 24, padding: 16, background: "#f8f8f6", borderRadius: 8, border: "1px solid #e5e3dc", fontSize: 13 }}>
            <strong>📋 Configuration Make.com</strong>
            <p style={{ margin: "8px 0 4px", color: "#555" }}>Pour connecter ce dashboard à Make, configure ces webhooks :</p>
            <ul style={{ margin: 0, paddingLeft: 16, color: "#555", lineHeight: 2 }}>
              <li><code style={{ background: "#eee", padding: "1px 5px", borderRadius: 3 }}>POST /webhook/new-job</code> → Ajouter une offre via scraper</li>
              <li><code style={{ background: "#eee", padding: "1px 5px", borderRadius: 3 }}>POST /webhook/send-email</code> → Déclencher l'envoi Gmail</li>
              <li><code style={{ background: "#eee", padding: "1px 5px", borderRadius: 3 }}>GET /webhook/status</code> → Sync statuts Airtable</li>
            </ul>
          </div>
        </div>
      )}

      {/* Email Preview Modal */}
      {emailPreview && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}
          onClick={e => e.target === e.currentTarget && setEmailPreview(null)}>
          <div style={{ background: "white", borderRadius: 12, width: "min(700px, 95vw)", maxHeight: "85vh", overflow: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #e5e3dc", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontWeight: 600, fontSize: 15 }}>📧 Aperçu email de candidature</span>
              <button onClick={() => setEmailPreview(null)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "#888" }}>✕</button>
            </div>
            <div style={{ padding: "16px 20px" }}>
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", gap: 8, marginBottom: 6, fontSize: 13 }}>
                  <span style={{ color: "#888", minWidth: 50 }}>À :</span>
                  <span style={{ color: "#185FA5" }}>{emailPreview.to}</span>
                </div>
                <div style={{ display: "flex", gap: 8, marginBottom: 6, fontSize: 13 }}>
                  <span style={{ color: "#888", minWidth: 50 }}>Objet :</span>
                  <span style={{ fontWeight: 500 }}>{emailPreview.subject}</span>
                </div>
                <div style={{ display: "flex", gap: 8, fontSize: 13 }}>
                  <span style={{ color: "#888", minWidth: 50 }}>PJ :</span>
                  <span style={{ background: "#E6F1FB", color: "#185FA5", borderRadius: 4, padding: "2px 8px" }}>
                    📎 2026-Adrien_Neyron-CV.pdf
                  </span>
                </div>
              </div>
              <div style={{ borderTop: "1px solid #e5e3dc", paddingTop: 12, fontSize: 13, lineHeight: 1.8, whiteSpace: "pre-wrap", color: "#333" }}>
                {emailPreview.body}
              </div>
              <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
                <button style={{ background: "#185FA5", color: "white", border: "none", borderRadius: 6, padding: "9px 18px", cursor: "pointer", fontSize: 13, fontWeight: 500 }}
                  onClick={() => {
                    updateStatus(emailPreview.job.id, "Approuvée");
                    setEmailPreview(null);
                  }}>
                  ✅ Approuver pour envoi
                </button>
                <button className="btn-ghost" onClick={() => setEmailPreview(null)}>Fermer</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
