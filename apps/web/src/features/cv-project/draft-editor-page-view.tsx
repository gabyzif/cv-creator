"use client";

import { useEffect, useState } from "react";
import type { GeneratedCvDraft } from "@cv-upgrader/shared";
import { TextArea } from "../../components/ui/text-area";
import { TextField } from "../../components/ui/text-field";
import { useAuth } from "../auth/auth-provider";
import {
  ACTIVE_PROJECT_ID,
  loadRemoteProjectState,
  saveRemoteProjectState
} from "../../lib/project-state-client";
import {
  saveGeneratedCvDraft,
  loadGeneratedCvDraft,
  loadOnboardingDraft
} from "../onboarding/onboarding-storage";

function getPendingSummary(cvLanguage: string) {
  const normalized = cvLanguage.trim().toLowerCase();

  if (normalized.startsWith("span")) {
    return "Resumen pendiente.";
  }

  if (normalized.startsWith("catal")) {
    return "Resum pendent.";
  }

  if (normalized.startsWith("french")) {
    return "Résumé en attente.";
  }

  if (normalized.startsWith("german")) {
    return "Zusammenfassung ausstehend.";
  }

  if (normalized.startsWith("ital")) {
    return "Riepilogo in sospeso.";
  }

  if (normalized.startsWith("portu")) {
    return "Resumo pendente.";
  }

  return "Summary pending.";
}

function createEditableDraft(onboardingDraft: ReturnType<typeof loadOnboardingDraft>): GeneratedCvDraft {
  return {
    personalInfo: {
      fullName: onboardingDraft.fullName,
      headline: onboardingDraft.targetRole,
      email: "",
      phone: "",
      location: "",
      linkedin: "",
      website: ""
    },
    summary: "",
    experience: [],
    education: [],
    skills: [],
    languages: onboardingDraft.spokenLanguages
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    projects: [],
    certifications: [],
    notes: [],
    source: "fallback"
  };
}

export function DraftEditorPageView({ projectId }: { projectId: string }) {
  const onboardingDraft = loadOnboardingDraft();
  const { user } = useAuth();
  const [draft, setDraft] = useState<GeneratedCvDraft | null>(() => loadGeneratedCvDraft());

  useEffect(() => {
    let isMounted = true;

    if (!user || user.sessionType !== "authenticated") {
      return () => {
        isMounted = false;
      };
    }

    void loadRemoteProjectState(ACTIVE_PROJECT_ID, user.id)
      .then((response) => {
        if (isMounted && response.item?.generatedDraft) {
          setDraft(response.item.generatedDraft);
        }
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, [user]);

  useEffect(() => {
    if (!draft) {
      return;
    }

    saveGeneratedCvDraft(draft);

    if (!user || user.sessionType !== "authenticated") {
      return;
    }

    void saveRemoteProjectState(ACTIVE_PROJECT_ID, {
      userId: user.id,
      generatedDraft: draft
    });
  }, [draft, user]);

  const editableDraft = draft ?? createEditableDraft(onboardingDraft);
  const safeSkills = Array.isArray(editableDraft.skills) ? editableDraft.skills : [];
  const safeNotes = Array.isArray(editableDraft.notes) ? editableDraft.notes : [];
  const safeExperience = Array.isArray(editableDraft.experience) ? editableDraft.experience : [];
  const safeEducation = Array.isArray(editableDraft.education) ? editableDraft.education : [];
  const safeLanguages =
    Array.isArray(editableDraft.languages) && editableDraft.languages.length
      ? editableDraft.languages
      : onboardingDraft.spokenLanguages
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);
  const personalInfo = editableDraft.personalInfo ?? {
    fullName: "",
    headline: "",
    location: "",
    email: "",
    phone: "",
    linkedin: "",
    website: ""
  };
  const visibleSummary =
    editableDraft.summary?.trim() || getPendingSummary(onboardingDraft.cvLanguage);
  const identityLine = [
    personalInfo.location,
    personalInfo.email,
    personalInfo.phone
  ].filter(Boolean);
  const linksLine = [personalInfo.linkedin, personalInfo.website].filter(Boolean);
  const updateDraft = (updater: (current: GeneratedCvDraft) => GeneratedCvDraft) => {
    setDraft((current) => updater(current ?? createEditableDraft(onboardingDraft)));
  };

  return (
    <main className="project-page">
      <section className="hero-card hero-card--compact">
        <div className="hero-card__content">
          <p className="eyebrow">CV draft</p>
          <h1 className="hero-card__title">Generated draft for {projectId}</h1>
          <p className="hero-card__text">
            This is the first editable CV draft. We are showing the main recruiter-facing content
            first and keeping AI uncertainty notes secondary.
          </p>
        </div>
      </section>

      <div className="card-grid">
        <article className="card">
          <h2 className="card__title">Profile</h2>
          <div className="draft-identity">
            <h3 className="draft-identity__name">
              {personalInfo.fullName || onboardingDraft.fullName || "Name pending"}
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
              value={personalInfo.headline || ""}
            />
            {identityLine.length ? (
              <p className="draft-identity__meta">{identityLine.join(" · ")}</p>
            ) : null}
            {linksLine.length ? (
              <p className="draft-identity__meta">{linksLine.join(" · ")}</p>
            ) : null}
          </div>
          <div className="draft-section">
            <h3 className="draft-section__title">Summary</h3>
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
                    <div>
                      <h3 className="draft-role__title">{item.role || "Role pending"}</h3>
                      <p className="draft-role__company">{item.company || "Company pending"}</p>
                    </div>
                    <p className="draft-role__meta">
                      {[item.startDate, item.current ? "Present" : item.endDate, item.location]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  {Array.isArray(item.achievements) && item.achievements.length ? (
                    <ul className="draft-bullets">
                      {item.achievements.map((achievement, achievementIndex) => (
                        <li key={`${item.id ?? index}-${achievementIndex}`}>{achievement}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="card__text">No experience bullets returned yet.</p>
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
                  <h3 className="draft-section__title">{group?.name || "Skills"}</h3>
                  <p className="card__text">
                    {Array.isArray(group?.items) && group.items.length
                      ? group.items.join(" · ")
                      : "No items returned"}
                  </p>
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
                  <div className="draft-role__header">
                    <div>
                      <h3 className="draft-role__title">{item.degree || "Education entry"}</h3>
                      <p className="draft-role__company">{item.school || "School pending"}</p>
                    </div>
                    <p className="draft-role__meta">
                      {[item.startDate, item.endDate].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  {Array.isArray(item.details) && item.details.length ? (
                    <ul className="draft-bullets">
                      {item.details.map((detail, detailIndex) => (
                        <li key={`${item.id ?? index}-${detailIndex}`}>{detail}</li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              ))
            ) : (
              <p className="card__text">No education entries returned yet.</p>
            )}

            {safeLanguages.length ? (
              <section className="draft-skill-group">
                <h3 className="draft-section__title">Languages</h3>
                <p className="card__text">{safeLanguages.join(" · ")}</p>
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
