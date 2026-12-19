
"use client";

import { useRef, useState } from "react";

type ActionStatus = {
  type: "success" | "error" | "info";
  message: string;
};

const MAX_DATABASE_FILE_SIZE = 50 * 1024 * 1024;
const MAX_MEDIA_FILE_SIZE = 4 * 1024 * 1024;

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileName(response: Response, fallback: string) {
  const disposition = response.headers.get("content-disposition");
  const match = disposition?.match(/filename="?([^";]+)"?/i);
  return match?.[1] || fallback;
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function readError(response: Response) {
  try {
    const data = await response.json();
    return typeof data.message === "string"
      ? data.message
      : "Request সম্পন্ন করা যায়নি।";
  } catch {
    return "Server থেকে সঠিক Response পাওয়া যায়নি।";
  }
}

export function BackupActions() {
  const databaseInputRef = useRef<HTMLInputElement>(null);
  const mediaInputRef = useRef<HTMLInputElement>(null);

  const [databaseDownloading, setDatabaseDownloading] = useState(false);
  const [databaseRestoring, setDatabaseRestoring] = useState(false);
  const [mediaDownloading, setMediaDownloading] = useState(false);
  const [mediaRestoring, setMediaRestoring] = useState(false);

  const [databaseStatus, setDatabaseStatus] =
    useState<ActionStatus | null>(null);
  const [mediaStatus, setMediaStatus] =
    useState<ActionStatus | null>(null);

  const busy =
    databaseDownloading ||
    databaseRestoring ||
    mediaDownloading ||
    mediaRestoring;

  async function downloadDatabaseBackup() {
    setDatabaseDownloading(true);
    setDatabaseStatus({
      type: "info",
      message: "Database Backup তৈরি হচ্ছে। অনুগ্রহ করে অপেক্ষা করুন...",
    });

    try {
      const response = await fetch("/api/admin/backup", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const blob = await response.blob();
      const fileName = getFileName(
        response,
        "dimension-nexus-database-backup.json"
      );

      downloadBlob(blob, fileName);

      setDatabaseStatus({
        type: "success",
        message: `Database Backup Download শুরু হয়েছে। File Size: ${formatSize(blob.size)}।`,
      });
    } catch (error) {
      setDatabaseStatus({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Database Backup Download করা যায়নি।",
      });
    } finally {
      setDatabaseDownloading(false);
    }
  }

  async function restoreDatabaseBackup(file: File) {
    if (file.size > MAX_DATABASE_FILE_SIZE) {
      setDatabaseStatus({
        type: "error",
        message: "Database Backup ফাইল সর্বোচ্চ 50 MB হতে পারবে।",
      });
      return;
    }

    if (!file.name.toLowerCase().endsWith(".json")) {
      setDatabaseStatus({
        type: "error",
        message: "শুধুমাত্র JSON Database Backup ফাইল নির্বাচন করুন।",
      });
      return;
    }

    if (
      !window.confirm(
        "আপনি কি এই Database Backup Restore করতে চান? Restore করার সময় নতুন রেকর্ড যোগ হবে। একই ID-র বিদ্যমান রেকর্ড পরিবর্তন বা মুছে ফেলা হবে না।"
      )
    ) {
      return;
    }

    setDatabaseRestoring(true);
    setDatabaseStatus({
      type: "info",
      message: "Database Restore চলছে। এই সময়ে পেজ বন্ধ করবেন না...",
    });

    try {
      const content = await file.text();

      let backup: unknown;

      try {
        backup = JSON.parse(content);
      } catch {
        throw new Error("নির্বাচিত ফাইলটি Valid JSON নয়।");
      }

      const response = await fetch("/api/admin/backup", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(backup),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(
          typeof result?.message === "string"
            ? result.message
            : "Database Restore সম্পন্ন করা যায়নি।"
        );
      }

      setDatabaseStatus({
        type: "success",
        message:
          `${result.message || "Database Restore সম্পন্ন হয়েছে।"} ` +
          `Restored: ${result.restoredRecords ?? 0}, ` +
          `Skipped: ${result.skippedRecords ?? 0}.`,
      });
    } catch (error) {
      setDatabaseStatus({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Database Restore ব্যর্থ হয়েছে।",
      });
    } finally {
      setDatabaseRestoring(false);
      if (databaseInputRef.current) {
        databaseInputRef.current.value = "";
      }
    }
  }

  async function downloadMediaBackup() {
    setMediaDownloading(true);
    setMediaStatus({
      type: "info",
      message:
        "Media Backup তৈরি হচ্ছে। মোট মূল Image Size 2 MB-এর মধ্যে থাকতে হবে...",
    });

    try {
      const response = await fetch("/api/admin/backup/media", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "export" }),
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const blob = await response.blob();

      if (blob.size > MAX_MEDIA_FILE_SIZE) {
        throw new Error(
          "তৈরি হওয়া Media Backup JSON 4 MB সীমা অতিক্রম করেছে।"
        );
      }

      const fileName = getFileName(
        response,
        "dimension-nexus-media-backup.json"
      );

      downloadBlob(blob, fileName);

      setMediaStatus({
        type: "success",
        message: `Media Backup Download শুরু হয়েছে। File Size: ${formatSize(blob.size)}।`,
      });
    } catch (error) {
      setMediaStatus({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Media Backup Download করা যায়নি।",
      });
    } finally {
      setMediaDownloading(false);
    }
  }

  async function restoreMediaBackup(file: File) {
    if (file.size > MAX_MEDIA_FILE_SIZE) {
      setMediaStatus({
        type: "error",
        message: "Media Backup JSON ফাইল সর্বোচ্চ 4 MB হতে পারবে।",
      });
      return;
    }

    if (!file.name.toLowerCase().endsWith(".json")) {
      setMediaStatus({
        type: "error",
        message: "শুধুমাত্র JSON Media Backup ফাইল নির্বাচন করুন।",
      });
      return;
    }

    if (
      !window.confirm(
        "আপনি কি এই Media Backup Restore করতে চান? আগে সংশ্লিষ্ট Database Backup Restore করা থাকা প্রয়োজন।"
      )
    ) {
      return;
    }

    setMediaRestoring(true);
    setMediaStatus({
      type: "info",
      message: "Media Restore চলছে। Image-এর সংখ্যা অনুযায়ী সময় লাগতে পারে...",
    });

    try {
      const content = await file.text();

      let backup: unknown;

      try {
        backup = JSON.parse(content);
      } catch {
        throw new Error("নির্বাচিত ফাইলটি Valid JSON নয়।");
      }

      if (
        !backup ||
        typeof backup !== "object" ||
        Array.isArray(backup)
      ) {
        throw new Error("Media Backup ফাইলের Format সঠিক নয়।");
      }

      const response = await fetch("/api/admin/backup/media", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(backup as Record<string, unknown>),
          action: "restore",
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(
          typeof result?.message === "string"
            ? result.message
            : "Media Restore সম্পন্ন করা যায়নি।"
        );
      }

      const errorSummary =
        Array.isArray(result.errors) && result.errors.length > 0
          ? ` কিছু Error: ${result.errors.slice(0, 3).join(" | ")}`
          : "";

      setMediaStatus({
        type: result.failed > 0 ? "error" : "success",
        message:
          `${result.message || "Media Restore সম্পন্ন হয়েছে।"} ` +
          `Restored: ${result.restored ?? 0}, ` +
          `Failed: ${result.failed ?? 0}.` +
          errorSummary,
      });
    } catch (error) {
      setMediaStatus({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Media Restore ব্যর্থ হয়েছে।",
      });
    } finally {
      setMediaRestoring(false);
      if (mediaInputRef.current) {
        mediaInputRef.current.value = "";
      }
    }
  }

  function statusClass(status: ActionStatus["type"]) {
    if (status === "success") {
      return "border-emerald-700/50 bg-emerald-950/30 text-emerald-300";
    }

    if (status === "error") {
      return "border-red-700/50 bg-red-950/30 text-red-300";
    }

    return "border-cyan-800/50 bg-cyan-950/30 text-cyan-200";
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-cyan-800/50 bg-slate-900 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-950 text-sm font-bold text-cyan-300">
            DB
          </div>
          <div>
            <h3 className="font-semibold text-white">
              Database Backup & Restore
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Database records-এর JSON backup তৈরি ও restore করুন।
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={downloadDatabaseBackup}
            disabled={busy}
            className="flex min-h-12 items-center justify-center rounded-xl bg-cyan-500 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {databaseDownloading
              ? "Preparing Backup..."
              : "Download Database Backup"}
          </button>

          <button
            type="button"
            onClick={() => databaseInputRef.current?.click()}
            disabled={busy}
            className="flex min-h-12 items-center justify-center rounded-xl border border-cyan-700 bg-cyan-950/50 px-4 py-3 text-sm font-bold text-cyan-200 transition hover:bg-cyan-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {databaseRestoring
              ? "Restoring Database..."
              : "Restore Database Backup"}
          </button>
        </div>

        <input
          ref={databaseInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void restoreDatabaseBackup(file);
          }}
        />

        {databaseStatus && (
          <p
            role="status"
            aria-live="polite"
            className={`mt-4 break-words rounded-xl border p-3 text-sm leading-6 ${statusClass(databaseStatus.type)}`}
          >
            {databaseStatus.message}
          </p>
        )}

        <p className="mt-3 text-xs leading-5 text-slate-400">
          সর্বোচ্চ Restore ফাইল Size 50 MB। Restore একটি Safe Merge প্রক্রিয়া:
          বিদ্যমান রেকর্ড মুছে ফেলা বা একই ID-র রেকর্ড overwrite করা হবে না।
          Admin password ও session credentials Restore করা হয় না।
        </p>
      </section>

      <section className="rounded-2xl border border-blue-800/50 bg-slate-900 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-950 text-sm font-bold text-blue-300">
            IMG
          </div>
          <div>
            <h3 className="font-semibold text-white">
              Media Backup & Restore
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Media Library-এর Image files backup ও restore করুন।
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={downloadMediaBackup}
            disabled={busy}
            className="flex min-h-12 items-center justify-center rounded-xl bg-blue-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {mediaDownloading ? "Preparing Media..." : "Download Media Backup"}
          </button>

          <button
            type="button"
            onClick={() => mediaInputRef.current?.click()}
            disabled={busy}
            className="flex min-h-12 items-center justify-center rounded-xl border border-blue-700 bg-blue-950/50 px-4 py-3 text-sm font-bold text-blue-200 transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {mediaRestoring ? "Restoring Media..." : "Restore Media Backup"}
          </button>
        </div>

        <input
          ref={mediaInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void restoreMediaBackup(file);
          }}
        />

        {mediaStatus && (
          <p
            role="status"
            aria-live="polite"
            className={`mt-4 break-words rounded-xl border p-3 text-sm leading-6 ${statusClass(mediaStatus.type)}`}
          >
            {mediaStatus.message}
          </p>
        )}

        <div className="mt-3 space-y-1 text-xs leading-5 text-slate-400">
          <p>
            Media Restore-এর আগে Database Backup Restore করুন।
          </p>
          <p>
            একটি Media Backup-এ সর্বোচ্চ ১,০০০টি Image এবং মোট মূল Image Size
            সর্বোচ্চ ২ MB হতে পারবে।
          </p>
          <p>
            তৈরি হওয়া বা Restore করা JSON ফাইল সর্বোচ্চ ৪ MB হতে পারবে।
            বড় Media Library-এর সম্পূর্ণ Backup-এর জন্য পরবর্তী সময়ে
            Chunked/Direct Storage ব্যবস্থা প্রয়োজন হবে।
          </p>
        </div>
      </section>

      {busy && (
        <p className="text-center text-xs text-cyan-300" role="status">
          একটি Backup বা Restore কাজ চলছে। কাজ শেষ না হওয়া পর্যন্ত অন্য
          Backup/Restore শুরু করা যাবে না।
        </p>
      )}
    </div>
  );
}
