"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

const MAX_FILE_SIZE = 6 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

type UploadResult = {
  name: string;
  success: boolean;
  message: string;
};

type SignResponse = {
  success?: boolean;
  message?: string;
  signedUrl?: string;
  token?: string;
  storageKey?: string;
  storageProvider?: "supabase" | "r2";
  uploadHeaders?: Record<string, string>;
};

async function readJson(response: Response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export function MediaLibraryUploader() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [files, setFiles] = useState<File[]>([]);
  const [altText, setAltText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<
    "success" | "error" | ""
  >("");
  const [results, setResults] = useState<UploadResult[]>([]);

  function chooseFiles(selected: FileList | null) {
    if (!selected || uploading) return;

    const selectedFiles = Array.from(selected);

    for (const file of selectedFiles) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setMessage(
          `${file.name}: শুধু JPEG, PNG, WebP, GIF এবং AVIF Image অনুমোদিত।`
        );
        setMessageType("error");
        return;
      }

      if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
        setMessage(
          `${file.name}: Image-এর Size 6 MB-এর মধ্যে হতে হবে।`
        );
        setMessageType("error");
        return;
      }
    }

    setFiles((current) => {
      const combined = [...current];

      for (const file of selectedFiles) {
        const duplicate = combined.some(
          (item) =>
            item.name === file.name &&
            item.size === file.size &&
            item.lastModified === file.lastModified
        );

        if (!duplicate) combined.push(file);
      }

      return combined;
    });

    setMessage("");
    setMessageType("");
    setResults([]);
  }

  function removeFile(index: number) {
    if (uploading) return;

    setFiles((current) =>
      current.filter((_, itemIndex) => itemIndex !== index)
    );
  }

  async function uploadSingleFile(file: File): Promise<void> {
    const signResponse = await fetch("/api/admin/media", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action: "sign",
        fileName: file.name,
        mimeType: file.type,
        fileSize: file.size,
      }),
    });

    const signData = (await readJson(signResponse)) as
      | SignResponse
      | null;

    const provider = signData?.storageProvider ?? "supabase";

    if (
      !signResponse.ok ||
      !signData?.success ||
      typeof signData.signedUrl !== "string" ||
      typeof signData.storageKey !== "string" ||
      (provider === "supabase" &&
        typeof signData.token !== "string")
    ) {
      throw new Error(
        signData?.message || "Upload URL তৈরি করা যায়নি।"
      );
    }

    let uploadUrl = signData.signedUrl;

    // পুরোনো Supabase signed-upload পদ্ধতি অপরিবর্তিত।
    // R2 presigned URL সরাসরি ব্যবহার হবে।
    if (provider === "supabase") {
      const url = new URL(uploadUrl);
      url.searchParams.set("token", signData.token!);
      uploadUrl = url.toString();
    }

    const storageResponse = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": file.type,
        ...(signData.uploadHeaders ?? {}),
      },
      body: file,
    });

    if (!storageResponse.ok) {
      throw new Error(
        `${file.name}: ${provider.toUpperCase()} Storage Upload ব্যর্থ হয়েছে।`
      );
    }

    const completeResponse = await fetch("/api/admin/media", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action: "complete",
        storageKey: signData.storageKey,
        storageProvider: provider,
        fileName: file.name,
        mimeType: file.type,
        fileSize: file.size,
        altText: altText.trim(),
      }),
    });

    const completeData = await readJson(completeResponse);

    if (
      !completeResponse.ok ||
      !completeData?.success ||
      !completeData.media?.id
    ) {
      throw new Error(
        completeData?.message ||
          `${file.name}: Media Library-তে সংরক্ষণ করা যায়নি।`
      );
    }
  }

  async function uploadFiles() {
    if (uploading || files.length === 0) return;

    const batch = [...files];

    setUploading(true);
    setMessage("");
    setMessageType("");
    setResults([]);

    const successfulFiles = new Set<string>();
    const uploadResults: UploadResult[] = [];

    try {
      for (let index = 0; index < batch.length; index++) {
        const file = batch[index];

        setProgress(
          `Uploading ${index + 1}/${batch.length}: ${file.name}`
        );

        try {
          await uploadSingleFile(file);

          successfulFiles.add(
            `${file.name}-${file.size}-${file.lastModified}`
          );

          uploadResults.push({
            name: file.name,
            success: true,
            message: "Upload সফল হয়েছে।",
          });
        } catch (error) {
          uploadResults.push({
            name: file.name,
            success: false,
            message:
              error instanceof Error
                ? error.message
                : "Upload সম্পন্ন হয়নি।",
          });
        }

        setResults([...uploadResults]);
      }

      const remainingFiles = batch.filter(
        (file) =>
          !successfulFiles.has(
            `${file.name}-${file.size}-${file.lastModified}`
          )
      );

      setFiles(remainingFiles);

      if (remainingFiles.length === 0 && inputRef.current) {
        inputRef.current.value = "";
        setAltText("");
      }

      const successCount = successfulFiles.size;
      const failedCount = remainingFiles.length;

      if (successCount > 0) {
        setMessage(
          `${successCount}টি Image সফলভাবে Media Library-তে যোগ হয়েছে।` +
            (failedCount > 0
              ? ` ${failedCount}টি Image ব্যর্থ হয়েছে; সেগুলো আবার চেষ্টা করতে পারবেন।`
              : "")
        );

        setMessageType("success");
        router.refresh();
      } else {
        setMessage(
          "কোনো Image Upload হয়নি। নিচের error দেখে আবার চেষ্টা করুন।"
        );
        setMessageType("error");
      }
    } finally {
      setUploading(false);
      setProgress("");
    }
  }

  function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  return (
    <section className="ml-upload">
      <div className="ml-upload-heading">
        <div>
          <span className="ml-eyebrow">IMAGE UPLOAD</span>
          <h2>নতুন Image Upload</h2>
          <p>
            আপনার Device থেকে সরাসরি এক বা একাধিক Image
            Media Library-তে Upload করুন।
          </p>
        </div>

        <span className="ml-upload-symbol">＋</span>
      </div>

      <div className="ml-upload-rules">
        <span>JPEG</span>
        <span>PNG</span>
        <span>WebP</span>
        <span>GIF</span>
        <span>AVIF</span>
        <strong>Maximum 6 MB / Image</strong>
      </div>

      <label className="ml-dropzone">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          multiple
          disabled={uploading}
          onChange={(event) => {
            chooseFiles(event.target.files);
            event.target.value = "";
          }}
        />

        <span className="ml-drop-icon">↑</span>
        <strong>Choose Images</strong>
        <small>
          আপনার Mobile Gallery বা Device থেকে Image নির্বাচন করুন।
        </small>
        <span className="ml-browse">Browse Images</span>
      </label>

      <label className="ml-alt-field">
        Alt Text
        <input
          type="text"
          value={altText}
          maxLength={300}
          disabled={uploading}
          onChange={(event) => setAltText(event.target.value)}
          placeholder="Describe the selected images (optional)"
        />
        <small>
          এই Alt Text নির্বাচিত সব Image-এর জন্য ব্যবহার হবে।
        </small>
      </label>

      {files.length > 0 && (
        <div className="ml-selected">
          <div className="ml-selected-heading">
            <strong>Selected Images</strong>
            <span>{files.length} Files</span>
          </div>

          {files.map((file, index) => (
            <div
              className="ml-file-row"
              key={`${file.name}-${file.lastModified}-${index}`}
            >
              <div className="ml-file-icon">▧</div>

              <div className="ml-file-info">
                <strong>{file.name}</strong>
                <small>{formatSize(file.size)}</small>
              </div>

              <button
                type="button"
                disabled={uploading}
                onClick={() => removeFile(index)}
                aria-label={`Remove ${file.name}`}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {uploading && (
        <div className="ml-progress" role="status" aria-live="polite">
          <span className="ml-spinner" />
          <span>{progress}</span>
        </div>
      )}

      {results.length > 0 && (
        <div className="ml-results" aria-live="polite">
          <strong>Upload Results</strong>

          {results.map((result, index) => (
            <div
              className={`ml-result ${
                result.success ? "success" : "error"
              }`}
              key={`${result.name}-${index}`}
            >
              <span>{result.success ? "✓" : "!"}</span>
              <div>
                <strong>{result.name}</strong>
                <small>{result.message}</small>
              </div>
            </div>
          ))}
        </div>
      )}

      {message && (
        <div
          className={`ml-message ${messageType}`}
          role={messageType === "error" ? "alert" : "status"}
        >
          {message}
        </div>
      )}

      <button
        type="button"
        className="ml-upload-submit"
        disabled={uploading || files.length === 0}
        onClick={uploadFiles}
      >
        {uploading
          ? "Uploading..."
          : `Upload ${files.length || ""} Image${
              files.length === 1 ? "" : "s"
            }`}
      </button>

      <style jsx>{`
        .ml-upload {
          display: grid;
          gap: 15px;
          padding: 18px;
          border: 1px solid #29445d;
          border-radius: 15px;
          background: #09182a;
          color: #eaf4ff;
        }

        .ml-upload-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .ml-eyebrow {
          color: #22d3ee;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.4px;
        }

        .ml-upload-heading h2 {
          margin: 7px 0;
          font-size: 19px;
        }

        .ml-upload-heading p {
          max-width: 540px;
          margin: 0;
          color: #91a8c2;
          font-size: 11px;
          line-height: 1.7;
        }

        .ml-upload-symbol {
          display: grid;
          place-items: center;
          flex-shrink: 0;
          width: 42px;
          height: 42px;
          border: 1px solid #276079;
          border-radius: 12px;
          background: #103449;
          color: #55ddec;
          font-size: 23px;
        }

        .ml-upload-rules {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 7px;
        }

        .ml-upload-rules span,
        .ml-upload-rules strong {
          padding: 6px 8px;
          border: 1px solid #29445d;
          border-radius: 7px;
          background: #10243a;
          color: #a9cce0;
          font-size: 9px;
        }

        .ml-upload-rules strong {
          border-color: #286b61;
          color: #8af0c9;
        }

        .ml-dropzone {
          display: grid;
          justify-items: center;
          gap: 8px;
          padding: 25px 14px;
          border: 1px dashed #36718a;
          border-radius: 12px;
          background: #0b2030;
          text-align: center;
          cursor: pointer;
        }

        .ml-dropzone input {
          display: none;
        }

        .ml-drop-icon {
          display: grid;
          place-items: center;
          width: 43px;
          height: 43px;
          border: 1px solid #39849a;
          border-radius: 13px;
          color: #81f1ed;
          font-size: 27px;
        }

        .ml-dropzone strong {
          color: #e5f4ff;
          font-size: 13px;
        }

        .ml-dropzone small {
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.6;
        }

        .ml-browse {
          padding: 9px 14px;
          border: 1px solid #286176;
          border-radius: 8px;
          background: #123748;
          color: #8cecff;
          font-size: 10px;
          font-weight: 850;
        }

        .ml-alt-field {
          display: grid;
          gap: 7px;
          color: #b7c8dc;
          font-size: 10px;
          font-weight: 750;
        }

        .ml-alt-field input {
          width: 100%;
          box-sizing: border-box;
          padding: 11px;
          border: 1px solid #304761;
          border-radius: 9px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font: inherit;
          font-size: 11px;
        }

        .ml-alt-field input:focus {
          border-color: #22d3ee;
        }

        .ml-alt-field small {
          color: #8199b4;
          font-size: 9px;
          font-weight: 500;
        }

        .ml-selected {
          display: grid;
          gap: 8px;
        }

        .ml-selected-heading {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          color: #c8dbea;
          font-size: 10px;
        }

        .ml-selected-heading span {
          color: #71dfdc;
        }

        .ml-file-row {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
          padding: 9px;
          border: 1px solid #29445d;
          border-radius: 9px;
          background: #0d2035;
        }

        .ml-file-icon {
          display: grid;
          place-items: center;
          flex-shrink: 0;
          width: 34px;
          height: 34px;
          border-radius: 8px;
          background: #103449;
          color: #55ddec;
        }

        .ml-file-info {
          display: grid;
          flex: 1;
          min-width: 0;
          gap: 4px;
        }

        .ml-file-info strong {
          overflow: hidden;
          color: #dcecff;
          font-size: 10px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .ml-file-info small {
          color: #8199b4;
          font-size: 9px;
        }

        .ml-file-row button {
          flex-shrink: 0;
          padding: 7px 9px;
          border: 1px solid #74404c;
          border-radius: 7px;
          background: #351d2a;
          color: #ffabb8;
          font-size: 9px;
          font-weight: 800;
          cursor: pointer;
        }

        .ml-progress {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 11px;
          border: 1px solid #28516a;
          border-radius: 9px;
          background: #0b2639;
          color: #8be9f2;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .ml-spinner {
          width: 15px;
          height: 15px;
          flex-shrink: 0;
          border: 2px solid #31566b;
          border-top-color: #71dfdc;
          border-radius: 50%;
          animation: ml-spin .8s linear infinite;
        }

        .ml-results {
          display: grid;
          gap: 8px;
        }

        .ml-results > strong {
          color: #c8dbea;
          font-size: 11px;
        }

        .ml-result {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 9px;
          border: 1px solid #29445d;
          border-radius: 8px;
          background: #0d2035;
        }

        .ml-result > span {
          font-weight: 900;
        }

        .ml-result.success > span {
          color: #8af0c9;
        }

        .ml-result.error > span {
          color: #ffabb8;
        }

        .ml-result div {
          display: grid;
          gap: 4px;
          min-width: 0;
        }

        .ml-result strong {
          color: #dcecff;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .ml-result small {
          color: #91a8c2;
          font-size: 9px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        .ml-message {
          padding: 11px;
          border-radius: 9px;
          font-size: 10px;
          line-height: 1.7;
        }

        .ml-message.success {
          border: 1px solid #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        .ml-message.error {
          border: 1px solid #8c4554;
          background: #4b1e2a;
          color: #ffb3bd;
        }

        .ml-upload-submit {
          min-height: 43px;
          padding: 11px 16px;
          border: 0;
          border-radius: 9px;
          background: linear-gradient(110deg, #70e8dc, #75a8ff);
          color: #061526;
          font-size: 11px;
          font-weight: 900;
          cursor: pointer;
        }

        .ml-upload-submit:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        @keyframes ml-spin {
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </section>
  );
}
