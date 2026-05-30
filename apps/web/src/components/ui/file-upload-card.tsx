"use client";

import { useRef } from "react";

interface Props {
  title: string;
  text: string;
  accept?: string;
  fileName?: string;
  onFileSelect?: (file: File | null) => void;
}

export function FileUploadCard({ title, text, accept, fileName, onFileSelect }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="upload-card">
      <input
        accept={accept}
        className="upload-card__input"
        onChange={(event) => onFileSelect?.(event.target.files?.[0] ?? null)}
        ref={inputRef}
        type="file"
      />
      <div className="upload-card__icon">+</div>
      <strong className="upload-card__title">{title}</strong>
      <p className="upload-card__text">{text}</p>
      <button
        className="upload-card__action"
        onClick={() => inputRef.current?.click()}
        type="button"
      >
        {fileName ? "Replace file" : "Choose file"}
      </button>
      {fileName ? <span className="upload-card__file-name">{fileName}</span> : null}
    </div>
  );
}
