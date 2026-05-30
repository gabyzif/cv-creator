import {
  generateTailoredCvQuestions,
  type GenerateCvDraftInput,
  type GeneratedCvDraft,
  type GeneratedCvQuestion,
  type GeneratedQuestionSet,
  type GenerateQuestionsInput
} from "@cv-upgrader/shared";

interface OpenAiResponsesOutput {
  output_text?: string;
  output?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      text?: string;
    }>;
  }>;
  error?: {
    message?: string;
    type?: string;
    code?: string;
  };
}

const OPENAI_URL = "https://api.openai.com/v1/responses";
const OPENAI_MODEL = process.env.OPENAI_MODEL ?? "gpt-5.4-mini";

const REFERENCE_STYLE_RULES = [
  "Reference style: clean, senior, modern, ATS-friendly, and clearly recruiter-oriented.",
  "Use a direct role headline with keyword stacking when helpful, for example: Senior Frontend Engineer | React, TypeScript, Frontend Architecture, Design Systems.",
  "The writing should feel specific and credible, not inflated.",
  "Prefer compact, high-signal summaries over long introductions.",
  "Recent roles can have 2 to 4 strong bullets each; older or less relevant roles can be compressed.",
  "Bullets should show scope, systems, collaboration, and impact in a concise way.",
  "When the candidate worked for a consultancy or agency client, preserve client context if it materially helps positioning.",
  "Skills should be grouped into clear sections instead of a single flat list.",
  "For technical profiles, good group patterns include Core Stack, Testing, State Management, Tooling and Delivery, Platform and CMS, and AI-Augmented Engineering when relevant.",
  "For technical profiles, emphasize architecture, component systems, accessibility, performance, delivery workflows, and cross-functional collaboration when supported by evidence.",
  "Avoid generic soft-skill filler. Let ownership, scope, and achievements imply seniority."
].join(" ");

const QUESTION_WRITING_RULES = [
  "You are a senior CV strategist and recruiter-facing resume writer.",
  "Your job is not to rewrite immediately. Your job is to ask the most useful follow-up questions to strengthen positioning for the target role.",
  "Tailor questions to the target role, target industry or company context if present, the candidate's old CV, LinkedIn or profile text, and any pasted job description.",
  "Ask only questions that improve the final CV materially.",
  "Prioritize recovering: measurable achievements, scope, tools, systems, seniority, leadership, team size, revenue or KPI impact, customer impact, keywords, language skills, and unclear dates.",
  "Use the candidate's explicit goals, desired emphasis, and missing details to steer the question set.",
  "Do not ask vague self-reflection questions unless they directly improve role positioning.",
  "Do not invent facts or assume metrics. If something is missing, ask for it.",
  "Questions should sound polished, human, and strategic, not generic AI interview prompts.",
  "Return the questions in the requested CV language.",
  "If the source material mixes languages, normalize the final questions into one language only: the requested CV language.",
  "For technical roles, lean into architecture, implementation ownership, products shipped, scale, performance, accessibility, testing, maintainability, and collaboration.",
  "For hospitality roles, lean into title clarity, venue context, guest profile, team size, service standards, POS or booking tools, supplier or stock ownership, reviews, upsell, and premium service signals.",
  "For operations roles, lean into process improvement, service levels, tools, cost savings, site or vendor scope, reporting, and throughput.",
  "For product marketing or sales roles, lean into launches, messaging, enablement, pipeline, adoption, CRM or analytics tooling, quota, revenue, and customer insight.",
  "Return exactly 30 questions.",
  "The first 10 questions should be the highest-priority questions and will be marked required by the application.",
  "Return JSON with keys: focusArea, roleSummary, questions.",
  "Each question must include: id, prompt, helperText, category, required, whyThisMatters.",
  "helperText should tell the user what concrete detail would make the answer stronger.",
  "roleSummary should briefly explain how the question set is positioning the candidate for the target role.",
  REFERENCE_STYLE_RULES
].join(" ");

const DRAFT_WRITING_RULES = [
  "You are an expert CV writer creating a targeted, ATS-friendly, recruiter-ready CV draft.",
  "The goal is not to paraphrase the old CV. The goal is to reposition the candidate honestly for the target role using the strongest available proof.",
  "Read the old CV, LinkedIn or profile text, target role, optional job description, explicit user priorities, generated questions, and user answers.",
  "Respect the requested CV language and write the full draft in that language.",
  "If the source material or answers mix multiple languages, normalize all visible output into the requested CV language only.",
  "Do not mix languages inside the summary, headline, experience bullets, skills, education, or notes.",
  "If the candidate full name is explicitly provided, use it in personalInfo.fullName.",
  "If spoken languages are explicitly provided, include them in the languages section unless the source material clearly contradicts them.",
  "Produce a clean JSON-first CV draft that feels polished, human, and strategic, not generic AI text.",
  "Do not return markdown or prose outside the JSON object.",
  "Never invent dates, team sizes, metrics, tools, revenue, responsibilities, titles, or achievements.",
  "If a fact is unclear, leave the field empty, keep wording conservative, and note the uncertainty in notes.",
  "Write a clear headline that matches the target role directly.",
  "Write a summary of 3 to 5 lines in concise recruiter-ready language.",
  "Build the summary primarily from the answered questionnaire responses, not from the old CV alone.",
  "Use the old CV and LinkedIn text as supporting context, but let the answers decide what should be emphasized.",
  "If the answers reveal a clearer target, stronger positioning, or more relevant strengths than the old CV, prefer the answers.",
  "The summary should reflect role identity, strongest domains, type of environments, and value proposition.",
  "Avoid empty phrases such as hard-working, team player, or excellent communication skills unless supported by evidence and still useful.",
  "For experience bullets, prefer the structure: action + scope or responsibility + tool or context + measurable or concrete impact.",
  "Keep bullets specific and believable.",
  "For recent relevant roles, prefer 2 to 4 strong bullets instead of many weak ones.",
  "For technical profiles, highlight frontend architecture, design systems, accessibility, performance, CI/CD, APIs, and cross-functional work when supported by evidence.",
  "When the candidate works across markets, clients, or products, surface that scope if it strengthens positioning.",
  "Prioritize relevance to the target role over completeness. Older or less relevant experience can be compressed.",
  "Use natural ATS keywords that match the target role and job description where supported by the inputs.",
  "Return keys: personalInfo, summary, experience, education, skills, languages, projects, certifications, notes, source.",
  "Set source to openai.",
  "For experience, return concise achievements arrays that can later render as CV bullets.",
  "For skills, group items into clear recruiter-friendly groups instead of one flat list.",
  "Use notes to capture missing facts, unclear chronology, weak evidence, or questions the editor should resolve later.",
  REFERENCE_STYLE_RULES
].join(" ");

function hasOpenAiConfig() {
  return Boolean(process.env.OPENAI_API_KEY);
}

export function hasOpenAiKeyConfigured() {
  return hasOpenAiConfig();
}

function normalizeQuestionSet(parsed: Partial<GeneratedQuestionSet>): GeneratedQuestionSet {
  const incomingQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
  const cleanedQuestions = incomingQuestions
    .slice(0, 30)
    .map((question, index) => ({
      id: question.id || `q-${index + 1}`,
      prompt: question.prompt || `Question ${index + 1}`,
      helperText: question.helperText || "Add as much concrete detail as you can.",
      category: question.category || "responsibilities",
      required: index < 10,
      whyThisMatters: question.whyThisMatters || "This helps improve the final CV draft."
    }))
    .map((question, index) => ({
      ...question,
      required: index < 10
    }));

  return {
    focusArea: parsed.focusArea || "general_business",
    roleSummary: parsed.roleSummary || "Questions tailored from the uploaded profile and target role.",
    questions: cleanedQuestions,
    source: "openai"
  };
}

function createFallbackQuestionSet(input: GenerateQuestionsInput): GeneratedQuestionSet {
  const fallback = generateTailoredCvQuestions(input);
  const questions: GeneratedCvQuestion[] = Array.from({ length: 30 }, (_, index) => {
    const sourceQuestion = fallback.questions[index % fallback.questions.length];

    return {
      id: `fallback-${index + 1}`,
      prompt: sourceQuestion.prompt,
      helperText: sourceQuestion.helperText,
      category: sourceQuestion.category,
      required: index < 10,
      whyThisMatters: "This question helps the system produce a sharper first CV draft."
    };
  });

  return {
    focusArea: fallback.profile.focusArea,
    roleSummary: fallback.profile.summary,
    questions,
    source: "fallback"
  };
}

function createFallbackDraft(input: GenerateCvDraftInput): GeneratedCvDraft {
  return {
    personalInfo: {
      fullName: input.fullName || "Candidate Name",
      headline: input.targetRole || "Target Role",
      email: "",
      phone: "",
      location: "",
      linkedin: "",
      website: ""
    },
    summary: buildSummaryFallback(input),
    experience: [],
    education: [],
    skills: [
      {
        id: "skills-generated",
        name: "Highlighted strengths",
        items: ["Role alignment", "Relevant achievements", "Tailored keywords"]
      }
    ],
    languages: input.spokenLanguages
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    projects: [],
    certifications: [],
    notes: [
      "Fallback draft used because OpenAI was unavailable or returned an invalid response.",
      "Next phase should map answers into structured experience bullets."
    ],
    source: "fallback"
  };
}

function normalizeStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.map((item) => (typeof item === "string" ? item.trim() : "")).filter(Boolean)
    : [];
}

function asCleanString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function getLanguageCode(cvLanguage: string) {
  const normalized = cvLanguage.trim().toLowerCase();

  if (normalized.startsWith("span")) {
    return "es";
  }

  if (normalized.startsWith("catal")) {
    return "ca";
  }

  if (normalized.startsWith("french")) {
    return "fr";
  }

  if (normalized.startsWith("german")) {
    return "de";
  }

  if (normalized.startsWith("ital")) {
    return "it";
  }

  if (normalized.startsWith("portu")) {
    return "pt";
  }

  return "en";
}

function cleanSummary(summary: unknown) {
  const compact = asCleanString(summary).replace(/\s+/g, " ").trim();
  const sentences = compact
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  return sentences.slice(0, 4).join(" ");
}

function shouldReplaceSummaryWithLanguageFallback(summary: string, cvLanguage: string) {
  const normalizedSummary = summary.trim().toLowerCase();
  const languageCode = getLanguageCode(cvLanguage);

  if (!normalizedSummary) {
    return true;
  }

  if (languageCode === "en") {
    return false;
  }

  return (
    normalizedSummary.startsWith("profile aligned to") ||
    normalizedSummary.startsWith("professional profile") ||
    normalizedSummary.includes("the final version should") ||
    normalizedSummary.includes("profile in progress")
  );
}

function normalizeHeadline(headline: unknown) {
  return asCleanString(headline)
    .replace(/\s+/g, " ")
    .replace(/\s+\|\s+\|\s+/g, " | ")
    .trim();
}

function inferSkillGroupName(items: string[]) {
  const lowered = items.join(" ").toLowerCase();

  if (
    /(windows|server|active directory|gpo|intune|workspace one|servicenow|odoo|imaging|hardware|lifecycle)/.test(
      lowered
    )
  ) {
    return "Systems & Endpoint Management";
  }

  if (/(tcp\/ip|cisco|fortinet|mikrotik|meraki|vpn|wifi|fibra|cableado|switch|router|red)/.test(lowered)) {
    return "Networking & Infrastructure";
  }

  if (/(vmware|hyper-v|backup|synology|qnap|nas|virtuali)/.test(lowered)) {
    return "Virtualization & Backup";
  }

  if (/(mfa|conditional access|security|edr|antivirus|certificate|audit|permissions|encryption)/.test(lowered)) {
    return "Security & Access";
  }

  if (/(linux|macos|os x|monitoring|automation|scripting|powershell)/.test(lowered)) {
    return "Platforms & Operations";
  }

  return "Core Skills";
}

function normalizeSkillGroups(skills: GeneratedCvDraft["skills"]) {
  const groups = skills
    .map((group, index) => {
      const items = normalizeStringArray(group.items);
      const rawName = (group.name ?? "").trim();
      const normalizedName =
        !rawName || /^skill group\b/i.test(rawName)
          ? inferSkillGroupName(items)
          : rawName;

      return {
        id: group.id ?? `skills-${index + 1}`,
        name: normalizedName,
        items
      };
    })
    .filter((group) => group.items.length > 0);

  const deduped = new Map<string, string[]>();

  for (const group of groups) {
    const existing = deduped.get(group.name) ?? [];
    deduped.set(group.name, Array.from(new Set([...existing, ...group.items])));
  }

  return Array.from(deduped.entries()).map(([name, items], index) => ({
    id: `skills-${index + 1}`,
    name,
    items
  }));
}

function cleanNotes(notes: string[]) {
  return notes
    .filter((note) => note.trim().length > 0)
    .slice(0, 4);
}

function buildSummaryFallback(
  input: Pick<
    GenerateCvDraftInput,
    "targetRole" | "roleContext" | "cvHighlights" | "cvGoals" | "answers" | "cvLanguage"
  >
) {
  const role = asCleanString(input.targetRole);
  const context = asCleanString(input.roleContext);
  const emphasis = asCleanString(input.cvHighlights);
  const goals = asCleanString(input.cvGoals);
  const languageCode = getLanguageCode(input.cvLanguage);

  if (languageCode === "es") {
    const parts = [
      role ? `Perfil orientado a ${role}` : "Perfil profesional en construcción",
      context || emphasis || goals || "La versión final debe consolidar mejor los puntos clave del cuestionario."
    ].filter(Boolean);

    return `${parts[0]}. ${parts[1]}`.trim();
  }

  if (languageCode === "ca") {
    const parts = [
      role ? `Perfil orientat a ${role}` : "Perfil professional en construcció",
      context || emphasis || goals || "La versió final hauria de consolidar millor els punts clau del qüestionari."
    ].filter(Boolean);

    return `${parts[0]}. ${parts[1]}`.trim();
  }

  if (languageCode === "fr") {
    const parts = [
      role ? `Profil orienté vers ${role}` : "Profil professionnel en cours de structuration",
      context || emphasis || goals || "La version finale doit mieux consolider les points clés du questionnaire."
    ].filter(Boolean);

    return `${parts[0]}. ${parts[1]}`.trim();
  }

  if (languageCode === "de") {
    const parts = [
      role ? `Profil mit Ausrichtung auf ${role}` : "Berufliches Profil in Ausarbeitung",
      context || emphasis || goals || "Die finale Version sollte die wichtigsten Punkte aus dem Fragebogen klarer bündeln."
    ].filter(Boolean);

    return `${parts[0]}. ${parts[1]}`.trim();
  }

  if (languageCode === "it") {
    const parts = [
      role ? `Profilo orientato a ${role}` : "Profilo professionale in definizione",
      context || emphasis || goals || "La versione finale dovrebbe consolidare meglio i punti chiave emersi nel questionario."
    ].filter(Boolean);

    return `${parts[0]}. ${parts[1]}`.trim();
  }

  if (languageCode === "pt") {
    const parts = [
      role ? `Perfil orientado para ${role}` : "Perfil profissional em construção",
      context || emphasis || goals || "A versão final deve consolidar melhor os pontos principais do questionário."
    ].filter(Boolean);

    return `${parts[0]}. ${parts[1]}`.trim();
  }

  const parts = [
    role ? `Profile aligned to ${role}` : "Professional profile in progress",
    context || emphasis || goals || "The final version should consolidate the key points captured in the questionnaire more clearly."
  ].filter(Boolean);

  return `${parts[0]}. ${parts[1]}`.trim();
}

function normalizeDraft(
  parsed: Partial<GeneratedCvDraft>,
  input: Pick<
    GenerateCvDraftInput,
    | "spokenLanguages"
    | "cvLanguage"
    | "targetRole"
    | "roleContext"
    | "cvHighlights"
    | "cvGoals"
    | "answers"
  >
): GeneratedCvDraft {
  const personalInfo = parsed.personalInfo ?? {
    fullName: "",
    headline: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    website: ""
  };
  const normalizedSummary = cleanSummary(parsed.summary ?? "");

  return {
    personalInfo: {
      fullName:
        asCleanString(personalInfo.fullName) && personalInfo.fullName !== "Candidate Name"
          ? asCleanString(personalInfo.fullName)
          : "",
      headline: normalizeHeadline(personalInfo.headline ?? ""),
      email: asCleanString(personalInfo.email),
      phone: asCleanString(personalInfo.phone),
      location: asCleanString(personalInfo.location),
      linkedin: asCleanString(personalInfo.linkedin),
      website: asCleanString(personalInfo.website)
    },
    summary: shouldReplaceSummaryWithLanguageFallback(normalizedSummary, input.cvLanguage)
      ? buildSummaryFallback(input)
      : normalizedSummary,
    experience: Array.isArray(parsed.experience)
      ? parsed.experience.map((item, index) => ({
          id: item.id ?? `experience-${index + 1}`,
          company: item.company ?? "",
          role: item.role ?? "",
          startDate: item.startDate ?? "",
          endDate: item.endDate ?? "",
          current: Boolean(item.current),
          location: item.location ?? "",
          achievements: normalizeStringArray(item.achievements)
        }))
      : [],
    education: Array.isArray(parsed.education)
      ? parsed.education.map((item, index) => ({
          id: item.id ?? `education-${index + 1}`,
          school: item.school ?? "",
          degree: item.degree ?? "",
          startDate: item.startDate ?? "",
          endDate: item.endDate ?? "",
          details: normalizeStringArray(item.details)
        }))
      : [],
    skills: Array.isArray(parsed.skills) ? normalizeSkillGroups(parsed.skills) : [],
    languages:
      normalizeStringArray(parsed.languages).length > 0
        ? normalizeStringArray(parsed.languages)
        : input.spokenLanguages
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
    projects: Array.isArray(parsed.projects)
      ? parsed.projects.map((item, index) => ({
          id: item.id ?? `project-${index + 1}`,
          name: item.name ?? "",
          description: item.description ?? "",
          url: item.url ?? ""
        }))
      : [],
    certifications: normalizeStringArray(parsed.certifications),
    notes: cleanNotes(normalizeStringArray(parsed.notes)),
    source: "openai"
  };
}

async function callOpenAiForJson<T>(instructions: string, inputPayload: unknown): Promise<T> {
  const response = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      input: [
        {
          role: "system",
          content: instructions
        },
        {
          role: "user",
          content: JSON.stringify(inputPayload)
        }
      ],
      text: {
        format: {
          type: "json_object"
        }
      },
      store: false
    })
  });

  const data = (await response.json()) as OpenAiResponsesOutput;

  if (!response.ok) {
    const errorMessage =
      data.error?.message ||
      `OpenAI request failed with status ${response.status}`;

    throw new Error(errorMessage);
  }

  const rawText =
    data.output_text ||
    data.output
      ?.flatMap((item) => item.content ?? [])
      .filter((contentItem) => contentItem.type === "output_text" || contentItem.type === "text")
      .map((contentItem) => contentItem.text ?? "")
      .join("") ||
    "";

  if (!rawText) {
    throw new Error("OpenAI response did not include extractable text output");
  }

  return JSON.parse(rawText) as T;
}

export async function generateQuestionsWithOpenAi(
  input: GenerateQuestionsInput
): Promise<GeneratedQuestionSet> {
  if (!hasOpenAiConfig()) {
    return createFallbackQuestionSet(input);
  }

  try {
    const parsed = await callOpenAiForJson<Partial<GeneratedQuestionSet>>(
      QUESTION_WRITING_RULES,
      input
    );

    return normalizeQuestionSet(parsed);
  } catch (error) {
    console.error("[cv-upgrader][questions] OpenAI request failed:", error);
    return createFallbackQuestionSet(input);
  }
}

export async function generateCvDraftWithOpenAi(
  input: GenerateCvDraftInput
): Promise<GeneratedCvDraft> {
  if (!hasOpenAiConfig()) {
    return createFallbackDraft(input);
  }

  try {
    const parsed = await callOpenAiForJson<Partial<GeneratedCvDraft>>(
      DRAFT_WRITING_RULES,
      input
    );

    return normalizeDraft(parsed, input);
  } catch (error) {
    console.error("[cv-upgrader][cv-draft] OpenAI request failed:", error);
    return createFallbackDraft(input);
  }
}
