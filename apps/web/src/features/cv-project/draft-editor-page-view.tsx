'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { GeneratedCvDraft, PersistedProjectLlmUsage } from '@cv-upgrader/shared';
import { TextArea } from '../../components/ui/text-area';
import { TextField } from '../../components/ui/text-field';
import { useAuth } from '../auth/auth-provider';
import {
  ACTIVE_PROJECT_ID,
  loadRemoteProjectState,
  saveRemoteProjectState
} from '../../lib/project-state-client';
import {
  saveGeneratedCvDraft,
  loadGeneratedCvDraft,
  loadOnboardingDraft,
  loadQuestionAnswers,
  loadQuestionSet
} from '../onboarding/onboarding-storage';

function getPendingSummary(cvLanguage: string) {
  const normalized = cvLanguage.trim().toLowerCase();

  if (normalized.startsWith('span')) {
    return 'Resumen pendiente.';
  }

  if (normalized.startsWith('catal')) {
    return 'Resum pendent.';
  }

  if (normalized.startsWith('french')) {
    return 'Résumé en attente.';
  }

  if (normalized.startsWith('german')) {
    return 'Zusammenfassung ausstehend.';
  }

  if (normalized.startsWith('ital')) {
    return 'Riepilogo in sospeso.';
  }

  if (normalized.startsWith('portu')) {
    return 'Resumo pendente.';
  }

  return 'Summary pending.';
}

function createEditableDraft(onboardingDraft: ReturnType<typeof loadOnboardingDraft>): GeneratedCvDraft {
  return {
    personalInfo: {
      fullName: onboardingDraft.fullName,
      headline: onboardingDraft.targetRole,
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      website: ''
    },
    summary: '',
    experience: [],
    education: [],
    skills: [],
    languages: onboardingDraft.spokenLanguages
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
    projects: [],
    certifications: [],
    notes: [],
    source: 'fallback'
  };
}

interface SectionVersionState<T> {
  index: number;
  versions: T[];
}

function RetryIcon() {
  return (
    <svg aria-hidden="true" className="draft-version-control__icon" viewBox="0 0 20 20">
      <path
        d="M10 3.25a6.75 6.75 0 1 1-5.02 11.27.75.75 0 1 1 1.12-1c1.04 1.17 2.53 1.98 4.4 1.98A5.25 5.25 0 1 0 5.9 6.8H8a.75.75 0 0 1 0 1.5H4.25a.75.75 0 0 1-.75-.75V3.8a.75.75 0 0 1 1.5 0v1.73A6.72 6.72 0 0 1 10 3.25Z"
        fill="currentColor"
      />
    </svg>
  );
}

function normalizeMatchValue(value: string) {
  return value.trim().toLowerCase();
}

function extractDateRangeFromText(text: string) {
  const current = /\b(present|current|actualidad|presente)\b/i.test(text);
  const normalized = text.replace(/[–—]/g, '-');
  const matches = Array.from(normalized.matchAll(/\b\d{4}(?:-\d{2})?\b/g)).map(
    (match) => match[0]
  );

  return {
    startDate: matches[0] ?? '',
    endDate: current ? '' : matches[1] ?? '',
    current
  };
}

function hasMeaningfulSkillGroups(skills: GeneratedCvDraft['skills']) {
  return skills.some(
    (group) =>
      group &&
      (group.name.trim().length > 0 ||
        (Array.isArray(group.items) && group.items.some((item) => item.trim().length > 0)))
  );
}

function extractEducationDateRange(sourceText: string, educationItem: GeneratedCvDraft['education'][number]) {
  const lines = sourceText
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const degreeNeedle = normalizeMatchValue(educationItem.degree);
  const schoolNeedle = normalizeMatchValue(educationItem.school);
  const matchingIndex = lines.findIndex((line) => {
    const normalizedLine = normalizeMatchValue(line);
    return (
      (degreeNeedle && normalizedLine.includes(degreeNeedle)) ||
      (schoolNeedle && normalizedLine.includes(schoolNeedle))
    );
  });

  if (matchingIndex === -1) {
    return {
      startDate: '',
      endDate: ''
    };
  }

  const nearbyText = lines.slice(Math.max(0, matchingIndex - 1), matchingIndex + 4).join(' · ');
  const dateRange = extractDateRangeFromText(nearbyText);

  return {
    startDate: dateRange.startDate,
    endDate: dateRange.endDate
  };
}

function extractOrderedDateRanges(sourceText: string) {
  const lines = sourceText
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const ranges: Array<{ startDate: string; endDate: string; current: boolean }> = [];

  for (let index = 0; index < lines.length; index += 1) {
    const windowText = lines.slice(index, index + 3).join(' · ');
    const dateRange = extractDateRangeFromText(windowText);

    if (!dateRange.startDate) {
      continue;
    }

    const previous = ranges[ranges.length - 1];

    if (
      previous &&
      previous.startDate === dateRange.startDate &&
      previous.endDate === dateRange.endDate &&
      previous.current === dateRange.current
    ) {
      continue;
    }

    ranges.push(dateRange);
  }

  return ranges;
}

function inferSkillGroupName(items: string[]) {
  const lowered = items.join(' ').toLowerCase();

  if (
    /(windows|server|active directory|gpo|intune|workspace one|servicenow|odoo|imaging|hardware|lifecycle)/.test(
      lowered
    )
  ) {
    return 'Systems & Endpoint Management';
  }

  if (/(tcp\/ip|cisco|fortinet|mikrotik|meraki|vpn|wifi|fibra|cableado|switch|router|red)/.test(lowered)) {
    return 'Networking & Infrastructure';
  }

  if (/(vmware|hyper-v|backup|synology|qnap|nas|virtuali)/.test(lowered)) {
    return 'Virtualization & Backup';
  }

  if (/(mfa|conditional access|security|edr|antivirus|certificate|audit|permissions|encryption)/.test(lowered)) {
    return 'Security & Access';
  }

  if (/(linux|macos|os x|monitoring|automation|scripting|powershell)/.test(lowered)) {
    return 'Platforms & Operations';
  }

  return 'Core Skills';
}

function extractSourceSkillGroups(sourceText: string) {
  const lines = sourceText
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const stopPattern =
    /^(idiomas|languages|certificaciones|certifications|educación|education|experiencia|experience|extracto|about|contactar|contact|page \d+ of \d+|mariano dodero)$/i;
  const rejectPattern =
    /^(skill group|skills|use one skill per line|aptitudes principales|www\.|linkedin|contactar|badalona|cataluña|españa)$/i;
  const preferredSectionIndex = lines.findIndex((line) => /^(aptitudes principales|top skills)$/i.test(line));
  const skillSectionIndex = lines.findIndex((line) =>
    /^(aptitudes técnicas|technical skills|skills)$/i.test(line)
  );
  const sectionStartIndex = preferredSectionIndex >= 0 ? preferredSectionIndex : skillSectionIndex;
  const collected: string[] = [];
  const normalizeSkillLine = (value: string) =>
    value
      .replace(/^[-•]\s*/, '')
      .replace(/\s+/g, ' ')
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

  if (!collected.length) {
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

    if (keywordMatches.length) {
      collected.push(...keywordMatches);
    }
  }

  const uniqueItems = Array.from(new Set(collected));
  const grouped = new Map<string, string[]>();

  for (const item of uniqueItems) {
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

function backfillDraftFromSource(
  draft: GeneratedCvDraft,
  sourceText: string
): GeneratedCvDraft {
  const orderedDateRanges = extractOrderedDateRanges(sourceText);
  const lines = sourceText
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const experience = draft.experience.map((item, index) => {
    if (item.startDate && (item.endDate || item.current)) {
      return item;
    }

    const roleNeedle = normalizeMatchValue(item.role);
    const companyNeedle = normalizeMatchValue(item.company);
    const matchingIndex = lines.findIndex((line) => {
      const normalizedLine = normalizeMatchValue(line);
      return (
        (roleNeedle && normalizedLine.includes(roleNeedle)) ||
        (companyNeedle && normalizedLine.includes(companyNeedle))
      );
    });

    if (matchingIndex === -1) {
      const fallbackRange = orderedDateRanges[index];

      return fallbackRange
        ? {
            ...item,
            startDate: item.startDate || fallbackRange.startDate,
            endDate: item.endDate || fallbackRange.endDate,
            current: item.current || fallbackRange.current
          }
        : item;
    }

    const nearbyText = lines.slice(matchingIndex, matchingIndex + 4).join(' · ');
    const dateRange = extractDateRangeFromText(nearbyText);
    const fallbackRange = orderedDateRanges[index];

    return {
      ...item,
      startDate: item.startDate || dateRange.startDate || fallbackRange?.startDate || '',
      endDate: item.endDate || dateRange.endDate || fallbackRange?.endDate || '',
      current: item.current || dateRange.current || fallbackRange?.current || false
    };
  });

  const education = draft.education.map((item) => {
    if (item.startDate && item.endDate) {
      return item;
    }

    const dateRange = extractEducationDateRange(sourceText, item);

    return {
      ...item,
      startDate: item.startDate || dateRange.startDate,
      endDate: item.endDate || dateRange.endDate
    };
  });

  const skills = hasMeaningfulSkillGroups(draft.skills)
    ? draft.skills
    : extractSourceSkillGroups(sourceText);

  return {
    ...draft,
    experience,
    education,
    skills
  };
}

export function DraftEditorPageView({ projectId }: { projectId: string }) {
  const onboardingDraft = loadOnboardingDraft();
  const { user, setActiveProjectId } = useAuth();
  const isDevelopment = process.env.NODE_ENV !== 'production';
  const sourceDraftText = [onboardingDraft.oldCvText, onboardingDraft.linkedInText].join('\n');
  const [draft, setDraft] = useState<GeneratedCvDraft | null>(() => {
    const localDraft = loadGeneratedCvDraft();

    return localDraft ? backfillDraftFromSource(localDraft, sourceDraftText) : null;
  });
  const [aiUsage, setAiUsage] = useState<PersistedProjectLlmUsage | null>(null);
  const [isRegeneratingDraft, setIsRegeneratingDraft] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isRegeneratingHeadline, setIsRegeneratingHeadline] = useState(false);
  const [isRegeneratingSummary, setIsRegeneratingSummary] = useState(false);
  const [regeneratingExperienceId, setRegeneratingExperienceId] = useState<string | null>(null);
  const [headlineVersions, setHeadlineVersions] = useState<SectionVersionState<string> | null>(null);
  const [summaryVersions, setSummaryVersions] = useState<SectionVersionState<string> | null>(null);
  const [experienceVersions, setExperienceVersions] = useState<
    Record<string, SectionVersionState<GeneratedCvDraft['experience'][number]>>
  >({});
  const [experienceAchievementValues, setExperienceAchievementValues] = useState<Record<string, string>>({});
  const [newSkillValues, setNewSkillValues] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    let isMounted = true;

    if (!user?.id) {
      return () => {
        isMounted = false;
      };
    }

    void loadRemoteProjectState(ACTIVE_PROJECT_ID, user.id)
      .then((response) => {
        if (isMounted) {
          if (response.item?.generatedDraft) {
            setDraft(backfillDraftFromSource(response.item.generatedDraft, sourceDraftText));
          }

          setAiUsage(response.item?.aiUsage ?? null);
        }
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, [sourceDraftText, user?.id]);

  useEffect(() => {
    if (!user?.id || user.activeProjectId === ACTIVE_PROJECT_ID) {
      return;
    }

    void setActiveProjectId(ACTIVE_PROJECT_ID);
  }, [setActiveProjectId, user?.activeProjectId, user?.id]);

  useEffect(() => {
    if (!draft) {
      return;
    }

    setExperienceAchievementValues(
      Object.fromEntries(
        (draft.experience ?? []).map((item) => [
          item.id,
          Array.isArray(item.achievements) ? item.achievements.join('\n') : ''
        ])
      )
    );
  }, [draft]);

  useEffect(() => {
    if (!draft) {
      return;
    }

    saveGeneratedCvDraft(draft);

    if (!user?.id) {
      return;
    }

    void saveRemoteProjectState(ACTIVE_PROJECT_ID, {
      userId: user.id,
      generatedDraft: draft
    });
  }, [draft, user?.id]);

  const editableDraft = draft ?? createEditableDraft(onboardingDraft);
  const safeSkills = Array.isArray(editableDraft.skills) ? editableDraft.skills : [];
  const safeNotes = Array.isArray(editableDraft.notes) ? editableDraft.notes : [];
  const safeExperience = Array.isArray(editableDraft.experience) ? editableDraft.experience : [];
  const safeEducation = Array.isArray(editableDraft.education) ? editableDraft.education : [];
  const safeLanguages =
    Array.isArray(editableDraft.languages) && editableDraft.languages.length
      ? editableDraft.languages
      : onboardingDraft.spokenLanguages
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);
  const personalInfo = editableDraft.personalInfo ?? {
    fullName: '',
    headline: '',
    location: '',
    email: '',
    phone: '',
    linkedin: '',
    website: ''
  };
  const visibleSummary = editableDraft.summary?.trim() || getPendingSummary(onboardingDraft.cvLanguage);
  const identityLine = [personalInfo.location, personalInfo.email, personalInfo.phone].filter(Boolean);
  const linksLine = [personalInfo.linkedin, personalInfo.website].filter(Boolean);
  const updateDraft = (updater: (current: GeneratedCvDraft) => GeneratedCvDraft) => {
    setDraft((current) => updater(current ?? createEditableDraft(onboardingDraft)));
  };

  const visibleHeadline = personalInfo.headline || '';

  const pushHeadlineVersion = (nextHeadline: string) => {
    setHeadlineVersions((current) => {
      const baseVersions = current ? current.versions.slice(0, current.index + 1) : [visibleHeadline];

      return {
        index: baseVersions.length,
        versions: [...baseVersions, nextHeadline]
      };
    });
  };

  const pushSummaryVersion = (nextSummary: string) => {
    setSummaryVersions((current) => {
      const baseVersions = current ? current.versions.slice(0, current.index + 1) : [visibleSummary];

      return {
        index: baseVersions.length,
        versions: [...baseVersions, nextSummary]
      };
    });
  };

  const pushExperienceVersion = (
    experienceId: string,
    currentItem: GeneratedCvDraft['experience'][number],
    nextItem: GeneratedCvDraft['experience'][number]
  ) => {
    setExperienceVersions((current) => {
      const existing = current[experienceId];
      const baseVersions = existing ? existing.versions.slice(0, existing.index + 1) : [currentItem];

      return {
        ...current,
        [experienceId]: {
          index: baseVersions.length,
          versions: [...baseVersions, nextItem]
        }
      };
    });
  };

  const applySummaryVersion = (direction: 'previous' | 'next') => {
    setSummaryVersions((current) => {
      if (!current) {
        return current;
      }

      const nextIndex =
        direction === 'previous'
          ? Math.max(0, current.index - 1)
          : Math.min(current.versions.length - 1, current.index + 1);
      const nextSummary = current.versions[nextIndex];

      updateDraft((draftValue) => ({
        ...draftValue,
        summary: nextSummary
      }));

      return {
        ...current,
        index: nextIndex
      };
    });
  };

  const applyHeadlineVersion = (direction: 'previous' | 'next') => {
    setHeadlineVersions((current) => {
      if (!current) {
        return current;
      }

      const nextIndex =
        direction === 'previous'
          ? Math.max(0, current.index - 1)
          : Math.min(current.versions.length - 1, current.index + 1);
      const nextHeadline = current.versions[nextIndex];

      updateDraft((draftValue) => ({
        ...draftValue,
        personalInfo: {
          ...draftValue.personalInfo,
          headline: nextHeadline
        }
      }));

      return {
        ...current,
        index: nextIndex
      };
    });
  };

  const applyExperienceVersion = (experienceId: string, direction: 'previous' | 'next') => {
    setExperienceVersions((current) => {
      const existing = current[experienceId];

      if (!existing) {
        return current;
      }

      const nextIndex =
        direction === 'previous'
          ? Math.max(0, existing.index - 1)
          : Math.min(existing.versions.length - 1, existing.index + 1);
      const nextItem = existing.versions[nextIndex];

      updateDraft((draftValue) => ({
        ...draftValue,
        experience: draftValue.experience.map((item) => (item.id === experienceId ? nextItem : item))
      }));

      return {
        ...current,
        [experienceId]: {
          ...existing,
          index: nextIndex
        }
      };
    });
  };

  const loadRewriteContext = async () => {
    const localQuestionSet = loadQuestionSet();
    const localAnswers = loadQuestionAnswers();
    const remoteState =
      user && user.sessionType === 'authenticated'
        ? await loadRemoteProjectState(ACTIVE_PROJECT_ID, user.id).catch(() => null)
        : null;
    const questionSet = remoteState?.item?.questionSet ?? localQuestionSet;
    const questionAnswers = remoteState?.item?.questionAnswers ?? localAnswers;
    const currentDraft = draft ?? createEditableDraft(onboardingDraft);

    return {
      currentDraft,
      questionSet,
      questionAnswers
    };
  };

  const persistDraft = async (draftToSave: GeneratedCvDraft) => {
    saveGeneratedCvDraft(draftToSave);

    if (!user?.id) {
      return;
    }

    await saveRemoteProjectState(ACTIVE_PROJECT_ID, {
      userId: user.id,
      generatedDraft: draftToSave
    });
  };

  const handleSaveDraft = async () => {
    const draftToSave = draft ?? createEditableDraft(onboardingDraft);

    setIsSavingDraft(true);
    setErrorMessage('');
    setSaveMessage('');

    try {
      await persistDraft(draftToSave);
      setSaveMessage('CV saved.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'We could not save the CV right now.');
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleRegenerateDraft = async () => {
    const { questionSet, questionAnswers } = await loadRewriteContext();

    if (!questionSet || !questionAnswers.length) {
      setErrorMessage('We need the saved questions and answers before regenerating the CV.');
      return;
    }

    setIsRegeneratingDraft(true);
    setErrorMessage('');

    try {
      const response = await fetch('http://localhost:4000/api/ai/cv-draft', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fullName: onboardingDraft.fullName,
          cvLanguage: onboardingDraft.cvLanguage,
          spokenLanguages: onboardingDraft.spokenLanguages,
          targetRole: onboardingDraft.targetRole,
          roleContext: onboardingDraft.roleContext,
          jobDescription: onboardingDraft.jobDescription,
          oldCvText: onboardingDraft.oldCvText,
          linkedInText: onboardingDraft.linkedInText,
          cvGoals: onboardingDraft.cvGoals,
          cvHighlights: onboardingDraft.cvHighlights,
          missingDetails: onboardingDraft.missingDetails,
          questions: questionSet.questions,
          answers: questionAnswers,
          projectId: ACTIVE_PROJECT_ID,
          userId: user?.sessionType === 'authenticated' ? user.id : undefined
        })
      });

      if (!response.ok) {
        throw new Error('Draft regeneration failed');
      }

      const data = (await response.json()) as { item: GeneratedCvDraft };
      const normalizedDraft = backfillDraftFromSource(data.item, sourceDraftText);
      setDraft(normalizedDraft);
      saveGeneratedCvDraft(normalizedDraft);

      if (user && user.sessionType === 'authenticated') {
        await saveRemoteProjectState(ACTIVE_PROJECT_ID, {
          userId: user.id,
          generatedDraft: normalizedDraft
        });

        const refreshedState = await loadRemoteProjectState(ACTIVE_PROJECT_ID, user.id);
        setAiUsage(refreshedState.item?.aiUsage ?? null);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'We could not regenerate the CV right now.');
    } finally {
      setIsRegeneratingDraft(false);
    }
  };

  const handleRegenerateSummary = async () => {
    const { currentDraft, questionSet, questionAnswers } = await loadRewriteContext();

    if (!questionSet || !questionAnswers.length) {
      setErrorMessage('We need the saved questions and answers before regenerating the summary.');
      return;
    }

    setIsRegeneratingSummary(true);
    setErrorMessage('');

    try {
      const response = await fetch('http://localhost:4000/api/ai/cv-section-enhance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          questionnaire: {
            fullName: onboardingDraft.fullName,
            cvLanguage: onboardingDraft.cvLanguage,
            spokenLanguages: onboardingDraft.spokenLanguages,
            targetRole: onboardingDraft.targetRole,
            roleContext: onboardingDraft.roleContext,
            jobDescription: onboardingDraft.jobDescription,
            oldCvText: onboardingDraft.oldCvText,
            linkedInText: onboardingDraft.linkedInText,
            cvGoals: onboardingDraft.cvGoals,
            cvHighlights: onboardingDraft.cvHighlights,
            missingDetails: onboardingDraft.missingDetails,
            questions: questionSet.questions,
            answers: questionAnswers
          },
          currentDraft,
          sectionType: 'summary',
          projectId: ACTIVE_PROJECT_ID,
          userId: user?.sessionType === 'authenticated' ? user.id : undefined
        })
      });

      if (!response.ok) {
        throw new Error('Summary regeneration failed');
      }

      const data = (await response.json()) as { item: { summary?: string } };

      if (data.item.summary) {
        pushSummaryVersion(data.item.summary);
        updateDraft((current) => ({
          ...current,
          summary: data.item.summary ?? current.summary
        }));
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'We could not regenerate the summary right now.'
      );
    } finally {
      setIsRegeneratingSummary(false);
    }
  };

  const handleRegenerateHeadline = async () => {
    const { currentDraft, questionSet, questionAnswers } = await loadRewriteContext();

    if (!questionSet || !questionAnswers.length) {
      setErrorMessage('We need the saved questions and answers before regenerating the headline.');
      return;
    }

    setIsRegeneratingHeadline(true);
    setErrorMessage('');

    try {
      const response = await fetch('http://localhost:4000/api/ai/cv-section-enhance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          questionnaire: {
            fullName: onboardingDraft.fullName,
            cvLanguage: onboardingDraft.cvLanguage,
            spokenLanguages: onboardingDraft.spokenLanguages,
            targetRole: onboardingDraft.targetRole,
            roleContext: onboardingDraft.roleContext,
            jobDescription: onboardingDraft.jobDescription,
            oldCvText: onboardingDraft.oldCvText,
            linkedInText: onboardingDraft.linkedInText,
            cvGoals: onboardingDraft.cvGoals,
            cvHighlights: onboardingDraft.cvHighlights,
            missingDetails: onboardingDraft.missingDetails,
            questions: questionSet.questions,
            answers: questionAnswers
          },
          currentDraft,
          sectionType: 'headline',
          projectId: ACTIVE_PROJECT_ID,
          userId: user?.sessionType === 'authenticated' ? user.id : undefined
        })
      });

      if (!response.ok) {
        throw new Error('Headline regeneration failed');
      }

      const data = (await response.json()) as { item: { headline?: string } };

      if (data.item.headline) {
        pushHeadlineVersion(data.item.headline);
        updateDraft((current) => ({
          ...current,
          personalInfo: {
            ...current.personalInfo,
            headline: data.item.headline ?? current.personalInfo.headline
          }
        }));
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'We could not regenerate the headline right now.'
      );
    } finally {
      setIsRegeneratingHeadline(false);
    }
  };

  const handleRegenerateExperience = async (experienceId: string) => {
    const { currentDraft, questionSet, questionAnswers } = await loadRewriteContext();
    const experienceItem = currentDraft.experience.find((item) => item.id === experienceId);

    if (!questionSet || !questionAnswers.length || !experienceItem) {
      setErrorMessage('We need the saved questions and answers before regenerating this section.');
      return;
    }

    setRegeneratingExperienceId(experienceId);
    setErrorMessage('');

    try {
      const response = await fetch('http://localhost:4000/api/ai/cv-section-enhance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          questionnaire: {
            fullName: onboardingDraft.fullName,
            cvLanguage: onboardingDraft.cvLanguage,
            spokenLanguages: onboardingDraft.spokenLanguages,
            targetRole: onboardingDraft.targetRole,
            roleContext: onboardingDraft.roleContext,
            jobDescription: onboardingDraft.jobDescription,
            oldCvText: onboardingDraft.oldCvText,
            linkedInText: onboardingDraft.linkedInText,
            cvGoals: onboardingDraft.cvGoals,
            cvHighlights: onboardingDraft.cvHighlights,
            missingDetails: onboardingDraft.missingDetails,
            questions: questionSet.questions,
            answers: questionAnswers
          },
          currentDraft,
          sectionType: 'experience',
          experienceItem,
          projectId: ACTIVE_PROJECT_ID,
          userId: user?.sessionType === 'authenticated' ? user.id : undefined
        })
      });

      if (!response.ok) {
        throw new Error('Experience rewrite failed');
      }

      const data = (await response.json()) as {
        item: { experienceItem?: GeneratedCvDraft['experience'][number] };
      };

      if (data.item.experienceItem) {
        pushExperienceVersion(experienceId, experienceItem, data.item.experienceItem);
        updateDraft((current) => ({
          ...current,
          experience: current.experience.map((item) =>
            item.id === experienceId ? (data.item.experienceItem ?? item) : item
          )
        }));
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'We could not regenerate this experience section right now.'
      );
    } finally {
      setRegeneratingExperienceId(null);
    }
  };

  return (
    <main className="project-page">
      <section className="hero-card hero-card--compact">
        <div className="hero-card__content">
          <p className="eyebrow">CV draft</p>
          <h1 className="hero-card__title">Generated draft for {projectId}</h1>
          <p className="hero-card__text">
            This is the first editable CV draft. We are showing the main recruiter-facing content first and
            keeping AI uncertainty notes secondary.
          </p>
          {isDevelopment && aiUsage ? (
            <p className="hero-card__text">
              Dev token tracking: {aiUsage.llmCalls} calls · {aiUsage.tokensIn.toLocaleString()} in ·{' '}
              {aiUsage.tokensOut.toLocaleString()} out · ${aiUsage.estimatedCostUsd.toFixed(4)} estimated
            </p>
          ) : null}
          <div className="button-row">
            <button
              className="button button--secondary"
              disabled={isSavingDraft}
              onClick={() => {
                void handleSaveDraft();
              }}
              type="button"
            >
              {isSavingDraft ? 'Saving CV...' : 'Save CV'}
            </button>
            <button
              className="button button--secondary"
              disabled={isRegeneratingDraft}
              onClick={() => {
                void handleRegenerateDraft();
              }}
              type="button"
            >
              {isRegeneratingDraft ? 'Regenerating CV...' : 'Regenerate CV'}
            </button>
            <Link className="button button--primary" href={`/app/projects/${projectId}/export`}>
              Export PDF
            </Link>
            <Link className="button button--secondary" href="/app/update">
              Regenerate based on job offer
            </Link>
          </div>
          {errorMessage ? <p className="form-error">{errorMessage}</p> : null}
          {saveMessage ? <p className="draft-save-message">{saveMessage}</p> : null}
        </div>
      </section>

      <div className="card-grid">
        <article className="card">
          <h2 className="card__title">Profile</h2>
          <div className="draft-identity">
            <h3 className="draft-identity__name">
              {personalInfo.fullName || onboardingDraft.fullName || 'Name pending'}
            </h3>
            <TextField
              label="Headline"
              onChange={(event) =>
                updateDraft((current) => ({
                  ...current,
                  personalInfo: {
                    ...current.personalInfo,
                    headline: event.target.value
                  }
                }))
              }
              placeholder="Add or fix the profile headline"
              value={personalInfo.headline || ''}
            />
            <div className="draft-version-control">
              <button
                aria-label="Previous headline version"
                className="draft-version-control__nav"
                disabled={!headlineVersions || headlineVersions.index <= 0 || isRegeneratingHeadline}
                onClick={() => applyHeadlineVersion('previous')}
                type="button"
              >
                {'<'}
              </button>
              <button
                className="draft-version-control__action"
                disabled={isRegeneratingHeadline}
                onClick={() => {
                  void handleRegenerateHeadline();
                }}
                type="button"
              >
                <RetryIcon />
                <span>{isRegeneratingHeadline ? 'Regenerating...' : 'Regenerate text'}</span>
              </button>
              <button
                aria-label="Next headline version"
                className="draft-version-control__nav"
                disabled={
                  !headlineVersions ||
                  headlineVersions.index >= headlineVersions.versions.length - 1 ||
                  isRegeneratingHeadline
                }
                onClick={() => applyHeadlineVersion('next')}
                type="button"
              >
                {'>'}
              </button>
            </div>
            {identityLine.length ? <p className="draft-identity__meta">{identityLine.join(' · ')}</p> : null}
            {linksLine.length ? <p className="draft-identity__meta">{linksLine.join(' · ')}</p> : null}
          </div>
          <div className="draft-section">
            <div className="draft-version-control">
              <button
                aria-label="Previous summary version"
                className="draft-version-control__nav"
                disabled={!summaryVersions || summaryVersions.index <= 0 || isRegeneratingSummary}
                onClick={() => applySummaryVersion('previous')}
                type="button"
              >
                {'<'}
              </button>
              <button
                className="draft-version-control__action"
                disabled={isRegeneratingSummary}
                onClick={() => {
                  void handleRegenerateSummary();
                }}
                type="button"
              >
                <RetryIcon />
                <span>{isRegeneratingSummary ? 'Regenerating...' : 'Regenerate text'}</span>
              </button>
              <button
                aria-label="Next summary version"
                className="draft-version-control__nav"
                disabled={
                  !summaryVersions ||
                  summaryVersions.index >= summaryVersions.versions.length - 1 ||
                  isRegeneratingSummary
                }
                onClick={() => applySummaryVersion('next')}
                type="button"
              >
                {'>'}
              </button>
            </div>
            <TextArea
              hint="You can rewrite this directly if the generated version feels mixed, weak, or incomplete."
              label="Summary"
              onChange={(event) =>
                updateDraft((current) => ({
                  ...current,
                  summary: event.target.value
                }))
              }
              rows={7}
              value={visibleSummary}
            />
          </div>
        </article>

        <article className="card">
          <h2 className="card__title">Experience</h2>
          {safeExperience.length ? (
            <div className="draft-section-list">
              {safeExperience.map((item, index) => (
                <section className="draft-role" key={item.id ?? `experience-${index}`}>
                  <div className="draft-role__header">
                    <TextField
                      label="Job title"
                      onChange={(event) =>
                        updateDraft((current) => ({
                          ...current,
                          experience: current.experience.map((experienceItem) =>
                            experienceItem.id === item.id
                              ? {
                                  ...experienceItem,
                                  role: event.target.value
                                }
                              : experienceItem
                          )
                        }))
                      }
                      placeholder="Add or fix the role title"
                      value={item.role || ''}
                    />
                    <TextField
                      label="Company"
                      onChange={(event) =>
                        updateDraft((current) => ({
                          ...current,
                          experience: current.experience.map((experienceItem) =>
                            experienceItem.id === item.id
                              ? {
                                  ...experienceItem,
                                  company: event.target.value
                                }
                              : experienceItem
                          )
                        }))
                      }
                      placeholder="Add company name"
                      value={item.company || ''}
                    />
                    <div className="draft-role__details draft-role__details--education">
                      <TextField
                        label="Start date"
                        onChange={(event) =>
                          updateDraft((current) => ({
                            ...current,
                            experience: current.experience.map((experienceItem) =>
                              experienceItem.id === item.id
                                ? {
                                    ...experienceItem,
                                    startDate: event.target.value
                                  }
                                : experienceItem
                            )
                          }))
                        }
                        placeholder="e.g. 2024-11"
                        value={item.startDate || ''}
                      />
                      <TextField
                        label="End date"
                        onChange={(event) =>
                          updateDraft((current) => ({
                            ...current,
                            experience: current.experience.map((experienceItem) =>
                              experienceItem.id === item.id
                                ? {
                                    ...experienceItem,
                                    endDate: event.target.value
                                  }
                                : experienceItem
                            )
                          }))
                        }
                        placeholder={item.current ? 'Present' : 'e.g. 2025-03'}
                        value={item.endDate || ''}
                      />
                      <TextField
                        label="Location"
                        onChange={(event) =>
                          updateDraft((current) => ({
                            ...current,
                            experience: current.experience.map((experienceItem) =>
                              experienceItem.id === item.id
                                ? {
                                    ...experienceItem,
                                    location: event.target.value
                                  }
                                : experienceItem
                            )
                          }))
                        }
                        placeholder="Add location"
                        value={item.location || ''}
                      />
                    </div>
                  </div>
                  <div className="draft-version-control">
                    <button
                      aria-label="Previous experience version"
                      className="draft-version-control__nav"
                      disabled={
                        !experienceVersions[item.id] ||
                        experienceVersions[item.id].index <= 0 ||
                        regeneratingExperienceId === item.id
                      }
                      onClick={() => applyExperienceVersion(item.id, 'previous')}
                      type="button"
                    >
                      {'<'}
                    </button>
                    <button
                      className="draft-version-control__action"
                      disabled={regeneratingExperienceId === item.id}
                      onClick={() => {
                        void handleRegenerateExperience(item.id);
                      }}
                      type="button"
                    >
                      <RetryIcon />
                      <span>
                        {regeneratingExperienceId === item.id ? 'Regenerating...' : 'Regenerate text'}
                      </span>
                    </button>
                    <button
                      aria-label="Next experience version"
                      className="draft-version-control__nav"
                      disabled={
                        !experienceVersions[item.id] ||
                        experienceVersions[item.id].index >=
                          experienceVersions[item.id].versions.length - 1 ||
                        regeneratingExperienceId === item.id
                      }
                      onClick={() => applyExperienceVersion(item.id, 'next')}
                      type="button"
                    >
                      {'>'}
                    </button>
                  </div>
                  {Array.isArray(item.achievements) && item.achievements.length ? (
                    <TextArea
                      className="field__textarea--compact"
                      hint="Edit one bullet per line."
                      label="Experience bullets"
                      onBlur={() =>
                        updateDraft((current) => ({
                          ...current,
                          experience: current.experience.map((experienceItem) =>
                            experienceItem.id === item.id
                              ? {
                                  ...experienceItem,
                                  achievements: (experienceAchievementValues[item.id] ?? '')
                                    .split(/\r?\n/)
                                    .map((achievement) => achievement.trim())
                                    .filter(Boolean)
                                }
                              : experienceItem
                          )
                        }))
                      }
                      onChange={(event) =>
                        setExperienceAchievementValues((current) => ({
                          ...current,
                          [item.id]: event.target.value
                        }))
                      }
                      rows={5}
                      value={experienceAchievementValues[item.id] ?? item.achievements.join('\n')}
                    />
                  ) : (
                    <TextArea
                      className="field__textarea--compact"
                      hint="Add one bullet per line."
                      label="Experience bullets"
                      onBlur={() =>
                        updateDraft((current) => ({
                          ...current,
                          experience: current.experience.map((experienceItem) =>
                            experienceItem.id === item.id
                              ? {
                                  ...experienceItem,
                                  achievements: (experienceAchievementValues[item.id] ?? '')
                                    .split(/\r?\n/)
                                    .map((achievement) => achievement.trim())
                                    .filter(Boolean)
                                }
                              : experienceItem
                          )
                        }))
                      }
                      onChange={(event) =>
                        setExperienceAchievementValues((current) => ({
                          ...current,
                          [item.id]: event.target.value
                        }))
                      }
                      rows={5}
                      value={experienceAchievementValues[item.id] ?? ''}
                    />
                  )}
                </section>
              ))}
            </div>
          ) : (
            <p className="card__text">No structured experience returned yet.</p>
          )}
        </article>

        <article className="card">
          <h2 className="card__title">Skills</h2>
          {safeSkills.length ? (
            <div className="draft-section-list">
              {safeSkills.map((group, index) => (
                <section className="draft-skill-group" key={group?.id ?? `skill-group-${index}`}>
                  <TextField
                    label="Skill group"
                    onChange={(event) =>
                      updateDraft((current) => ({
                        ...current,
                        skills: current.skills.map((skillGroup) =>
                          skillGroup.id === group.id
                            ? {
                                ...skillGroup,
                                name: event.target.value
                              }
                            : skillGroup
                        )
                      }))
                    }
                    placeholder="Add skill group title"
                    value={group?.name || ''}
                  />
                  <div className="field">
                    <span className="field__label">Skills</span>
                    <span className="field__hint">
                      Edit each chip directly, remove the ones you do not want, or add a new skill.
                    </span>
                    {Array.isArray(group?.items) && group.items.length ? (
                      <div className="draft-skill-chips">
                        {group.items.map((skillItem, skillIndex) => (
                          <div className="draft-skill-chip" key={`${group.id ?? index}-${skillIndex}`}>
                            <input
                              className="draft-skill-chip__input"
                              onChange={(event) =>
                                updateDraft((current) => ({
                                  ...current,
                                  skills: current.skills.map((skillGroup) =>
                                    skillGroup.id === group.id
                                      ? {
                                          ...skillGroup,
                                          items: skillGroup.items.map((itemValue, itemIndex) =>
                                            itemIndex === skillIndex ? event.target.value : itemValue
                                          )
                                        }
                                      : skillGroup
                                  )
                                }))
                              }
                              value={skillItem}
                            />
                            <button
                              aria-label={`Remove ${skillItem}`}
                              className="draft-skill-chip__remove"
                              onClick={() =>
                                updateDraft((current) => ({
                                  ...current,
                                  skills: current.skills.map((skillGroup) =>
                                    skillGroup.id === group.id
                                      ? {
                                          ...skillGroup,
                                          items: skillGroup.items.filter((_, itemIndex) => itemIndex !== skillIndex)
                                        }
                                      : skillGroup
                                  )
                                }))
                              }
                              type="button"
                            >
                              x
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="card__text">No skills in this group yet.</p>
                    )}
                    <div className="draft-skill-add">
                      <input
                        className="field__input draft-skill-add__input"
                        onChange={(event) =>
                          setNewSkillValues((current) => ({
                            ...current,
                            [group.id]: event.target.value
                          }))
                        }
                        onKeyDown={(event) => {
                          if (event.key !== 'Enter') {
                            return;
                          }

                          event.preventDefault();

                          const nextSkill = (newSkillValues[group.id] ?? '').trim();

                          if (!nextSkill) {
                            return;
                          }

                          updateDraft((current) => ({
                            ...current,
                            skills: current.skills.map((skillGroup) =>
                              skillGroup.id === group.id
                                ? {
                                    ...skillGroup,
                                    items: Array.from(new Set([...skillGroup.items, nextSkill]))
                                  }
                                : skillGroup
                            )
                          }));
                          setNewSkillValues((current) => ({
                            ...current,
                            [group.id]: ''
                          }));
                        }}
                        placeholder="Add a new skill and press Enter"
                        value={newSkillValues[group.id] ?? ''}
                      />
                      <button
                        className="button button--secondary"
                        onClick={() => {
                          const nextSkill = (newSkillValues[group.id] ?? '').trim();

                          if (!nextSkill) {
                            return;
                          }

                          updateDraft((current) => ({
                            ...current,
                            skills: current.skills.map((skillGroup) =>
                              skillGroup.id === group.id
                                ? {
                                    ...skillGroup,
                                    items: Array.from(new Set([...skillGroup.items, nextSkill]))
                                  }
                                : skillGroup
                            )
                          }));
                          setNewSkillValues((current) => ({
                            ...current,
                            [group.id]: ''
                          }));
                        }}
                        type="button"
                      >
                        Add skill
                      </button>
                    </div>
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <p className="card__text">No skills generated yet.</p>
          )}
        </article>

        <article className="card">
          <h2 className="card__title">Education & languages</h2>
          <div className="draft-section-list">
            {safeEducation.length ? (
              safeEducation.map((item, index) => (
                <section className="draft-role" key={item.id ?? `education-${index}`}>
                  <div className="draft-role__header draft-role__header--stacked">
                    <TextField
                      label="Degree"
                      onChange={(event) =>
                        updateDraft((current) => ({
                          ...current,
                          education: current.education.map((educationItem) =>
                            educationItem.id === item.id
                              ? {
                                  ...educationItem,
                                  degree: event.target.value
                                }
                              : educationItem
                          )
                        }))
                      }
                      placeholder="Add or fix the degree title"
                      value={item.degree || ''}
                    />
                    <TextField
                      label="School"
                      onChange={(event) =>
                        updateDraft((current) => ({
                          ...current,
                          education: current.education.map((educationItem) =>
                            educationItem.id === item.id
                              ? {
                                  ...educationItem,
                                  school: event.target.value
                                }
                              : educationItem
                          )
                        }))
                      }
                      placeholder="Add school or institution"
                      value={item.school || ''}
                    />
                    <div className="draft-role__details draft-role__details--stacked">
                      <TextField
                        label="Start date"
                        onChange={(event) =>
                          updateDraft((current) => ({
                            ...current,
                            education: current.education.map((educationItem) =>
                              educationItem.id === item.id
                                ? {
                                    ...educationItem,
                                    startDate: event.target.value
                                  }
                                : educationItem
                            )
                          }))
                        }
                        placeholder="e.g. 2018"
                        value={item.startDate || ''}
                      />
                      <TextField
                        label="End date"
                        onChange={(event) =>
                          updateDraft((current) => ({
                            ...current,
                            education: current.education.map((educationItem) =>
                              educationItem.id === item.id
                                ? {
                                    ...educationItem,
                                    endDate: event.target.value
                                  }
                                : educationItem
                            )
                          }))
                        }
                        placeholder="e.g. 2022"
                        value={item.endDate || ''}
                      />
                      <TextArea
                        className="field__textarea--compact"
                        hint="Optional details such as honors, focus area, or relevant notes."
                        label="Details"
                        onChange={(event) =>
                          updateDraft((current) => ({
                            ...current,
                            education: current.education.map((educationItem) =>
                              educationItem.id === item.id
                                ? {
                                    ...educationItem,
                                    details: event.target.value
                                      .split(/\r?\n|,|·/)
                                      .map((detail) => detail.trim())
                                      .filter(Boolean)
                                }
                                : educationItem
                            )
                          }))
                        }
                        rows={3}
                        value={Array.isArray(item.details) ? item.details.join('\n') : ''}
                      />
                    </div>
                  </div>
                </section>
              ))
            ) : (
              <p className="card__text">No education entries returned yet.</p>
            )}

            {safeLanguages.length ? (
              <section className="draft-skill-group">
                <h3 className="draft-section__title">Languages</h3>
                <p className="card__text">{safeLanguages.join(' · ')}</p>
              </section>
            ) : null}
          </div>
        </article>
      </div>

      {safeNotes.length ? (
        <section className="card draft-notes">
          <h2 className="card__title">AI review notes</h2>
          <div className="stack-list">
            {safeNotes.map((note, index) => (
              <span key={`${note}-${index}`}>{note}</span>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
