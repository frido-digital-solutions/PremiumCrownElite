"use client";

import { useCallback, useRef, useState } from "react";
import { FileText, ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

export interface UploadedFile {
  path: string;
  name: string;
  size: number;
}

/**
 * Uploads files to Supabase Storage through the server upload route and
 * exposes the resulting paths through hidden form fields.
 */
export function FileUpload({
  folder,
  name,
  files,
  onChange,
  max = 5,
  accept = "image/*,.pdf",
  label = "Upload files",
  hint,
  error,
  invalid,
  disabled = false,
  required = false,
}: {
  folder: string;
  /** Hidden input name used to submit the stored paths. */
  name: string;
  files: UploadedFile[];
  onChange: (files: UploadedFile[]) => void;
  max?: number;
  accept?: string;
  label?: string;
  hint?: string;
  error?: string;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const upload = useCallback(
    async (fileList: FileList | null) => {
      if (!fileList?.length) return;

      const remaining = max - files.length;
      if (remaining <= 0) {
        setMessage(`You can upload up to ${max} file${max === 1 ? "" : "s"}.`);
        return;
      }

      setUploading(true);
      setMessage(null);

      const uploaded: UploadedFile[] = [];

      for (const file of Array.from(fileList).slice(0, remaining)) {
        const body = new FormData();
        body.append("file", file);
        body.append("folder", folder);

        try {
          const response = await fetch("/api/upload", { method: "POST", body });
          const result = await response.json();

          if (!result.success) {
            setMessage(result.error ?? "The upload failed.");
            continue;
          }

          uploaded.push({
            path: result.data.path,
            name: result.data.name,
            size: result.data.size,
          });
        } catch {
          setMessage("The upload could not be completed.");
        }
      }

      if (uploaded.length) onChange([...files, ...uploaded]);
      setUploading(false);
    },
    [files, folder, max, onChange],
  );

  return (
    <div>
      <div
        className={cn(
          "rounded-card border border-dashed p-4 transition-colors",
          invalid ? "border-danger bg-rose-50/50" : "border-line bg-surface-2",
          disabled && "pointer-events-none opacity-60",
        )}
      >
        <div className="flex flex-col items-center gap-3 py-2 text-center">
          <span className="flex size-10 items-center justify-center rounded-xl bg-surface text-brand-strong">
            {uploading ? (
              <Loader2 className="size-[18px] animate-spin" aria-hidden />
            ) : (
              <Upload className="size-[18px]" aria-hidden />
            )}
          </span>
          <div>
            <p className="text-[13px] font-medium text-body">
              {uploading ? "Uploading…" : label}
            </p>
            <p className="mt-0.5 text-[12px] text-muted">
              {hint ?? `Up to ${max} file${max === 1 ? "" : "s"}, 10 MB each`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              // Clear the native picker before it is opened so selecting the
              // same file twice still fires a change event. The selection is
              // intentionally left in place after each pick.
              if (inputRef.current) inputRef.current.value = "";
              inputRef.current?.click();
            }}
            disabled={uploading || disabled || files.length >= max}
            className="rounded-lg border border-line bg-surface px-3.5 py-2 text-[12.5px] font-medium text-body transition-colors hover:bg-surface-3 disabled:opacity-50"
          >
            Choose files
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept={accept}
          className="sr-only"
          onChange={(event) => {
            void upload(event.target.files);
          }}
        />
      </div>

      {files.map((file) => (
        <input key={file.path} type="hidden" name={name} value={file.path} />
      ))}

      {files.length ? (
        <ul className="mt-3 space-y-2">
          {files.map((file) => (
            <li
              key={file.path}
              className="flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2.5"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-muted">
                {file.name.match(/\.(png|jpe?g|webp|heic)$/i) ? (
                  <ImageIcon className="size-4" aria-hidden />
                ) : (
                  <FileText className="size-4" aria-hidden />
                )}
              </span>
              <span className="min-w-0 flex-1 truncate text-[12.5px] text-body">
                {file.name}
              </span>
              <span className="shrink-0 text-[11px] text-muted tabular">
                {(file.size / 1024).toFixed(0)} KB
              </span>
              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() =>
                  onChange(files.filter((entry) => entry.path !== file.path))
                }
                className="shrink-0 rounded-md p-1.5 text-muted transition-colors hover:bg-rose-50 hover:text-danger"
              >
                <Trash2 className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {message ? (
        <p className="mt-2 text-[12px] font-medium text-danger">{message}</p>
      ) : null}
      {error ? <p className="mt-2 text-[12px] font-medium text-danger">{error}</p> : null}
      {required && !files.length && !error ? (
        <p className="mt-2 text-[12px] text-muted">At least one file is required.</p>
      ) : null}
    </div>
  );
}
