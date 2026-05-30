import type { CvProject, CvTemplateDefinition } from "../domain/cv";

export const cvTemplates: CvTemplateDefinition[] = [
  {
    id: "ats-clean",
    name: "ATS Clean",
    category: "Professional",
    description: "Straightforward single-column hierarchy designed for clarity and ATS readability.",
    supportsPhoto: false,
    atsFriendly: true,
    recommendedFor: ["Corporate roles", "Operations", "Business functions"],
    layoutType: "single-column",
    previewPalette: ["#F7F6F1", "#D8DEE3", "#21303C"],
    isRecommendedDefault: true,
    themeTokens: {
      fontFamily: "Source Serif + sans",
      spacing: "balanced",
      headingScale: "balanced",
      borderRadius: "structured",
      accentColor: "#29495C"
    }
  },
  {
    id: "modern-compact",
    name: "Modern Compact",
    category: "Professional",
    description: "Denser, sharper layout for users with more experience to fit on one page.",
    supportsPhoto: false,
    atsFriendly: true,
    recommendedFor: ["Product", "Marketing", "Technology"],
    layoutType: "single-column",
    previewPalette: ["#F3F5F7", "#C8D1DA", "#1F2937"],
    themeTokens: {
      fontFamily: "Grotesk sans",
      spacing: "compact",
      headingScale: "tight",
      borderRadius: "structured",
      accentColor: "#3C5C74"
    }
  },
  {
    id: "elegant-two-column",
    name: "Elegant Two Column",
    category: "Premium",
    description: "A more editorial layout with strong hierarchy and generous margins.",
    supportsPhoto: false,
    atsFriendly: false,
    recommendedFor: ["Strategy", "Design", "Leadership roles"],
    layoutType: "two-column",
    previewPalette: ["#F7F3EC", "#D9D3C8", "#2D3340"],
    themeTokens: {
      fontFamily: "Editorial serif",
      spacing: "airy",
      headingScale: "expressive",
      borderRadius: "soft",
      accentColor: "#55606F"
    }
  },
  {
    id: "hospitality-photo",
    name: "Hospitality Photo",
    category: "People-facing",
    description: "Designed for hospitality and customer-facing roles where a photo can help.",
    supportsPhoto: true,
    atsFriendly: false,
    recommendedFor: ["Hospitality", "Front desk", "Guest experience"],
    layoutType: "photo-header",
    previewPalette: ["#FBF7F2", "#E2D6C5", "#42515A"],
    themeTokens: {
      fontFamily: "Humanist sans",
      spacing: "balanced",
      headingScale: "balanced",
      borderRadius: "soft",
      accentColor: "#8C6B4F"
    }
  },
  {
    id: "creative-canva-ready",
    name: "Creative Canva-ready",
    category: "Creative",
    description: "Structured for later manual transfer into Canva while keeping content organized.",
    supportsPhoto: true,
    atsFriendly: false,
    recommendedFor: ["Creative roles", "Personal brands", "Portfolio-first candidates"],
    layoutType: "two-column",
    previewPalette: ["#F9F5F0", "#ECD8C7", "#2D4950"],
    themeTokens: {
      fontFamily: "Expressive sans",
      spacing: "airy",
      headingScale: "expressive",
      borderRadius: "soft",
      accentColor: "#2F6B73"
    }
  }
];

export const mockProjects: CvProject[] = [
  {
    id: "project-1",
    name: "Product Marketing CV",
    createdAt: "2026-05-20T10:00:00.000Z",
    updatedAt: "2026-05-26T18:40:00.000Z",
    status: "structuring",
    inputSources: ["uploaded_cv", "linkedin", "job_description"],
    templateId: "ats-clean",
    usage: {
      aiAssistRuns: 4,
      exportsUsed: 1,
      billingState: "free_tier"
    },
    content: {
      basics: {
        firstName: "Maya",
        lastName: "Torres",
        title: "Senior Product Marketing Manager",
        email: "maya@example.com",
        phone: "+34 600 123 456",
        location: "Barcelona, Spain",
        linkedin: "linkedin.com/in/mayatorres"
      },
      summary:
        "Marketing leader focused on positioning, lifecycle strategy, and cross-functional launches across B2B SaaS products.",
      experience: [
        {
          id: "exp-1",
          company: "North Axis",
          role: "Senior Product Marketing Manager",
          startDate: "2023-02",
          endDate: "",
          current: true,
          location: "Remote",
          achievements: [
            "Led launch positioning for two enterprise products.",
            "Improved sales enablement adoption through a simplified messaging framework."
          ]
        }
      ],
      education: [
        {
          id: "edu-1",
          school: "ESADE",
          degree: "MBA",
          startDate: "2017-09",
          endDate: "2019-06",
          details: ["Focus on go-to-market strategy and analytics."]
        }
      ],
      skills: [
        {
          id: "skills-1",
          name: "Core Skills",
          items: ["Positioning", "Messaging", "Launches", "Customer Research"]
        }
      ],
      projects: [],
      customSections: [],
      sourceDocuments: [
        {
          id: "doc-1",
          source: "uploaded_cv",
          label: "Original PDF CV",
          content: "Uploaded CV content is stored here as raw text in the MVP."
        }
      ],
      intakeAnswers: [
        {
          id: "answer-1",
          question: "What kind of roles are you targeting next?",
          answer: "Senior PMM or growth-focused product marketing roles.",
          generatedWith: "user"
        }
      ]
    },
    design: {
        templateId: "ats-clean",
        accentTone: "ocean",
        density: "comfortable",
        typography: "editorial"
    }
  },
  {
    id: "project-2",
    name: "Operations Lead CV",
    createdAt: "2026-05-24T09:15:00.000Z",
    updatedAt: "2026-05-27T08:10:00.000Z",
    status: "intake",
    inputSources: ["pasted_cv"],
    templateId: "modern-compact",
    usage: {
      aiAssistRuns: 1,
      exportsUsed: 0,
      billingState: "free_tier"
    },
    content: {
      basics: {
        firstName: "Jon",
        lastName: "Silva",
        title: "Operations Lead",
        email: "jon@example.com",
        phone: "+34 600 654 321",
        location: "Madrid, Spain"
      },
      summary: "Operations generalist with a process and people-first mindset.",
      experience: [],
      education: [],
      skills: [],
      projects: [],
      customSections: [],
      sourceDocuments: [],
      intakeAnswers: []
    },
    design: {
      templateId: "modern-compact",
      accentTone: "slate",
      density: "comfortable",
      typography: "modern"
    }
  }
];
