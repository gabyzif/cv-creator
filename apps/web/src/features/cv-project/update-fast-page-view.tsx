"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUploadCard } from "../../components/ui/file-upload-card";
import { SelectField } from "../../components/ui/select-field";
import { TextArea } from "../../components/ui/text-area";
import { TextField } from "../../components/ui/text-field";
import {
  defaultOnboardingDraft,
  loadOnboardingDraft,
  saveOnboardingDraft,
  type OnboardingDraft
} from "../onboarding/onboarding-storage";

const cvLanguageOptions = [
  { label: "English", value: "English" },
  { label: "Spanish", value: "Spanish" },
  { label: "Catalan", value: "Catalan" },
  { label: "French", value: "French" },
  { label: "German", value: "German" },
  { label: "Italian", value: "Italian" },
  { label: "Portuguese", value: "Portuguese" }
];

export function UpdateFastPageView() {
  const router = useRouter();
  const [draft, setDraft] = useState<OnboardingDraft>(defaultOnboardingDraft);
  const [hasHydratedDraft, setHasHydratedDraft] = useState(false);
  const [selectedCvFile, setSelectedCvFile] = useState<File | null>(null);

  useEffect(() => {
    setDraft(loadOnboardingDraft());
    setHasHydratedDraft(true);
  }, []);

  useEffect(() => {
    if (!hasHydratedDraft) {
      return;
    }

    saveOnboardingDraft(draft);
  }, [draft, hasHydratedDraft]);

  const updateDraft = <K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) => {
    setDraft((current) => ({
      ...current,
      [key]: value
    }));
  };

  return (
    <main className="flow-page">
      <section className="question-card">
        <p className="eyebrow">Update CV · Fast mode</p>
        <h1 className="question-card__title">Bring in the current version first.</h1>
        <p className="question-card__text">
          This short update path focuses on what should be strengthened, clarified, or modernized
          in the current CV.
        </p>
        <div className="form-stack">
          <TextField
            hint="We use this when the current CV text does not make the candidate's name explicit enough."
            label="Full name"
            onChange={(event) => updateDraft("fullName", event.target.value)}
            placeholder="e.g. Gabriela Zifferman"
            value={draft.fullName}
          />
          <SelectField
            hint="Choose the language you want the updated CV to be written in."
            label="CV language"
            onChange={(event) => updateDraft("cvLanguage", event.target.value)}
            options={cvLanguageOptions}
            value={draft.cvLanguage}
          />
          <FileUploadCard
            accept=".pdf,.doc,.docx,.txt"
            fileName={selectedCvFile?.name ?? draft.uploadedFileName}
            onFileSelect={(file) => {
              setSelectedCvFile(file);
              updateDraft("uploadedFileName", file?.name ?? "");
            }}
            text="Upload a PDF, DOC, DOCX, or TXT version of the CV you want to improve."
            title="Upload existing CV"
          />
          <TextField
            label="Ideal job"
            onChange={(event) => updateDraft("targetRole", event.target.value)}
            placeholder="e.g. Senior Operations Manager"
            value={draft.targetRole}
          />
          <TextArea
            hint="Paste the current CV or profile text if the upload is not enough."
            label="Current CV or profile text"
            onChange={(event) => updateDraft("oldCvText", event.target.value)}
            placeholder="Paste the current version here..."
            rows={10}
            value={draft.oldCvText}
          />
          <TextField
            hint="Optional. Add them here if the current CV does not show them clearly."
            label="Languages spoken"
            onChange={(event) => updateDraft("spokenLanguages", event.target.value)}
            placeholder="e.g. Spanish, Catalan, English"
            value={draft.spokenLanguages}
          />
          <TextArea
            hint="Say what should be improved in this update."
            label="What should this updated CV improve?"
            onChange={(event) => updateDraft("missingDetails", event.target.value)}
            placeholder="e.g. stronger achievements, better summary, clearer leadership scope..."
            rows={6}
            value={draft.missingDetails}
          />
        </div>
      </section>

      <div className="bottom-action-bar">
        <Link className="button button--secondary" href="/app/update">
          Back
        </Link>
        <button
          className="button button--primary"
          onClick={() => router.push("/app/update/fast/questions")}
          type="button"
        >
          Continue to 3 questions
        </button>
      </div>
    </main>
  );
}
