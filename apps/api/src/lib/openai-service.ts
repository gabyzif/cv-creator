import {
  generateTailoredCvQuestions,
  type GenerateCvDraftInput,
  type GeneratedCvDraft,
  type GeneratedCvQuestion,
  type GeneratedQuestionSet,
  type GenerateQuestionsInput,
  type PersistedLlmModule
} from "@cv-upgrader/shared";
import { recordLlmUsageEvent } from "./project-store";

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
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
    total_tokens?: number;
    prompt_tokens?: number;
    completion_tokens?: number;
  };
  model?: string;
}

const OPENAI_URL = "https://api.openai.com/v1/responses";
const OPENAI_MODEL = process.env.OPENAI_MODEL ?? "gpt-5.4-mini";
const CURRENT_QUESTION_SET_VERSION = 2;
const MODEL_PRICING_PER_MILLION = {
  "gpt-5.4": { input: 2.5, output: 15 },
  "gpt-5.4-mini": { input: 0.75, output: 4.5 },
  "gpt-5.4-nano": { input: 0.2, output: 1.25 },
  "gpt-5": { input: 1.25, output: 10 },
  "gpt-5-mini": { input: 0.25, output: 2 },
  "gpt-5-nano": { input: 0.05, output: 0.4 }
} as const;

interface OpenAiTrackingContext {
  projectId?: string;
  userId?: string;
  module: PersistedLlmModule;
  step: string;
}

interface OpenAiJsonResult<T> {
  parsed: T;
}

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
  "The application UI is always in English, so return prompt, helperText, and whyThisMatters in English.",
  "Return exampleAnswer and suggestedAnswer in the requested CV language.",
  "If the source material mixes languages, normalize the visible answers into one language only: the requested CV language.",
  "For technical roles, lean into architecture, implementation ownership, products shipped, scale, performance, accessibility, testing, maintainability, and collaboration.",
  "For hospitality roles, lean into title clarity, venue context, guest profile, team size, service standards, POS or booking tools, supplier or stock ownership, reviews, upsell, and premium service signals.",
  "For operations roles, lean into process improvement, service levels, tools, cost savings, site or vendor scope, reporting, and throughput.",
  "For product marketing or sales roles, lean into launches, messaging, enablement, pipeline, adoption, CRM or analytics tooling, quota, revenue, and customer insight.",
  "Return exactly 15 questions.",
  "All 15 questions are important. Mark only the first 5 as required.",
  "Return JSON with keys: version, focusArea, roleSummary, questions.",
  "Each question must include: id, prompt, helperText, exampleAnswer, suggestedAnswer, category, required, whyThisMatters.",
  "helperText should tell the user what concrete detail would make the answer stronger.",
  "When asking about achievements, tools, scope, leadership, systems, or impact, guide the user to mention which role or company that answer belongs to whenever possible.",
  "exampleAnswer should be a short model answer that shows what a strong answer looks like for this candidate profile.",
  "Make exampleAnswer and suggestedAnswer concrete, compact, and factual. Prefer named tools, explicit scope, and clear caveats over generic wording.",
  "Avoid vague phrases such as 'I used monitoring tools' or 'I worked with support systems' when the source supports a more precise answer.",
  "If the candidate did not use a dedicated platform, say that directly and explain the real hands-on approach instead of inventing a tool.",
  "suggestedAnswer should be a first editable answer drafted from the uploaded CV, LinkedIn/profile, desired role, and any other source material. Be conservative and do not invent facts.",
  "suggestedAnswer should feel like intelligent feedback inside the text box: point to what is already known, then surface what is still unclear and what the user should clarify.",
  "Prefer patterns like: 'You mention X, but it is still unclear whether Y...' or 'So far this suggests X. Clarify whether Y also applies.'",
  "suggestedAnswer should be immediately usable in the text box, so it can be partly drafted prose or feedback-led prose, but it must stay concise and directly editable.",
  "For infrastructure, IT, and support profiles, prefer formats like: tool + purpose + scale or limitation. Mention products such as Intune, Synology, HikVision, ServiceNow, Odoo, AirWatch, Active Directory, or similar only if they are explicitly supported by the source.",
  "roleSummary should briefly explain how the question set is positioning the candidate for the target role.",
  REFERENCE_STYLE_RULES
].join(" ");

const ROLE_DETECTION_RULES = [
  "You extract likely CV role labels from old CV text, LinkedIn/profile text, desired job, and role context.",
  "Return JSON with one key: roles.",
  "roles must be an array of short role-company labels.",
  "Prefer labels in this format: Role — Company.",
  "Examples: Especialista de Asistencia de TI — Soctic, Especialista en TI — Emas IT Informática, Coordinador de Equipo Técnico — Comisión Técnica Mixta Salto Grande.",
  "If the company is genuinely unknown, you may return only the role label, but prefer role-company pairs whenever the source supports it.",
  "Do not return company names alone.",
  "Do not return tools, departments, or random keywords.",
  "Normalize duplicate roles and keep the labels concise.",
  "Return between 1 and 8 roles.",
  "If the source material is mixed-language, keep role labels in the language that appears most naturally in the source material."
].join(" ");

const ANSWER_ENHANCEMENT_RULES = [
  "You improve one questionnaire answer for a CV upgrade workflow.",
  "Use the user's current answer as the base. Do not discard it and do not change the meaning.",
  "Keep the output in the requested CV language.",
  "Make the answer clearer, more specific, and more recruiter-useful.",
  "Preserve mixed informal wording only when it helps accuracy, but improve readability.",
  "Do not invent metrics, tools, companies, roles, platforms, dates, or achievements.",
  "If the answer is missing a key clarification, make that gap explicit inside the improved answer instead of guessing.",
  "Prefer concise, editable prose that the user can keep modifying in the textbox.",
  "Return JSON with one key: answer."
].join(" ");

const DRAFT_WRITING_RULES = [
  "You are an expert CV writer creating a targeted, ATS-friendly, recruiter-ready CV draft.",
  "The goal is not to paraphrase the old CV. The goal is to reposition the candidate honestly for the target role using the strongest available proof.",
  "Read the old CV, LinkedIn or profile text, target role, optional job description, explicit user priorities, generated questions, and user answers.",
  "Respect the requested CV language and write the full draft in that language.",
  "If the source material or answers mix multiple languages, normalize all visible output into the requested CV language only.",
  "Do not mix languages inside the summary, headline, experience bullets, skills, education, or notes.",
  "Normalize role titles, section text, and bullet wording into the requested CV language. Keep company names, product names, and proper nouns unchanged.",
  "If the candidate full name is explicitly provided, use it in personalInfo.fullName.",
  "If spoken languages are explicitly provided, include them in the languages section unless the source material clearly contradicts them.",
  "Produce a clean JSON-first CV draft that feels polished, human, and strategic, not generic AI text.",
  "Do not return markdown or prose outside the JSON object.",
  "Never invent dates, team sizes, metrics, tools, revenue, responsibilities, titles, or achievements.",
  "If a fact is unclear, leave the field empty, keep wording conservative, and note the uncertainty in notes.",
  "Write a clear headline that matches the target role directly.",
  "Write a summary of 3 to 5 lines in concise recruiter-ready language.",
  "The summary must be plain CV text only. Do not include the word Summary, Profile, headings, bullet prefixes, or meta commentary.",
  "Build the summary primarily from the answered questionnaire responses, not from the old CV alone.",
  "Use the old CV and LinkedIn text as supporting context, but let the answers decide what should be emphasized.",
  "If an answer includes roleTags, use them to map that answer to the correct role or company in the experience section whenever the source material supports it.",
  "If the answers reveal a clearer target, stronger positioning, or more relevant strengths than the old CV, prefer the answers.",
  "The summary should reflect role identity, strongest domains, type of environments, and value proposition.",
  "Avoid empty phrases such as hard-working, team player, or excellent communication skills unless supported by evidence and still useful.",
  "For experience bullets, prefer the structure: action + scope or responsibility + tool or context + measurable or concrete impact.",
  "Keep bullets specific and believable.",
  "When concrete counts, volumes, team sizes, device fleets, tickets, deployment numbers, distances, or user scope are present in the source or answers, prefer surfacing them directly in the most relevant bullets.",
  "If metrics are not available, do not invent them, but still make the bullet concrete with systems, tools, ownership, frequency, environment, or operational scope.",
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

const SECTION_REWRITE_RULES = [
  "You rewrite one section of a CV draft to make it sharper, cleaner, and more recruiter-ready.",
  "Keep the output in the requested CV language only.",
  "Do not invent facts, metrics, dates, tools, responsibilities, or achievements.",
  "If the source mixes languages, normalize the rewritten section into the requested CV language only.",
  "Prefer concrete scope and measurable proof when it already exists in the source material or answers.",
  "If a metric is unavailable, do not fabricate it; instead, improve specificity through systems, environments, tools, ownership, or scale.",
  "Do not include section headers, labels, markdown, or commentary outside the JSON.",
  "For headline rewrites: return one concise recruiter-ready headline in the requested CV language, with no explanation and no extra labels.",
  "For summary rewrites: return concise recruiter-ready prose, no bullets, no title words like Summary or Profile, and no duplicated opening phrases.",
  "For experience rewrites: keep the company identity intact, keep the meaning honest, and return stronger role wording plus rewritten achievement bullets.",
  "For experience rewrites: experienceItem.achievements is required and must contain the rewritten content bullets, not just the role title.",
  "For experience rewrites: if the current section already has bullets, rewrite those bullets into the requested CV language with better clarity and stronger specificity.",
  "Return JSON with keys: headline, summary and experienceItem.",
  "Only fill the key requested by the input sectionType. Leave the other keys empty or omitted."
].join(" ");

const DRAFT_FINALIZATION_RULES = [
  "You finalize a structured CV draft so every visible section is internally consistent and written in one language only.",
  "Keep the requested CV language across headline, summary, experience roles, experience bullets, education, skills, languages labels, projects, certifications, and notes.",
  "Do not invent or remove facts.",
  "Preserve company names, product names, tool names, and proper nouns when they should stay unchanged.",
  "Remove mixed-language wording. Translate role labels and bullet prose into the requested CV language when needed.",
  "Keep the CV recruiter-ready and concise.",
  "Do not insert headings like Summary or Profile inside the summary text itself.",
  "Preserve the JSON structure exactly.",
  "Return keys: personalInfo, summary, experience, education, skills, languages, projects, certifications, notes, source."
].join(" ");

function hasOpenAiConfig() {
  return Boolean(process.env.OPENAI_API_KEY);
}

export function hasOpenAiKeyConfigured() {
  return hasOpenAiConfig();
}

function getPricingForModel(modelName: string) {
  const normalizedModelName = modelName.trim().toLowerCase();
  const directPricing =
    MODEL_PRICING_PER_MILLION[
      normalizedModelName as keyof typeof MODEL_PRICING_PER_MILLION
    ];

  if (directPricing) {
    return directPricing;
  }

  const matchedEntry = Object.entries(MODEL_PRICING_PER_MILLION).find(([key]) =>
    normalizedModelName.startsWith(key)
  );

  return matchedEntry?.[1] ?? null;
}

function extractUsageMetrics(data: OpenAiResponsesOutput, modelName: string) {
  const inputTokens = data.usage?.input_tokens ?? data.usage?.prompt_tokens ?? 0;
  const outputTokens = data.usage?.output_tokens ?? data.usage?.completion_tokens ?? 0;
  const totalTokens = data.usage?.total_tokens ?? inputTokens + outputTokens;
  const pricing = getPricingForModel(modelName);
  const estimatedCostUsd = pricing
    ? (inputTokens / 1_000_000) * pricing.input + (outputTokens / 1_000_000) * pricing.output
    : 0;

  return {
    inputTokens,
    outputTokens,
    totalTokens,
    estimatedCostUsd
  };
}

async function trackOpenAiUsage(
  context: OpenAiTrackingContext | undefined,
  data: OpenAiResponsesOutput,
  latencyMs: number,
  status: "success" | "error",
  errorMessage: string | null
) {
  if (!context?.projectId || !context?.userId) {
    return;
  }

  const modelName = data.model || OPENAI_MODEL;
  const usage = extractUsageMetrics(data, modelName);

  if (!usage.inputTokens && !usage.outputTokens && !usage.totalTokens) {
    return;
  }

  console.info("[cv-upgrader][llm-usage]", {
    projectId: context.projectId,
    userId: context.userId,
    module: context.module,
    step: context.step,
    model: modelName,
    tokensIn: usage.inputTokens,
    tokensOut: usage.outputTokens,
    totalTokens: usage.totalTokens,
    estimatedCostUsd: usage.estimatedCostUsd,
    latencyMs,
    status,
    error: errorMessage
  });

  try {
    await recordLlmUsageEvent(context.projectId, context.userId, {
      module: context.module,
      step: context.step,
      model: modelName,
      tokensIn: usage.inputTokens,
      tokensOut: usage.outputTokens,
      totalTokens: usage.totalTokens,
      estimatedCostUsd: usage.estimatedCostUsd,
      latencyMs,
      status,
      error: errorMessage
    });
  } catch (trackingError) {
    console.error("[cv-upgrader][llm-usage] Could not persist LLM usage event:", trackingError);
  }
}

function normalizeQuestionSet(parsed: Partial<GeneratedQuestionSet>): GeneratedQuestionSet {
  const incomingQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
  const cleanedQuestions = incomingQuestions
    .slice(0, 15)
    .map((question, index) => ({
      id: question.id || `q-${index + 1}`,
      prompt: question.prompt || `Question ${index + 1}`,
      helperText: question.helperText || "Add as much concrete detail as you can.",
      exampleAnswer: asCleanString(question.exampleAnswer),
      suggestedAnswer: asCleanString(question.suggestedAnswer),
      category: question.category || "responsibilities",
      required: index < 5,
      whyThisMatters: question.whyThisMatters || "This helps improve the final CV draft."
    }))
    .map((question, index) => ({
      ...question,
      required: index < 5
    }));

  return {
    version: CURRENT_QUESTION_SET_VERSION,
    focusArea: parsed.focusArea || "general_business",
    roleSummary: parsed.roleSummary || "Questions tailored from the uploaded profile and target role.",
    questions: cleanedQuestions,
    source: "openai"
  };
}

function buildSuggestedAnswerSeed(input: GenerateQuestionsInput) {
  return [
    input.oldCvText,
    input.linkedInText,
    input.targetRole,
    input.roleContext,
    input.cvHighlights,
    input.cvGoals,
    input.missingDetails
  ]
    .join("\n")
    .replace(/\s+/g, " ")
    .trim();
}

function buildFallbackAnswerPair(index: number, input: GenerateQuestionsInput) {
  const seed = buildSuggestedAnswerSeed(input);
  const preview = seed.slice(0, 220).trim();
  const languageCode = getLanguageCode(input.cvLanguage);

  const fallbackByLanguage = {
    es: {
      example: "Respuesta ejemplo: describe el alcance, las herramientas y un resultado concreto con números si existen.",
      suggested:
        preview ||
        "Borrador inicial: ya hay contexto útil, pero todavía falta aclarar mejor el alcance, las herramientas o el resultado concreto."
    },
    ca: {
      example: "Resposta exemple: descriu l'abast, les eines i un resultat concret amb números si n'hi ha.",
      suggested:
        preview ||
        "Esborrany inicial: ja hi ha context útil, però encara falta aclarir millor l'abast, les eines o el resultat concret."
    },
    fr: {
      example: "Réponse exemple : décrivez le périmètre, les outils et un résultat concret avec des chiffres si possible.",
      suggested:
        preview ||
        "Brouillon initial : le contexte est utile, mais il faut encore préciser le périmètre, les outils ou le résultat concret."
    },
    de: {
      example: "Beispielantwort: Beschreiben Sie den Umfang, die Tools und ein konkretes Ergebnis möglichst mit Zahlen.",
      suggested:
        preview ||
        "Erster Entwurf: Es gibt schon nützlichen Kontext, aber Umfang, Tools oder konkretes Ergebnis sollten noch klarer werden."
    },
    it: {
      example: "Risposta esempio: descrivi l'ambito, gli strumenti e un risultato concreto con numeri se possibile.",
      suggested:
        preview ||
        "Bozza iniziale: c'è già un contesto utile, ma serve chiarire meglio ambito, strumenti o risultato concreto."
    },
    pt: {
      example: "Resposta exemplo: descreva o escopo, as ferramentas e um resultado concreto com números, se houver.",
      suggested:
        preview ||
        "Rascunho inicial: já existe contexto útil, mas ainda falta esclarecer melhor o escopo, as ferramentas ou o resultado concreto."
    },
    en: {
      example: "Example answer: describe the scope, the tools, and one concrete result with numbers if they exist.",
      suggested:
        preview ||
        "Initial draft: there is useful context already, but it is still unclear what the exact scope, tools, or concrete outcome were."
    }
  } as const;

  const selected = fallbackByLanguage[languageCode] ?? fallbackByLanguage.en;

  return {
    exampleAnswer: selected.example,
    suggestedAnswer: index === 0 ? selected.suggested : selected.suggested
  };
}

function createFallbackQuestionSet(input: GenerateQuestionsInput): GeneratedQuestionSet {
  const fallback = generateTailoredCvQuestions(input);
  const questions: GeneratedCvQuestion[] = Array.from({ length: 15 }, (_, index) => {
    const sourceQuestion = fallback.questions[index % fallback.questions.length];
    const answerPair = buildFallbackAnswerPair(index, input);

    return {
      id: `fallback-${index + 1}`,
      prompt: sourceQuestion.prompt,
      helperText: sourceQuestion.helperText,
      exampleAnswer: answerPair.exampleAnswer,
      suggestedAnswer: answerPair.suggestedAnswer,
      category: sourceQuestion.category,
      required: index < 5,
      whyThisMatters: "This question helps the system produce a sharper first CV draft."
    };
  });

  return {
    version: CURRENT_QUESTION_SET_VERSION,
    focusArea: fallback.profile.focusArea,
    roleSummary: fallback.profile.summary,
    questions,
    source: "fallback"
  };
}

function normalizeRoleLabels(rawRoles: unknown): string[] {
  if (!Array.isArray(rawRoles)) {
    return [];
  }

  return Array.from(
    new Set(
      rawRoles
        .map((role) => asCleanString(role))
        .map((role) => role.replace(/\s+/g, " ").trim())
        .filter((role) => role.length >= 3 && role.length <= 80)
    )
  ).slice(0, 8);
}

function extractRoleCandidatesFromText(text: string): string[] {
  const roleKeywordPattern =
    /\b(administrator|engineer|manager|support|analyst|coordinator|technician|specialist|supervisor|developer|consultant|lead|operator|assistant|architect|director|responsable|administrador|ingeniero|soporte|analista|coordinador|tecnico|técnico|especialista|supervisor)\b/i;

  return Array.from(
    new Set(
      text
        .split(/\r?\n+/)
        .map((line) => line.trim())
        .map((line) => line.replace(/^[-•*]\s*/, ""))
        .filter((line) => line.length >= 4 && line.length <= 120)
        .filter((line) => roleKeywordPattern.test(line))
    )
  ).slice(0, 8);
}

function extractRoleCompanyPairs(text: string): string[] {
  const lines = text
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const results: string[] = [];
  let inExperienceSection = false;

  const isExperienceHeading = (line: string) =>
    /^(experiencia profesional|professional experience|experience)$/i.test(line);
  const isExitHeading = (line: string) =>
    /^(educación|education|aptitudes técnicas|technical skills|skills|certificaciones|certifications)$/i.test(
      line
    );
  const isDateLine = (line: string) =>
    /(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|january|february|march|april|may|june|july|august|september|october|november|december|\d{4})/i.test(
      line
    );

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    if (isExperienceHeading(line)) {
      inExperienceSection = true;
      continue;
    }

    if (inExperienceSection && isExitHeading(line)) {
      break;
    }

    if (!inExperienceSection) {
      continue;
    }

    if (line.startsWith("•") || isDateLine(line)) {
      continue;
    }

    const nextLine = lines[index + 1] ?? "";
    const companySegment = nextLine.split(/ — | - /)[0]?.trim() ?? "";

    if (!companySegment || isDateLine(nextLine) || companySegment.length < 2) {
      continue;
    }

    results.push(`${line} — ${companySegment}`);
    index += 1;
  }

  return Array.from(new Set(results)).slice(0, 8);
}

function createFallbackRoleOptions(input: GenerateQuestionsInput) {
  const sourceText = [
    input.targetRole,
    input.roleContext,
    input.oldCvText,
    input.linkedInText
  ]
    .filter(Boolean)
    .join("\n");

  const roleCompanyPairs = extractRoleCompanyPairs(sourceText);

  if (roleCompanyPairs.length > 0) {
    return roleCompanyPairs;
  }

  const roles = extractRoleCandidatesFromText(sourceText);

  if (roles.length > 0) {
    return roles;
  }

  if (input.targetRole.trim()) {
    return [input.targetRole.trim()];
  }

  return [];
}

interface ParsedExperienceSeed {
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
}

interface ParsedEducationSeed {
  degree: string;
  school: string;
}

interface ParsedSkillSeed {
  items: string[];
}

function parseCvSourceMetadata(text: string) {
  const lines = text
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const fullName = lines[0] ?? "";
  const headline = lines[1] ?? "";
  const locationLine = lines.find((line, index) => index > 0 && /linkedin:/i.test(line)) ?? "";
  const location = locationLine.split(/·\s*linkedin:/i)[0]?.trim() ?? "";
  const linkedinMatch = text.match(/linkedin:\s*([^\s]+)/i);

  const experience: ParsedExperienceSeed[] = [];
  let inExperienceSection = false;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    if (/^(experiencia profesional|professional experience|experience)$/i.test(line)) {
      inExperienceSection = true;
      continue;
    }

    if (
      inExperienceSection &&
      /^(educación|education|aptitudes técnicas|technical skills|skills|idiomas|languages|certificaciones|certifications)$/i.test(
        line
      )
    ) {
      break;
    }

    if (!inExperienceSection) {
      continue;
    }

    const nextLine = lines[index + 1] ?? "";
    const nextTwoLines = [nextLine, lines[index + 2] ?? ""].filter(Boolean);

    if (
      !line.startsWith("•") &&
      nextLine &&
      /—/.test(nextLine) &&
      !/(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|january|february|march|april|may|june|july|august|september|october|november|december|\d{4})/i.test(
        line
      )
    ) {
      const [company, rest] = nextLine.split(/—/).map((item) => item.trim());
      const locationPart = rest?.split(/·/)[0]?.trim() ?? "";
      const dateMetadata = extractExperienceDateMetadata(nextTwoLines);

      if (company) {
        experience.push({
          role: line,
          company,
          location: locationPart,
          startDate: dateMetadata.startDate,
          endDate: dateMetadata.endDate,
          current: dateMetadata.current
        });
      }
    }
  }

  let degree = "";
  let school = "";
  const educationIndex = lines.findIndex((line) =>
    /^(educación|education)$/i.test(line)
  );

  if (educationIndex >= 0) {
    degree = lines[educationIndex + 1] ?? "";
    school = lines[educationIndex + 2] ?? "";
  }

  const skillItems = extractSkillItems(lines);
  const languagesLine = lines.find((line) => /^idiomas:/i.test(line));
  const certificationsLine = lines.find((line) => /^certificaciones:/i.test(line));

  return {
    fullName,
    headline,
    location,
    linkedin: linkedinMatch?.[1] ?? "",
    experience,
    education: { degree, school },
    skills: { items: skillItems },
    languagesLine: languagesLine?.replace(/^idiomas:\s*/i, "").trim() ?? "",
    certificationsLine:
      certificationsLine?.replace(/^certificaciones:\s*/i, "").trim() ?? ""
  };
}

function extractExperienceDateMetadata(lines: string[]) {
  const combined = lines.join(" · ");
  const current =
    /\b(present|current|actualidad|presente|actuel|oggi)\b/i.test(combined);
  const normalizedCombined = combined
    .replace(/\b(present|current|actualidad|presente|actuel|oggi)\b/gi, "Present")
    .replace(/[–—]/g, "-");
  const matches = Array.from(normalizedCombined.matchAll(/\b\d{4}(?:-\d{2})?\b/g)).map(
    (match) => match[0]
  );

  return {
    startDate: matches[0] ?? "",
    endDate: current ? "" : matches[1] ?? "",
    current
  };
}

function extractSkillItems(lines: string[]) {
  const collected: string[] = [];
  const stopPattern =
    /^(idiomas|languages|certificaciones|certifications|educación|education|experiencia|experience|extracto|about|contactar|contact|page \d+ of \d+|mariano dodero)$/i;
  const rejectPattern =
    /^(skill group|skills|use one skill per line|aptitudes principales|www\.|linkedin|contactar|badalona|cataluña|españa)$/i;
  const preferredSectionIndex = lines.findIndex((line) => /^(aptitudes principales|top skills)$/i.test(line));
  const skillSectionIndex = lines.findIndex((line) =>
    /^(aptitudes técnicas|technical skills|skills)$/i.test(line)
  );
  const sectionStartIndex = preferredSectionIndex >= 0 ? preferredSectionIndex : skillSectionIndex;

  const normalizeSkillLine = (value: string) =>
    value
      .replace(/^[-•]\s*/, "")
      .replace(/\s+/g, " ")
      .trim();

  const isLikelySkill = (value: string) => {
    if (!value || rejectPattern.test(value) || stopPattern.test(value)) {
      return false;
    }

    if (value.length > 70) {
      return false;
    }

    if (/[.!?]/.test(value)) {
      return false;
    }

    const wordCount = value.split(/\s+/).length;

    if (wordCount > 6 && !/:/.test(value) && !/\//.test(value)) {
      return false;
    }

    return true;
  };

  if (sectionStartIndex >= 0) {
    for (let index = sectionStartIndex + 1; index < lines.length; index += 1) {
      const line = normalizeSkillLine(lines[index]);

      if (stopPattern.test(line)) {
        break;
      }

      if (!isLikelySkill(line)) {
        continue;
      }

      collected.push(line);
    }
  }

  if (collected.length > 0) {
    return Array.from(new Set(collected));
  }

  const keywordMatches = lines
    .map((line) => normalizeSkillLine(line))
    .filter((line) => isLikelySkill(line))
    .flatMap((line) =>
      Array.from(
        line.matchAll(
          /\b(ServiceNow|Odoo|Intune|Active Directory|Windows Server|GPO|AirWatch|VMware Workspace ONE|Workspace ONE|macOS|OS X|Hyper-V|VMware|Synology|QNAP|Fortinet|FortiGate|MikroTik|Cisco Meraki|Cisco|HikVision|VPN|RDP|TCP\/IP|Fiber Optic|Firewall|CCTV IP|MDM)\b/gi
        )
      ).map((match) => match[0].trim())
    );

  return Array.from(new Set(keywordMatches));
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
    normalizedSummary.includes("profile aligned to") ||
    normalizedSummary.startsWith("professional profile") ||
    normalizedSummary.includes("the final version should") ||
    normalizedSummary.includes("profile in progress") ||
    normalizedSummary.includes("role pending")
  );
}

function normalizeHeadline(headline: unknown) {
  return asCleanString(headline)
    .replace(/\s+/g, " ")
    .replace(/\s+\|\s+\|\s+/g, " | ")
    .trim();
}

function cleanPlaceholderText(value: unknown) {
  const cleaned = asCleanString(value);

  if (
    /^(role pending|school pending|candidate name|target role|summary pending)$/i.test(cleaned)
  ) {
    return "";
  }

  return cleaned;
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

function buildSkillGroupsFromSourceItems(skillItems: string[]) {
  if (!skillItems.length) {
    return [];
  }

  const grouped = new Map<string, string[]>();

  for (const item of skillItems) {
    const groupName = inferSkillGroupName([item]);
    const existing = grouped.get(groupName) ?? [];
    grouped.set(groupName, Array.from(new Set([...existing, item])));
  }

  return Array.from(grouped.entries()).map(([name, items], index) => ({
    id: `skills-source-${index + 1}`,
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
    | "targetRole"
    | "roleContext"
    | "cvHighlights"
    | "cvGoals"
    | "answers"
    | "cvLanguage"
  >
) {
  const role = asCleanString(input.targetRole);
  const answerHighlights = input.answers
    .filter((item) => !item.skipped && item.answer.trim())
    .map((item) => item.answer.trim())
    .slice(0, 3)
    .join(" ");
  const context = asCleanString(answerHighlights || input.roleContext);
  const emphasis = asCleanString(input.cvHighlights);
  const goals = asCleanString(input.cvGoals);
  const languageCode = getLanguageCode(input.cvLanguage);

  if (languageCode === "es") {
    const parts = [
      role ? `Perfil orientado a ${role}` : "Perfil profesional en construcción",
      context ||
        emphasis ||
        goals ||
        "La versión final debe consolidar mejor los puntos clave del cuestionario."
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
    | "fullName"
    | "linkedInText"
    | "targetRole"
    | "roleContext"
    | "cvHighlights"
    | "cvGoals"
    | "answers"
    | "oldCvText"
  >
): GeneratedCvDraft {
  const sourceMetadata = parseCvSourceMetadata([input.oldCvText, input.linkedInText].join("\n"));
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
        asCleanString(input.fullName) ||
        (asCleanString(personalInfo.fullName) && personalInfo.fullName !== "Candidate Name"
          ? asCleanString(personalInfo.fullName)
          : asCleanString(sourceMetadata.fullName)),
      headline:
        normalizeHeadline(cleanPlaceholderText(personalInfo.headline) ?? "") ||
        normalizeHeadline(sourceMetadata.headline) ||
        normalizeHeadline(input.targetRole),
      email: asCleanString(personalInfo.email),
      phone: asCleanString(personalInfo.phone),
      location: asCleanString(personalInfo.location) || asCleanString(sourceMetadata.location),
      linkedin: asCleanString(personalInfo.linkedin) || asCleanString(sourceMetadata.linkedin),
      website: asCleanString(personalInfo.website)
    },
    summary: shouldReplaceSummaryWithLanguageFallback(normalizedSummary, input.cvLanguage)
      ? buildSummaryFallback(input)
      : normalizedSummary,
    experience: Array.isArray(parsed.experience)
      ? parsed.experience.map((item, index) => ({
          id: item.id ?? `experience-${index + 1}`,
          company:
            cleanPlaceholderText(item.company) || sourceMetadata.experience[index]?.company || "",
          role: cleanPlaceholderText(item.role) || sourceMetadata.experience[index]?.role || "",
          startDate: item.startDate || sourceMetadata.experience[index]?.startDate || "",
          endDate: item.endDate || sourceMetadata.experience[index]?.endDate || "",
          current:
            typeof item.current === "boolean"
              ? item.current
              : Boolean(sourceMetadata.experience[index]?.current),
          location:
            cleanPlaceholderText(item.location) || sourceMetadata.experience[index]?.location || "",
          achievements: normalizeStringArray(item.achievements)
        }))
      : sourceMetadata.experience.map((item, index) => ({
          id: `experience-${index + 1}`,
          company: item.company,
          role: item.role,
          startDate: item.startDate,
          endDate: item.endDate,
          current: item.current || index === 0,
          location: item.location,
          achievements: []
        })),
    education: Array.isArray(parsed.education)
      ? parsed.education.map((item, index) => ({
          id: item.id ?? `education-${index + 1}`,
          school: cleanPlaceholderText(item.school) || sourceMetadata.education.school || "",
          degree: cleanPlaceholderText(item.degree) || sourceMetadata.education.degree || "",
          startDate: item.startDate ?? "",
          endDate: item.endDate ?? "",
          details: normalizeStringArray(item.details)
        }))
      : sourceMetadata.education.school || sourceMetadata.education.degree
        ? [
            {
              id: "education-1",
              school: sourceMetadata.education.school,
              degree: sourceMetadata.education.degree,
              startDate: "",
              endDate: "",
              details: []
            }
          ]
        : [],
    skills:
      Array.isArray(parsed.skills) && normalizeSkillGroups(parsed.skills).length > 0
        ? normalizeSkillGroups(parsed.skills)
        : buildSkillGroupsFromSourceItems(sourceMetadata.skills.items),
    languages:
      normalizeStringArray(parsed.languages).length > 0
        ? normalizeStringArray(parsed.languages)
        : sourceMetadata.languagesLine
          ? sourceMetadata.languagesLine
              .split(/·|,/)
              .map((item) => item.trim())
              .filter(Boolean)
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
    certifications:
      normalizeStringArray(parsed.certifications).length > 0
        ? normalizeStringArray(parsed.certifications)
        : sourceMetadata.certificationsLine
          ? sourceMetadata.certificationsLine
              .split(/·|,/)
              .map((item) => item.trim())
              .filter(Boolean)
          : [],
    notes: cleanNotes(normalizeStringArray(parsed.notes)),
    source: "openai"
  };
}

async function callOpenAiForJson<T>(
  instructions: string,
  inputPayload: unknown,
  trackingContext?: OpenAiTrackingContext
): Promise<OpenAiJsonResult<T>> {
  const startedAt = Date.now();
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
  const latencyMs = Date.now() - startedAt;

  if (!response.ok) {
    const errorMessage =
      data.error?.message ||
      `OpenAI request failed with status ${response.status}`;

    await trackOpenAiUsage(trackingContext, data, latencyMs, "error", errorMessage);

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
    await trackOpenAiUsage(
      trackingContext,
      data,
      latencyMs,
      "error",
      "OpenAI response did not include extractable text output"
    );
    throw new Error("OpenAI response did not include extractable text output");
  }

  await trackOpenAiUsage(trackingContext, data, latencyMs, "success", null);

  return {
    parsed: JSON.parse(rawText) as T
  };
}

export async function generateQuestionsWithOpenAi(
  input: GenerateQuestionsInput,
  trackingContext?: Omit<OpenAiTrackingContext, "module" | "step">
): Promise<GeneratedQuestionSet> {
  if (!hasOpenAiConfig()) {
    return createFallbackQuestionSet(input);
  }

  try {
    const result = await callOpenAiForJson<Partial<GeneratedQuestionSet>>(
      QUESTION_WRITING_RULES,
      input,
      trackingContext
        ? {
            ...trackingContext,
            module: "question-generation",
            step: "questions"
          }
        : undefined
    );

    return normalizeQuestionSet(result.parsed);
  } catch (error) {
    console.error("[cv-upgrader][questions] OpenAI request failed:", error);
    return createFallbackQuestionSet(input);
  }
}

export async function generateCvDraftWithOpenAi(
  input: GenerateCvDraftInput,
  trackingContext?: Omit<OpenAiTrackingContext, "module" | "step">
): Promise<GeneratedCvDraft> {
  if (!hasOpenAiConfig()) {
    return createFallbackDraft(input);
  }

  try {
    const result = await callOpenAiForJson<Partial<GeneratedCvDraft>>(
      DRAFT_WRITING_RULES,
      input,
      trackingContext
        ? {
            ...trackingContext,
            module: "draft-generation",
            step: "draft"
          }
        : undefined
    );

    const normalizedDraft = normalizeDraft(result.parsed, input);

    return await finalizeDraftLanguageConsistencyWithOpenAi(
      normalizedDraft,
      input,
      trackingContext
    );
  } catch (error) {
    console.error("[cv-upgrader][cv-draft] OpenAI request failed:", error);
    return createFallbackDraft(input);
  }
}

export async function generateRoleOptionsWithOpenAi(
  input: GenerateQuestionsInput,
  trackingContext?: Omit<OpenAiTrackingContext, "module" | "step">
): Promise<string[]> {
  if (!hasOpenAiConfig()) {
    return createFallbackRoleOptions(input);
  }

  try {
    const result = await callOpenAiForJson<{ roles?: string[] }>(
      ROLE_DETECTION_RULES,
      input,
      trackingContext
        ? {
            ...trackingContext,
            module: "question-assist",
            step: "role-options"
          }
        : undefined
    );

    const normalizedRoles = normalizeRoleLabels(result.parsed.roles);
    return normalizedRoles.length > 0 ? normalizedRoles : createFallbackRoleOptions(input);
  } catch (error) {
    console.error("[cv-upgrader][roles] OpenAI request failed:", error);
    return createFallbackRoleOptions(input);
  }
}

export async function generateEnhancedAnswerWithOpenAi(input: {
  questionnaire: GenerateQuestionsInput;
  question: GeneratedCvQuestion;
  currentAnswer: string;
  projectId?: string;
  userId?: string;
}): Promise<string> {
  const fallbackAnswer = input.currentAnswer.trim();
  const { projectId, userId, ...enhancementInput } = input;

  if (!hasOpenAiConfig()) {
    return fallbackAnswer;
  }

  try {
    const result = await callOpenAiForJson<{ answer?: string }>(
      ANSWER_ENHANCEMENT_RULES,
      enhancementInput,
      projectId && userId
        ? {
            projectId,
            userId,
            module: "question-assist",
            step: "answer-enhance"
          }
        : undefined
    );

    const enhancedAnswer = asCleanString(result.parsed.answer);
    return enhancedAnswer || fallbackAnswer;
  } catch (error) {
    console.error("[cv-upgrader][answer-enhance] OpenAI request failed:", error);
    return fallbackAnswer;
  }
}

async function finalizeDraftLanguageConsistencyWithOpenAi(
  draft: GeneratedCvDraft,
  input: GenerateCvDraftInput,
  trackingContext?: Omit<OpenAiTrackingContext, "module" | "step">
) {
  if (!hasOpenAiConfig()) {
    return draft;
  }

  try {
    const result = await callOpenAiForJson<Partial<GeneratedCvDraft>>(
      DRAFT_FINALIZATION_RULES,
      {
        requestedCvLanguage: input.cvLanguage,
        targetRole: input.targetRole,
        roleContext: input.roleContext,
        oldCvText: input.oldCvText,
        linkedInText: input.linkedInText,
        answers: input.answers,
        draft
      },
      trackingContext
        ? {
            ...trackingContext,
            module: "draft-generation",
            step: "draft-finalize"
          }
        : undefined
    );

    return normalizeDraft(result.parsed, input);
  } catch (error) {
    console.error("[cv-upgrader][cv-draft-finalize] OpenAI request failed:", error);
    return draft;
  }
}

export async function generateCvSectionWithOpenAi(input: {
  questionnaire: GenerateQuestionsInput;
  questions: GeneratedCvQuestion[];
  answers: GenerateCvDraftInput["answers"];
  currentDraft: GeneratedCvDraft;
  sectionType: "headline" | "summary" | "experience";
  experienceItem?: GeneratedCvDraft["experience"][number];
  projectId?: string;
  userId?: string;
}): Promise<{
  headline?: string;
  summary?: string;
  experienceItem?: GeneratedCvDraft["experience"][number];
}> {
  const { projectId, userId, sectionType, currentDraft, experienceItem, ...rewriteInput } = input;

  if (!hasOpenAiConfig()) {
    if (sectionType === "headline") {
      return {
        headline: currentDraft.personalInfo.headline
      };
    }

    return sectionType === "summary"
      ? { summary: currentDraft.summary }
      : { experienceItem };
  }

  try {
    const result = await callOpenAiForJson<{
      headline?: string;
      summary?: string;
      experienceItem?: Partial<GeneratedCvDraft["experience"][number]>;
    }>(
      SECTION_REWRITE_RULES,
      {
        ...rewriteInput,
        sectionType,
        currentDraft,
        experienceItem,
        currentExperienceText:
          sectionType === "experience"
            ? {
                role: experienceItem?.role ?? "",
                company: experienceItem?.company ?? "",
                achievements: experienceItem?.achievements ?? []
              }
            : undefined
      },
      projectId && userId
        ? {
            projectId,
            userId,
            module: "draft-generation",
            step: sectionType === "summary" ? "summary-rewrite" : "experience-rewrite"
          }
        : undefined
    );

    if (sectionType === "headline") {
      const headline = normalizeHeadline(result.parsed.headline ?? "");
      return {
        headline: headline || currentDraft.personalInfo.headline
      };
    }

    if (sectionType === "summary") {
      const summary = cleanSummary(result.parsed.summary ?? "");
      return {
        summary: summary || currentDraft.summary
      };
    }

    const currentExperienceItem = experienceItem ?? currentDraft.experience[0];

    if (!currentExperienceItem) {
      return {};
    }

    const rewrittenExperience = result.parsed.experienceItem;

    return {
      experienceItem: {
        ...currentExperienceItem,
        role:
          cleanPlaceholderText(rewrittenExperience?.role) || currentExperienceItem.role,
        company:
          cleanPlaceholderText(rewrittenExperience?.company) || currentExperienceItem.company,
        location:
          cleanPlaceholderText(rewrittenExperience?.location) || currentExperienceItem.location,
        achievements:
          normalizeStringArray(rewrittenExperience?.achievements).length > 0
            ? normalizeStringArray(rewrittenExperience?.achievements)
            : currentExperienceItem.achievements
      }
    };
  } catch (error) {
    console.error("[cv-upgrader][cv-section] OpenAI request failed:", error);
    if (sectionType === "headline") {
      return {
        headline: currentDraft.personalInfo.headline
      };
    }

    return sectionType === "summary"
      ? { summary: currentDraft.summary }
      : { experienceItem };
  }
}
