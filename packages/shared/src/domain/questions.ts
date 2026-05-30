export type JobFocusArea =
  | "operations"
  | "product_marketing"
  | "hospitality"
  | "sales"
  | "general_business";

export interface OnboardingProfileInput {
  targetRole: string;
  roleContext: string;
  jobDescription: string;
  linkedInText?: string;
  oldCvText?: string;
}

export interface TailoredQuestion {
  id: string;
  category:
    | "achievements"
    | "tools"
    | "leadership"
    | "keywords"
    | "gaps"
    | "responsibilities"
    | "customer_impact";
  prompt: string;
  helperText: string;
}

export interface JobFocusProfile {
  focusArea: JobFocusArea;
  roleLabel: string;
  matchedKeywords: string[];
  summary: string;
}

const focusKeywords: Record<JobFocusArea, string[]> = {
  operations: [
    "operations",
    "ops",
    "process",
    "logistics",
    "supply chain",
    "vendor",
    "sla",
    "inventory",
    "compliance"
  ],
  product_marketing: [
    "product marketing",
    "positioning",
    "messaging",
    "go-to-market",
    "gtm",
    "launch",
    "enablement",
    "adoption",
    "pipeline"
  ],
  hospitality: [
    "hospitality",
    "guest",
    "hotel",
    "restaurant",
    "front desk",
    "service",
    "reservation",
    "upsell",
    "shift"
  ],
  sales: [
    "sales",
    "account executive",
    "account manager",
    "quota",
    "pipeline",
    "prospecting",
    "crm",
    "revenue",
    "closing"
  ],
  general_business: []
};

function collectMatchedKeywords(input: string, keywords: string[]) {
  return keywords.filter((keyword) => input.includes(keyword));
}

export function inferJobFocusProfile(input: OnboardingProfileInput): JobFocusProfile {
  const combinedInput = [input.targetRole, input.roleContext, input.jobDescription]
    .join(" ")
    .toLowerCase();

  const scoredFocusAreas = (Object.keys(focusKeywords) as JobFocusArea[]).map((focusArea) => ({
    focusArea,
    matchedKeywords: collectMatchedKeywords(combinedInput, focusKeywords[focusArea]),
    score: collectMatchedKeywords(combinedInput, focusKeywords[focusArea]).length
  }));

  const bestMatch = scoredFocusAreas.sort((left, right) => right.score - left.score)[0];
  const selectedFocusArea =
    bestMatch && bestMatch.score > 0 ? bestMatch.focusArea : ("general_business" as JobFocusArea);
  const matchedKeywords =
    scoredFocusAreas.find((item) => item.focusArea === selectedFocusArea)?.matchedKeywords ?? [];

  return {
    focusArea: selectedFocusArea,
    roleLabel: input.targetRole || "target role",
    matchedKeywords,
    summary:
      selectedFocusArea === "general_business"
        ? "Questions will focus on transferable achievements, tools, and missing details."
        : `Questions will emphasize ${selectedFocusArea.replaceAll("_", " ")} signals from the target role and job description.`
  };
}

function generalQuestions(roleLabel: string): TailoredQuestion[] {
  return [
    {
      id: "achievement-core",
      category: "achievements",
      prompt: `For this ${roleLabel} target, what measurable result best proves you can create impact quickly?`,
      helperText: "Use numbers where possible: growth, savings, time reduced, customer impact, or efficiency."
    },
    {
      id: "responsibility-core",
      category: "responsibilities",
      prompt: "What responsibilities took most of your time in your latest role, and which ones matter most for the role you want next?",
      helperText: "This helps us cut low-value detail and emphasize the most relevant work."
    },
    {
      id: "tools-core",
      category: "tools",
      prompt: `Which tools, systems, or platforms should definitely appear on a CV tailored for this ${roleLabel} search?`,
      helperText: "Think software, workflows, reporting tools, and technical systems."
    },
    {
      id: "leadership-core",
      category: "leadership",
      prompt: "Did you lead people, projects, vendors, or cross-functional workstreams? Describe the scope clearly.",
      helperText: "Include team size, stakeholders, reporting lines, budgets, or decision-making responsibility."
    },
    {
      id: "keywords-core",
      category: "keywords",
      prompt: "Which words or requirements keep showing up in the jobs you want that your current CV does not highlight enough?",
      helperText: "We can use this to improve alignment without inventing experience."
    },
    {
      id: "gaps-core",
      category: "gaps",
      prompt: "Are there any date gaps, title changes, short roles, or career pivots we should explain more clearly?",
      helperText: "A clean explanation often makes the final CV feel more trustworthy."
    }
  ];
}

const focusAreaQuestionSets: Record<JobFocusArea, (roleLabel: string) => TailoredQuestion[]> = {
  operations: (roleLabel) => [
    {
      id: "ops-efficiency",
      category: "achievements",
      prompt: `For this ${roleLabel} search, what process, SLA, or cost improvement are you most proud of?`,
      helperText: "Quantify time saved, errors reduced, throughput improved, or cost savings."
    },
    {
      id: "ops-systems",
      category: "tools",
      prompt: "Which systems did you operate day to day: ERP, inventory tools, reporting dashboards, ticketing, procurement, or planning tools?",
      helperText: "Specific systems make operations CVs much more credible."
    },
    {
      id: "ops-scope",
      category: "leadership",
      prompt: "What was your operational scope: team size, sites, vendors, budgets, regions, or service levels?",
      helperText: "This helps the CV show scale instead of vague responsibility."
    }
  ],
  product_marketing: (roleLabel) => [
    {
      id: "pmm-launches",
      category: "achievements",
      prompt: `What launch, repositioning, or adoption win best proves you're strong for this ${roleLabel} target?`,
      helperText: "Include pipeline impact, adoption, revenue influence, or sales feedback if available."
    },
    {
      id: "pmm-research",
      category: "responsibilities",
      prompt: "How did you use customer research, segmentation, or competitive insight to shape messaging or go-to-market decisions?",
      helperText: "This helps move the CV beyond generic marketing tasks."
    },
    {
      id: "pmm-enable",
      category: "tools",
      prompt: "Which enablement, analytics, or product marketing tools did you use most often?",
      helperText: "Think CRM, BI, analytics, CMS, sales enablement, survey, or research tools."
    }
  ],
  hospitality: (roleLabel) => [
    {
      id: "hospitality-guests",
      category: "customer_impact",
      prompt: `For this ${roleLabel} search, what guest-facing result or service standard are you proudest of?`,
      helperText: "Examples: review scores, upsell, complaint resolution, occupancy support, or guest satisfaction."
    },
    {
      id: "hospitality-shift",
      category: "leadership",
      prompt: "Did you coordinate shifts, cover peak service, train staff, or manage service quality during busy periods?",
      helperText: "Show calm ownership and reliability under pressure."
    },
    {
      id: "hospitality-languages",
      category: "keywords",
      prompt: "Which languages, booking tools, POS systems, or guest service systems should be visible for the roles you want?",
      helperText: "Hospitality CVs often improve a lot when tools and languages are explicit."
    }
  ],
  sales: (roleLabel) => [
    {
      id: "sales-revenue",
      category: "achievements",
      prompt: `What revenue, quota, retention, or pipeline result best supports your move into this ${roleLabel} role?`,
      helperText: "Use numbers whenever possible."
    },
    {
      id: "sales-cycle",
      category: "responsibilities",
      prompt: "Which part of the sales cycle did you own most directly: prospecting, discovery, demos, negotiation, renewals, or expansion?",
      helperText: "This helps position you accurately for the next role."
    },
    {
      id: "sales-stack",
      category: "tools",
      prompt: "Which CRM, outreach, forecasting, or sales tools should appear on your CV?",
      helperText: "Tool depth often helps recruiters assess ramp speed."
    }
  ],
  general_business: () => []
};

export function generateTailoredCvQuestions(input: OnboardingProfileInput): {
  profile: JobFocusProfile;
  questions: TailoredQuestion[];
} {
  const profile = inferJobFocusProfile(input);
  const baseQuestions = generalQuestions(profile.roleLabel);
  const focusQuestions = focusAreaQuestionSets[profile.focusArea](profile.roleLabel);

  const jobSpecificQuestion: TailoredQuestion = {
    id: "job-description-alignment",
    category: "keywords",
    prompt: `Looking at the target job, which requirement feels most important to prove in your CV for ${profile.roleLabel}?`,
    helperText: "Pick the one requirement that should influence how we rewrite the strongest experience bullets."
  };

  return {
    profile,
    questions: [...focusQuestions, jobSpecificQuestion, ...baseQuestions]
  };
}
