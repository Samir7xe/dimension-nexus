
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminShell } from "../../admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

const PAGE_PATH = "/creator-room-7f3c/information/media";

const MEDIA_TYPES = [
  "IMAGE",
  "VIDEO",
  "AUDIO",
  "DOCUMENT",
  "OTHER",
] as const;

type MediaType = (typeof MEDIA_TYPES)[number];

async function requireAdmin() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }
}

function getText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function validateMedia(formData: FormData) {
  const name = getText(formData.get("name"));
  const fileName = getText(formData.get("fileName"));
  const fileUrl = getText(formData.get("fileUrl"));
  const mediaType = getText(formData.get("mediaType"));
  const mimeType = getText(formData.get("mimeType"));
  const altText = getText(formData.get("altText"));
  const folder = getText(formData.get("folder"));

  let parsedUrl: URL;

  try {
    parsedUrl = new URL(fileUrl);
  } catch {
    redirect(`${PAGE_PATH}?error=url`);
  }

  if (
    !name ||
    name.length > 150 ||
    !fileName ||
    fileName.length > 255 ||
    fileUrl.length > 2048 ||
    !["https:", "http:"].includes(parsedUrl.protocol) ||
    !MEDIA_TYPES.includes(mediaType as MediaType) ||
    mimeType.length > 120 ||
    altText.length > 300 ||
    folder.length > 100
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  return {
    name,
    fileName,
    fileUrl: parsedUrl.toString(),
    mediaType: mediaType as MediaType,
    mimeType: mimeType || null,
    altText: altText || null,
    folder: folder || null,
  };
}

async function addMedia(formData: FormData) {
  "use server";

  await requireAdmin();

  const data = validateMedia(formData);

  try {
    await prisma.mediaAsset.create({ data });
  } catch {
    redirect(`${PAGE_PATH}?error=save`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=added`);
}

async function updateMedia(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));

  if (!id) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  const data = validateMedia(formData);

  try {
    await prisma.mediaAsset.update({
      where: { id },
      data,
    });
  } catch {
    redirect(`${PAGE_PATH}?error=save`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=updated`);
}

async function deleteMedia(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));

  if (!id) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  const asset = await prisma.mediaAsset.findUnique({
    where: { id },
    select: {
      id: true,
      _count: {
        select: {
          productLinks: true,
          logoProducts: true,
        },
      },
    },
  });

  if (!asset) {
    redirect(`${PAGE_PATH}?error=not-found`);
  }

  if (
    asset._count.productLinks > 0 ||
    asset._count.logoProducts > 0
  ) {
    redirect(`${PAGE_PATH}?error=in-use`);
  }

  try {
    await prisma.mediaAsset.delete({
      where: { id },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=delete`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=deleted`);
}

const errors: Record<string, string> = {
  url: "সঠিক HTTP অথবা HTTPS URL দিন।",
  invalid: "তথ্যগুলো যাচাই করে আবার চেষ্টা করুন।",
  save: "Media Asset সংরক্ষণ করা যায়নি।",
  delete: "Media Asset মুছে ফেলা যায়নি।",
  "not-found": "এই Media Asset খুঁজে পাওয়া যায়নি।",
  "in-use":
    "এই Asset কোনো Product বা Product Logo-তে ব্যবহৃত হচ্ছে। আগে সেই সংযোগ সরাতে হবে।",
};

const successMessages: Record<string, string> = {
  added: "নতুন Media Asset যোগ হয়েছে।",
  updated: "Media Asset আপডেট হয়েছে।",
  deleted: "Media Asset মুছে ফেলা হয়েছে।",
};

function formatFileSize(bytes: bigint | null) {
  if (bytes === null) return "Not recorded";

  const size = Number(bytes);

  if (!Number.isFinite(size) || size < 0) {
    return "Unknown";
  }

  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

function MediaIcon({ type }: { type: string }) {
  const icons: Record<string, string> = {
    IMAGE: "▧",
    VIDEO: "▷",
    AUDIO: "♫",
    DOCUMENT: "▤",
    OTHER: "◇",
  };

  return <span className="media-icon">{icons[type] || "◇"}</span>;
}

export default async function MediaLibrary({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
    q?: string;
    type?: string;
    folder?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;

  const query = (params.q || "").trim().slice(0, 100);
  const selectedType = MEDIA_TYPES.includes(
    params.type as MediaType
  )
    ? params.type
    : "";

  const selectedFolder = (params.folder || "").trim().slice(0, 100);

  const assets = await prisma.mediaAsset.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      fileName: true,
      fileUrl: true,
      mediaType: true,
      mimeType: true,
      altText: true,
      folder: true,
      fileSize: true,
      createdAt: true,
      _count: {
        select: {
          productLinks: true,
          logoProducts: true,
        },
      },
    },
  });

  const folders = Array.from(
    new Set(
      assets
        .map((asset) => asset.folder)
        .filter((folder): folder is string => Boolean(folder))
    )
  ).sort((a, b) => a.localeCompare(b));

  const imageCount = assets.filter(
    (asset) => asset.mediaType === "IMAGE"
  ).length;

  const videoCount = assets.filter(
    (asset) => asset.mediaType === "VIDEO"
  ).length;

  const otherCount = assets.length - imageCount - videoCount;

  const filteredAssets = assets.filter((asset) => {
    const matchesQuery =
      !query ||
      asset.name.toLowerCase().includes(query.toLowerCase()) ||
      asset.fileName.toLowerCase().includes(query.toLowerCase()) ||
      (asset.altText || "").toLowerCase().includes(query.toLowerCase());

    const matchesType =
      !selectedType || asset.mediaType === selectedType;

    const matchesFolder =
      !selectedFolder || asset.folder === selectedFolder;

    return matchesQuery && matchesType && matchesFolder;
  });

  const hasFilters = Boolean(
    query || selectedType || selectedFolder
  );

  return (
    <AdminShell
      activeGroup="information"
      title="Media Library"
      description="Manage website images, videos, logos and media references."
    >
      <main className="media-page">
        <section className="hero">
          <div className="hero-top">
            <div>
              <span className="eyebrow">INFORMATION / MEDIA</span>
              <h1>Media Library</h1>
              <p>
                আপনার Website-এর সব ছবি, ভিডিও, Logo এবং অন্যান্য
                Media Asset একটি নির্দিষ্ট জায়গা থেকে পরিচালনা করুন।
              </p>
            </div>
            <div className="hero-symbol">▧</div>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <span>Total Assets</span>
              <strong>{assets.length}</strong>
              <small>Library collection</small>
            </div>
            <div className="stat-card">
              <span>Images</span>
              <strong>{imageCount}</strong>
              <small>Image assets</small>
            </div>
            <div className="stat-card">
              <span>Videos</span>
              <strong>{videoCount}</strong>
              <small>Video assets</small>
            </div>
            <div className="stat-card">
              <span>Others</span>
              <strong>{otherCount}</strong>
              <small>Audio and documents</small>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            {errors[params.error] || "কাজটি সম্পন্ন করা যায়নি।"}
          </div>
        )}

        {params.success && (
          <div className="notice success" role="status">
            {successMessages[params.success] || "কাজটি সফল হয়েছে।"}
          </div>
        )}

        <section className="panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">ADD TO LIBRARY</span>
              <h2>নতুন Media Asset</h2>
              <p>
                আগে থেকে Storage বা Hosting-এ থাকা ফাইলের তথ্য যোগ করুন।
              </p>
            </div>
            <span className="section-icon">＋</span>
          </div>

          <div className="upload-info">
            <strong>File storage information</strong>
            <p>
              এই ফর্মে ফাইলের URL ও তথ্য সংরক্ষিত হয়। সরাসরি
              ফাইল Upload এবং Storage integration এখনো যুক্ত করা হয়নি।
              বড় Video ফাইল Database-এ রাখা হবে না।
            </p>
          </div>

          <form action={addMedia} className="asset-form">
            <label>
              Asset Name
              <input
                name="name"
                required
                maxLength={150}
                placeholder="Dimension Nexus Logo"
              />
            </label>

            <label>
              File Name
              <input
                name="fileName"
                required
                maxLength={255}
                placeholder="dimension-logo.png"
              />
            </label>

            <label className="full-field">
              File URL
              <input
                name="fileUrl"
                type="url"
                required
                maxLength={2048}
                placeholder="https://example.com/media/image.png"
              />
            </label>

            <label>
              Media Type
              <select name="mediaType" defaultValue="IMAGE">
                <option value="IMAGE">Image</option>
                <option value="VIDEO">Video</option>
                <option value="AUDIO">Audio</option>
                <option value="DOCUMENT">Document</option>
                <option value="OTHER">Other</option>
              </select>
            </label>

            <label>
              Folder
              <input
                name="folder"
                maxLength={100}
                placeholder="logos, products, banners"
              />
            </label>

            <label>
              MIME Type
              <input
                name="mimeType"
                maxLength={120}
                placeholder="image/png"
              />
            </label>

            <label>
              Alt Text
              <input
                name="altText"
                maxLength={300}
                placeholder="Describe the image"
              />
            </label>

            <div className="full-field">
              <button className="primary-button" type="submit">
                <span>＋</span> Add Media Asset
              </button>
            </div>
          </form>
        </section>

        <section className="panel library-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">YOUR COLLECTION</span>
              <h2>Saved Media Assets</h2>
              <p>
                Library-তে থাকা Asset খুঁজুন, দেখুন এবং পরিচালনা করুন।
              </p>
            </div>
            <div className="collection-total">
              <strong>{filteredAssets.length}</strong>
              <span>Showing</span>
            </div>
          </div>

          <form method="GET" className="filter-form">
            <label className="search-field">
              Search Assets
              <input
                name="q"
                type="search"
                defaultValue={query}
                placeholder="Search by name, file or alt text..."
              />
            </label>

            <label>
              Media Type
              <select name="type" defaultValue={selectedType}>
                <option value="">All Types</option>
                <option value="IMAGE">Images</option>
                <option value="VIDEO">Videos</option>
                <option value="AUDIO">Audio</option>
                <option value="DOCUMENT">Documents</option>
                <option value="OTHER">Others</option>
              </select>
            </label>

            <label>
              Folder
              <select name="folder" defaultValue={selectedFolder}>
                <option value="">All Folders</option>
                {folders.map((folder) => (
                  <option value={folder} key={folder}>
                    {folder}
                  </option>
                ))}
              </select>
            </label>

            <div className="filter-actions">
              <button className="filter-button" type="submit">
                Apply Filters
              </button>
              {hasFilters && (
                <a className="clear-button" href={PAGE_PATH}>
                  Clear
                </a>
              )}
            </div>
          </form>

          <div className="results-line">
            <span>
              {hasFilters ? "Filtered results" : "All library assets"}
            </span>
            <span>{filteredAssets.length} Assets</span>
          </div>

          {filteredAssets.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">▧</div>
              <strong>
                {assets.length === 0
                  ? "Your Media Library is Empty"
                  : "No Matching Assets"}
              </strong>
              <p>
                {assets.length === 0
                  ? "নতুন Media Asset যোগ করলে এখানে দেখা যাবে।"
                  : "Search অথবা Filter পরিবর্তন করে আবার চেষ্টা করুন।"}
              </p>
              {hasFilters && (
                <a className="clear-button" href={PAGE_PATH}>
                  Clear Filters
                </a>
              )}
            </div>
          ) : (
            <div className="asset-grid">
              {filteredAssets.map((asset) => {
                const isUsed =
                  asset._count.productLinks > 0 ||
                  asset._count.logoProducts > 0;

                return (
                  <article className="asset-card" key={asset.id}>
                    <div className="asset-card-top">
                      <MediaIcon type={asset.mediaType} />
                      <span className="type-badge">
                        {asset.mediaType}
                      </span>
                    </div>

                    <div className="asset-title">
                      <h3>{asset.name}</h3>
                      <p>{asset.fileName}</p>
                    </div>

                    {asset.mediaType === "IMAGE" && (
                      <a
                        className="preview-link"
                        href={asset.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${asset.name}`}
                      >
                        <span>View image</span>
                      </a>
                    )}

                    <div className="asset-meta">
                      <div>
                        <span>Folder</span>
                        <strong>{asset.folder || "Uncategorized"}</strong>
                      </div>
                      <div>
                        <span>File Size</span>
                        <strong>{formatFileSize(asset.fileSize)}</strong>
                      </div>
                      <div>
                        <span>Product Links</span>
                        <strong>{asset._count.productLinks}</strong>
                      </div>
                      <div>
                        <span>Product Logos</span>
                        <strong>{asset._count.logoProducts}</strong>
                      </div>
                    </div>

                    {asset.altText && (
                      <p className="alt-description">
                        <span>Alt text:</span> {asset.altText}
                      </p>
                    )}

                    <a
                      className="open-url"
                      href={asset.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open Media URL
                    </a>

                    <p className="added-date">
                      Added {asset.createdAt.toLocaleDateString("en-IN")}
                    </p>

                    <details className="edit-details">
                      <summary>Edit Asset Details</summary>

                      <form action={updateMedia} className="edit-form">
                        <input
                          type="hidden"
                          name="id"
                          value={asset.id}
                        />

                        <label>
                          Asset Name
                          <input
                            name="name"
                            required
                            maxLength={150}
                            defaultValue={asset.name}
                          />
                        </label>

                        <label>
                          File Name
                          <input
                            name="fileName"
                            required
                            maxLength={255}
                            defaultValue={asset.fileName}
                          />
                        </label>

                        <label>
                          File URL
                          <input
                            name="fileUrl"
                            type="url"
                            required
                            maxLength={2048}
                            defaultValue={asset.fileUrl}
                          />
                        </label>

                        <label>
                          Media Type
                          <select
                            name="mediaType"
                            defaultValue={asset.mediaType}
                          >
                            <option value="IMAGE">Image</option>
                            <option value="VIDEO">Video</option>
                            <option value="AUDIO">Audio</option>
                            <option value="DOCUMENT">Document</option>
                            <option value="OTHER">Other</option>
                          </select>
                        </label>

                        <label>
                          Folder
                          <input
                            name="folder"
                            maxLength={100}
                            defaultValue={asset.folder || ""}
                          />
                        </label>

                        <label>
                          MIME Type
                          <input
                            name="mimeType"
                            maxLength={120}
                            defaultValue={asset.mimeType || ""}
                          />
                        </label>

                        <label>
                          Alt Text
                          <input
                            name="altText"
                            maxLength={300}
                            defaultValue={asset.altText || ""}
                          />
                        </label>

                        <button className="primary-button" type="submit">
                          Save Changes
                        </button>
                      </form>
                    </details>

                    <form action={deleteMedia} className="delete-form">
                      <input
                        type="hidden"
                        name="id"
                        value={asset.id}
                      />
                      <button
                        className="delete-button"
                        type="submit"
                        disabled={isUsed}
                      >
                        {isUsed
                          ? "Asset Currently In Use"
                          : "Delete Media Asset"}
                      </button>
                    </form>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <style>{`
        .media-page {
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
          padding: 0 0 28px;
          color: #eaf4ff;
        }

        .hero, .panel {
          border: 1px solid #263c55;
          border-radius: 19px;
          background: #0d1c30;
          margin-bottom: 19px;
        }

        .hero {
          padding: 23px;
          background:
            radial-gradient(circle at 95% 5%, #16445b 0, transparent 34%),
            linear-gradient(135deg, #10243e, #0a192c);
        }

        .hero-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
        }

        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        h1 {
          margin: 9px 0;
          font-size: clamp(23px, 5vw, 30px);
          letter-spacing: -.6px;
        }

        .hero p, .section-heading p {
          max-width: 610px;
          margin: 0;
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.8;
        }

        .hero-symbol, .section-icon {
          display: grid;
          place-items: center;
          flex-shrink: 0;
          width: 55px;
          height: 55px;
          border: 1px solid #276079;
          border-radius: 16px;
          color: #53e3ee;
          background: #10344a;
          font-size: 27px;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
          margin-top: 23px;
        }

        .stat-card {
          display: grid;
          gap: 6px;
          padding: 13px;
          border: 1px solid #29445d;
          border-radius: 13px;
          background: #09182a;
        }

        .stat-card span, .stat-card small {
          color: #91a8c2;
          font-size: 10px;
        }

        .stat-card strong {
          color: #55ddec;
          font-size: 23px;
        }

        .panel {
          padding: 22px;
        }

        .section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 17px;
        }

        h2 {
          margin: 7px 0;
          font-size: 19px;
        }

        .section-icon {
          width: 43px;
          height: 43px;
          font-size: 22px;
        }

        .upload-info {
          padding: 14px;
          border: 1px solid #28516a;
          border-radius: 12px;
          background: #0b2639;
        }

        .upload-info strong {
          color: #8be9f2;
          font-size: 12px;
        }

        .upload-info p {
          margin: 6px 0 0;
          color: #a0b4c9;
          font-size: 11px;
          line-height: 1.8;
        }

        .asset-form, .edit-form {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
          margin-top: 18px;
        }

        label {
          display: grid;
          gap: 7px;
          color: #b7c8dc;
          font-size: 11px;
          font-weight: 700;
        }

        input, select {
          width: 100%;
          min-width: 0;
          box-sizing: border-box;
          padding: 12px;
          border: 1px solid #304761;
          border-radius: 10px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font: inherit;
          font-size: 12px;
        }

        input:focus, select:focus {
          border-color: #22d3ee;
          box-shadow: 0 0 0 2px #22d3ee18;
        }

        .full-field {
          grid-column: 1 / -1;
        }

        button {
          min-height: 43px;
          border: 0;
          border-radius: 10px;
          font: inherit;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          transition: filter .2s, transform .2s;
        }

        button:hover:not(:disabled) {
          filter: brightness(1.08);
        }

        button:active:not(:disabled) {
          transform: scale(.985);
        }

        button:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .primary-button {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          padding: 12px 17px;
          background: linear-gradient(110deg, #70e8dc, #75a8ff);
          color: #061526;
        }

        .notice {
          padding: 13px 15px;
          margin-bottom: 15px;
          border-radius: 11px;
          font-size: 12px;
          line-height: 1.6;
        }

        .error {
          color: #ffb3bd;
          background: #4b1e2a;
          border: 1px solid #8c4554;
        }

        .success {
          color: #8af0c9;
          background: #10372f;
          border: 1px solid #286b5b;
        }

        .collection-total {
          display: grid;
          justify-items: center;
          min-width: 62px;
          padding: 8px 10px;
          border: 1px solid #28516a;
          border-radius: 12px;
          background: #102c40;
        }

        .collection-total strong {
          color: #5ce2ef;
          font-size: 18px;
        }

        .collection-total span {
          color: #91a8c2;
          font-size: 9px;
        }

        .filter-form {
          display: grid;
          grid-template-columns: 1.5fr 1fr 1fr auto;
          align-items: end;
          gap: 10px;
          padding: 14px;
          border: 1px solid #263f58;
          border-radius: 13px;
          background: #09182a;
        }

        .filter-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .filter-button, .clear-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 42px;
          padding: 0 13px;
          border: 1px solid #286078;
          border-radius: 9px;
          background: #10364b;
          color: #8be9f2;
          font-size: 10px;
          font-weight: 800;
          text-decoration: none;
          white-space: nowrap;
        }

        .clear-button {
          border-color: #40536a;
          background: #17283b;
          color: #b7c8dc;
        }

        .results-line {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin: 17px 2px 12px;
          color: #91a8c2;
          font-size: 10px;
        }

        .asset-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 13px;
        }

        .asset-card {
          min-width: 0;
          padding: 15px;
          border: 1px solid #29445d;
          border-radius: 14px;
          background: #09182a;
        }

        .asset-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .media-icon {
          display: grid;
          place-items: center;
          width: 43px;
          height: 43px;
          border-radius: 12px;
          color: #55ddec;
          background: #103449;
          font-size: 22px;
        }

        .type-badge {
          padding: 6px 9px;
          border: 1px solid #28516a;
          border-radius: 20px;
          background: #103449;
          color: #8be7f4;
          font-size: 9px;
          font-weight: 800;
        }

        .asset-title {
          margin-top: 12px;
        }

        .asset-title h3 {
          margin: 0;
          color: #eaf4ff;
          font-size: 14px;
          overflow-wrap: anywhere;
        }

        .asset-title p {
          margin: 5px 0 0;
          color: #8199b4;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .preview-link {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 42px;
          margin-top: 12px;
          border: 1px solid #28516a;
          border-radius: 9px;
          background: #102b40;
          color: #7de4ef;
          font-size: 11px;
          font-weight: 800;
          text-decoration: none;
        }

        .asset-meta {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 9px;
          margin-top: 14px;
        }

        .asset-meta div {
          display: grid;
          gap: 5px;
          padding: 9px;
          border: 1px solid #263c53;
          border-radius: 9px;
          background: #0c1e32;
          min-width: 0;
        }

        .asset-meta span {
          color: #8199b4;
          font-size: 9px;
        }

        .asset-meta strong {
          color: #d7e7f7;
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .alt-description {
          margin: 12px 0 0;
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        .alt-description span {
          color: #c5d7e9;
          font-weight: 800;
        }

        .open-url {
          display: block;
          margin-top: 13px;
          color: #55ddec;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
          overflow-wrap: anywhere;
        }

        .added-date {
          margin: 8px 0 0;
          color: #7188a2;
          font-size: 9px;
        }

        .edit-details {
          margin-top: 13px;
          border: 1px solid #29445d;
          border-radius: 10px;
          background: #0d2035;
        }

        .edit-details summary {
          padding: 12px;
          color: #72e5ee;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .edit-form {
          grid-template-columns: 1fr;
          padding: 0 12px 13px;
        }

        .delete-form {
          margin-top: 10px;
        }

        .delete-button {
          width: 100%;
          padding: 10px;
          border: 1px solid #74404c;
          background: #351d2a;
          color: #ffabb8;
        }

        .delete-button:disabled {
          border-color: #3b4c60;
          background: #17283b;
          color: #91a8c2;
        }

        .empty-state {
          display: grid;
          justify-items: center;
          gap: 9px;
          padding: 38px 15px;
          border: 1px dashed #38516a;
          border-radius: 13px;
          color: #91a8c2;
          text-align: center;
        }

        .empty-icon {
          display: grid;
          place-items: center;
          width: 52px;
          height: 52px;
          border-radius: 15px;
          color: #22d3ee;
          background: #102c40;
          font-size: 26px;
        }

        .empty-state strong {
          color: #dcecff;
          font-size: 13px;
        }

        .empty-state p {
          margin: 0 0 5px;
          font-size: 11px;
          line-height: 1.7;
        }

        @media(max-width:760px) {
          .filter-form {
            grid-template-columns: 1fr 1fr;
          }

          .search-field {
            grid-column: 1 / -1;
          }

          .filter-actions {
            grid-column: 1 / -1;
          }

          .asset-grid {
            grid-template-columns: 1fr;
          }
        }

        @media(max-width:480px) {
          .hero, .panel {
            padding: 16px;
            border-radius: 15px;
          }

          .hero-symbol {
            width: 43px;
            height: 43px;
            font-size: 21px;
          }

          .stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
          }

          .stat-card {
            padding: 11px;
          }

          .section-heading {
            align-items: flex-start;
          }

          .filter-form {
            grid-template-columns: 1fr;
          }

          .search-field, .filter-actions {
            grid-column: auto;
          }

          .filter-actions > * {
            flex: 1;
          }

          .asset-form {
            grid-template-columns: 1fr;
          }

          .full-field {
            grid-column: auto;
          }
        }
      `}</style>
    </AdminShell>
  );
}
