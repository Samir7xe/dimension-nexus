
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminShell } from "../../admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import { deleteR2Object } from "@/lib/r2-storage";
import { MediaLibraryUploader } from "@/components/admin/MediaLibraryUploader";
import { MediaLibraryPreview } from "@/components/admin/MediaLibraryPreview";

const PAGE_PATH = "/creator-room-7f3c/information/media";
const R2_MEDIA_PREFIX = "products/media/";

async function requireAdmin() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }
}

function getText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function validateMetadata(formData: FormData) {
  const name = getText(formData.get("name"));
  const fileName = getText(formData.get("fileName"));
  const mimeType = getText(formData.get("mimeType")).toLowerCase();
  const altText = getText(formData.get("altText"));
  const folder = getText(formData.get("folder"));

  if (
    !name ||
    name.length > 150 ||
    !fileName ||
    fileName.length > 255 ||
    (mimeType && !mimeType.startsWith("image/")) ||
    mimeType.length > 120 ||
    altText.length > 300 ||
    folder.length > 100
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  return {
    name,
    fileName,
    mimeType: mimeType || null,
    altText: altText || null,
    folder: folder || null,
  };
}

async function addExternalMedia(formData: FormData) {
  "use server";

  await requireAdmin();

  const metadata = validateMetadata(formData);
  const fileUrl = getText(formData.get("fileUrl"));

  let parsedUrl: URL;

  try {
    parsedUrl = new URL(fileUrl);
  } catch {
    redirect(`${PAGE_PATH}?error=url`);
  }

  if (
    fileUrl.length > 2048 ||
    !["https:", "http:"].includes(parsedUrl.protocol)
  ) {
    redirect(`${PAGE_PATH}?error=url`);
  }

  try {
    await prisma.mediaAsset.create({
      data: {
        ...metadata,
        fileUrl: parsedUrl.toString(),
        mediaType: "IMAGE",
      },
    });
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

  if (!id || id.length > 100) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  const metadata = validateMetadata(formData);

  try {
    const existing = await prisma.mediaAsset.findUnique({
      where: { id },
      select: {
        id: true,
        storageKey: true,
        fileUrl: true,
      },
    });

    if (!existing) {
      redirect(`${PAGE_PATH}?error=not-found`);
    }

    const externalUrl = getText(formData.get("fileUrl"));

    let safeExternalUrl: string | undefined;

    if (!existing.storageKey && externalUrl) {
      let parsedUrl: URL;

      try {
        parsedUrl = new URL(externalUrl);
      } catch {
        redirect(`${PAGE_PATH}?error=url`);
      }

      if (
        externalUrl.length > 2048 ||
        !["https:", "http:"].includes(parsedUrl.protocol)
      ) {
        redirect(`${PAGE_PATH}?error=url`);
      }

      safeExternalUrl = parsedUrl.toString();
    }

    await prisma.mediaAsset.update({
      where: { id },
      data: {
        ...metadata,
        ...(safeExternalUrl ? { fileUrl: safeExternalUrl } : {}),
      },
    });
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "digest" in error
    ) {
      throw error;
    }

    redirect(`${PAGE_PATH}?error=save`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=updated`);
}

async function deleteMedia(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));

  if (!id || id.length > 100) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  const asset = await prisma.mediaAsset.findUnique({
    where: { id },
    select: {
      id: true,
      storageKey: true,
      _count: {
        select: {
          productLinks: true,
          logoProducts: true,
          fashionColorImages: true,
        },
      },
    },
  });

  if (!asset) {
    redirect(`${PAGE_PATH}?error=not-found`);
  }

  if (
    asset._count.productLinks > 0 ||
    asset._count.logoProducts > 0 ||
    asset._count.fashionColorImages > 0
  ) {
    redirect(`${PAGE_PATH}?error=in-use`);
  }

  try {
    // Only delete objects uploaded to the Media Library R2 prefix.
    // Legacy Supabase objects and unrelated R2 objects remain untouched.
    if (asset.storageKey) {
      if (!asset.storageKey.startsWith(R2_MEDIA_PREFIX)) {
        redirect(`${PAGE_PATH}?error=storage-prefix`);
      }

      // Delete the actual R2 object before deleting its database record.
      // If R2 fails, the database record remains available for retry.
      await deleteR2Object(asset.storageKey);
    }

    await prisma.mediaAsset.delete({
      where: { id },
    });
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "digest" in error
    ) {
      throw error;
    }

    console.error("Media asset deletion failed:", error);
    redirect(`${PAGE_PATH}?error=delete`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=deleted`);
}

const errors: Record<string, string> = {
  url: "সঠিক HTTP অথবা HTTPS Image URL দিন।",
  invalid: "তথ্যগুলো যাচাই করে আবার চেষ্টা করুন।",
  save: "Media Asset সংরক্ষণ করা যায়নি।",
  delete: "Image Storage থেকে মুছে ফেলা যায়নি। আবার চেষ্টা করুন।",
  "not-found": "এই Media Asset খুঁজে পাওয়া যায়নি।",
  "storage-prefix":
    "এই Storage File Media Library-এর অনুমোদিত R2 Folder-এর নয়। নিরাপত্তার জন্য Delete করা হয়নি।",
  "in-use":
    "এই Image কোনো Product, Product Logo অথবা Fashion Color Gallery-তে ব্যবহৃত হচ্ছে। আগে সেই সংযোগ সরাতে হবে।",
};

const successMessages: Record<string, string> = {
  added: "নতুন Image Media Library-তে যোগ হয়েছে।",
  updated: "Media Asset আপডেট হয়েছে।",
  deleted: "Image Storage এবং Media Library থেকে মুছে ফেলা হয়েছে।",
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

export default async function MediaLibrary({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
    q?: string;
    folder?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const query = (params.q || "").trim().slice(0, 100);
  const selectedFolder = (params.folder || "").trim().slice(0, 100);

  const assets = await prisma.mediaAsset.findMany({
    where: { mediaType: "IMAGE" },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      fileName: true,
      fileUrl: true,
      storageKey: true,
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
          fashionColorImages: true,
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

  const filteredAssets = assets.filter((asset) => {
    const matchesQuery =
      !query ||
      asset.name.toLowerCase().includes(query.toLowerCase()) ||
      asset.fileName.toLowerCase().includes(query.toLowerCase()) ||
      (asset.altText || "").toLowerCase().includes(query.toLowerCase());

    const matchesFolder =
      !selectedFolder || asset.folder === selectedFolder;

    return matchesQuery && matchesFolder;
  });

  const previewAssets = filteredAssets.map((asset) => ({
    id: asset.id,
    name: asset.name,
    fileName: asset.fileName,
    fileUrl: asset.fileUrl,
    hasStorageFile: Boolean(asset.storageKey),
    altText: asset.altText,
  }));

  const hasFilters = Boolean(query || selectedFolder);

  return (
    <AdminShell
      activeGroup="information"
      title="Media Library"
      description="Manage website images and image references."
    >
      <main className="media-page">
        <section className="media-hero">
          <div>
            <span className="eyebrow">INFORMATION / MEDIA</span>
            <h1>Media Library</h1>
            <p>
              আপনার Website-এর সব Image একটি নির্দিষ্ট জায়গা
              থেকে Upload, Preview ও পরিচালনা করুন।
            </p>
          </div>

          <div className="hero-symbol">▧</div>

          <div className="hero-stat">
            <span>Total Images</span>
            <strong>{assets.length}</strong>
            <small>Images in your library</small>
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

        <MediaLibraryUploader />

        <section className="panel external-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">EXTERNAL IMAGE</span>
              <h2>Image URL যোগ করুন</h2>
              <p>
                আগে থেকে অন্য Hosting-এ থাকা Image-এর URL
                Library-তে সংরক্ষণ করতে পারবেন।
              </p>
            </div>
          </div>

          <form action={addExternalMedia} className="asset-form">
            <label>
              Asset Name
              <input
                name="name"
                required
                maxLength={150}
                placeholder="Image name"
              />
            </label>

            <label>
              File Name
              <input
                name="fileName"
                required
                maxLength={255}
                placeholder="image.png"
              />
            </label>

            <label className="full-field">
              Image URL
              <input
                name="fileUrl"
                type="url"
                required
                maxLength={2048}
                placeholder="https://example.com/image.png"
              />
            </label>

            <label>
              Folder
              <input
                name="folder"
                maxLength={100}
                placeholder="products"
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

            <label className="full-field">
              Alt Text
              <input
                name="altText"
                maxLength={300}
                placeholder="Describe this image"
              />
            </label>

            <div className="full-field">
              <button className="primary-button" type="submit">
                Add External Image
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
                Image Preview, তথ্য, Search, Folder Filter ও
                Asset Management।
              </p>
            </div>

            <div className="collection-total">
              <strong>{filteredAssets.length}</strong>
              <span>Showing</span>
            </div>
          </div>

          <form method="GET" className="filter-form">
            <label>
              Search Images
              <input
                name="q"
                type="search"
                defaultValue={query}
                placeholder="Search name, file or alt text..."
              />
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
              {hasFilters ? "Filtered images" : "All library images"}
            </span>
            <span>{filteredAssets.length} Images</span>
          </div>

          {filteredAssets.length > 0 ? (
            <>
              <MediaLibraryPreview assets={previewAssets} />

              <div className="asset-management-list">
                {filteredAssets.map((asset) => {
                  const isUsed =
                    asset._count.productLinks > 0 ||
                    asset._count.logoProducts > 0 ||
                    asset._count.fashionColorImages > 0;

                  return (
                    <article className="asset-management-card" key={asset.id}>
                      <div className="asset-heading">
                        <div>
                          <h3>{asset.name}</h3>
                          <p>{asset.fileName}</p>
                        </div>

                        <span className="type-badge">
                          {asset.storageKey ? "STORAGE IMAGE" : "EXTERNAL IMAGE"}
                        </span>
                      </div>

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

                        <div>
                          <span>Fashion Color Images</span>
                          <strong>{asset._count.fashionColorImages}</strong>
                        </div>

                        <div>
                          <span>MIME Type</span>
                          <strong>{asset.mimeType || "Unknown"}</strong>
                        </div>

                        <div>
                          <span>Added</span>
                          <strong>
                            {asset.createdAt.toLocaleDateString("en-IN")}
                          </strong>
                        </div>
                      </div>

                      {asset.altText && (
                        <p className="alt-description">
                          <strong>Alt Text:</strong> {asset.altText}
                        </p>
                      )}

                      <details className="edit-details">
                        <summary>Edit Image Details</summary>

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

                          {!asset.storageKey && (
                            <label className="full-field">
                              External Image URL
                              <input
                                name="fileUrl"
                                type="url"
                                required
                                maxLength={2048}
                                defaultValue={asset.fileUrl}
                              />
                            </label>
                          )}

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

                          <label className="full-field">
                            Alt Text
                            <input
                              name="altText"
                              maxLength={300}
                              defaultValue={asset.altText || ""}
                            />
                          </label>

                          <div className="full-field">
                            <button className="primary-button" type="submit">
                              Save Changes
                            </button>
                          </div>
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
                            ? "Image Currently In Use"
                            : "Delete Image"}
                        </button>

                        {isUsed && (
                          <small>
                            Product, Logo অথবা Fashion Color Gallery থেকে
                            সংযোগ সরানোর আগে এই Image Delete করা যাবে না।
                          </small>
                        )}
                      </form>
                    </article>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <span>▧</span>
              <strong>
                {assets.length === 0
                  ? "Your Media Library is Empty"
                  : "No Matching Images"}
              </strong>
              <p>
                {assets.length === 0
                  ? "নতুন Image Upload করলে এখানে Preview দেখা যাবে।"
                  : "Search অথবা Folder Filter পরিবর্তন করে চেষ্টা করুন।"}
              </p>

              {hasFilters && (
                <a className="clear-button" href={PAGE_PATH}>
                  Clear Filters
                </a>
              )}
            </div>
          )}
        </section>
      </main>

      <style>{`
        .media-page {
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
          display: grid;
          gap: 18px;
          color: #e8f3ff;
        }

        .media-hero,
        .panel {
          border: 1px solid #29445d;
          border-radius: 15px;
          background: #0a192b;
          padding: 18px;
        }

        .media-hero {
          position: relative;
          overflow: hidden;
          background:
            radial-gradient(ellipse at 85% 10%, #16465b 0%, transparent 42%),
            linear-gradient(135deg, #0d2036, #081526);
        }

        .media-hero h1 {
          margin: 8px 0;
          font-size: clamp(24px, 5vw, 34px);
          letter-spacing: -1px;
        }

        .media-hero p,
        .section-heading p {
          max-width: 620px;
          margin: 0;
          color: #91a8c2;
          font-size: 11px;
          line-height: 1.8;
        }

        .eyebrow {
          color: #42d7e8;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.5px;
        }

        .hero-symbol {
          position: absolute;
          top: 20px;
          right: 22px;
          color: #6de5e0;
          font-size: 36px;
          opacity: .65;
        }

        .hero-stat {
          display: grid;
          gap: 4px;
          width: fit-content;
          min-width: 130px;
          margin-top: 20px;
          padding: 12px 15px;
          border: 1px solid #31536b;
          border-radius: 10px;
          background: #10283b;
        }

        .hero-stat span,
        .hero-stat small {
          color: #9bb4c9;
          font-size: 9px;
        }

        .hero-stat strong {
          color: #78e7e1;
          font-size: 23px;
        }

        .notice {
          padding: 12px 14px;
          border-radius: 9px;
          font-size: 11px;
          line-height: 1.7;
        }

        .notice.error {
          border: 1px solid #8c4554;
          background: #401e2a;
          color: #ffb5bf;
        }

        .notice.success {
          border: 1px solid #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 14px;
          margin-bottom: 17px;
        }

        .section-heading h2 {
          margin: 7px 0;
          font-size: 18px;
        }

        .collection-total {
          display: grid;
          justify-items: center;
          gap: 3px;
          min-width: 62px;
          padding: 9px;
          border: 1px solid #294b61;
          border-radius: 9px;
          background: #10263a;
        }

        .collection-total strong {
          color: #72e5df;
          font-size: 19px;
        }

        .collection-total span {
          color: #91a8c2;
          font-size: 9px;
        }

        .asset-form,
        .edit-form {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .asset-form label,
        .edit-form label,
        .filter-form label {
          display: grid;
          gap: 7px;
          min-width: 0;
          color: #b8cadd;
          font-size: 10px;
          font-weight: 750;
        }

        .asset-form input,
        .edit-form input,
        .filter-form input,
        .filter-form select {
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
          padding: 11px;
          border: 1px solid #304761;
          border-radius: 8px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font: inherit;
          font-size: 11px;
        }

        .asset-form input:focus,
        .edit-form input:focus,
        .filter-form input:focus,
        .filter-form select:focus {
          border-color: #22d3ee;
        }

        .full-field {
          grid-column: 1 / -1;
        }

        .primary-button,
        .filter-button {
          min-height: 40px;
          padding: 10px 14px;
          border: 0;
          border-radius: 8px;
          background: linear-gradient(110deg, #70e8dc, #75a8ff);
          color: #061526;
          font-size: 10px;
          font-weight: 900;
          cursor: pointer;
        }

        .filter-form {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(130px, .5fr) auto;
          align-items: end;
          gap: 10px;
          margin-bottom: 15px;
        }

        .filter-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .clear-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 38px;
          padding: 0 12px;
          border: 1px solid #38536c;
          border-radius: 8px;
          color: #a9cce0;
          font-size: 10px;
          text-decoration: none;
        }

        .results-line {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin: 12px 0;
          color: #8fa9c2;
          font-size: 10px;
        }

        .asset-management-list {
          display: grid;
          gap: 12px;
          margin-top: 17px;
        }

        .asset-management-card {
          display: grid;
          gap: 12px;
          min-width: 0;
          padding: 14px;
          border: 1px solid #29445d;
          border-radius: 12px;
          background: #0b1b2e;
        }

        .asset-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
        }

        .asset-heading h3 {
          margin: 0 0 5px;
          overflow-wrap: anywhere;
          color: #e5f4ff;
          font-size: 13px;
        }

        .asset-heading p {
          margin: 0;
          overflow-wrap: anywhere;
          color: #8da9c2;
          font-size: 10px;
        }

        .type-badge {
          flex-shrink: 0;
          padding: 6px 8px;
          border: 1px solid #285b6d;
          border-radius: 7px;
          background: #102d3d;
          color: #80e7e8;
          font-size: 8px;
          font-weight: 850;
        }

        .asset-meta {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 9px;
        }

        .asset-meta div {
          display: grid;
          gap: 4px;
          min-width: 0;
          padding: 9px;
          border-radius: 8px;
          background: #102238;
        }

        .asset-meta span {
          color: #829db7;
          font-size: 9px;
        }

        .asset-meta strong {
          overflow-wrap: anywhere;
          color: #d6e8f8;
          font-size: 10px;
        }

        .alt-description {
          margin: 0;
          color: #9bb4c9;
          font-size: 10px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .alt-description strong {
          color: #cce4f4;
        }

        .edit-details {
          border-top: 1px solid #29445d;
          padding-top: 11px;
        }

        .edit-details summary {
          color: #80e7e8;
          font-size: 10px;
          font-weight: 800;
          cursor: pointer;
        }

        .edit-form {
          margin-top: 13px;
        }

        .delete-form {
          display: grid;
          gap: 7px;
        }

        .delete-button {
          min-height: 38px;
          border: 1px solid #814454;
          border-radius: 8px;
          background: #351d2a;
          color: #ffabb8;
          font-size: 10px;
          font-weight: 850;
          cursor: pointer;
        }

        .delete-button:disabled {
          border-color: #435367;
          background: #1b2a3b;
          color: #8b9aab;
          cursor: not-allowed;
        }

        .delete-form small {
          color: #91a8c2;
          font-size: 9px;
          line-height: 1.6;
        }

        .empty-state {
          display: grid;
          justify-items: center;
          gap: 10px;
          padding: 35px 15px;
          border: 1px dashed #35536b;
          border-radius: 12px;
          text-align: center;
        }

        .empty-state > span {
          color: #64dce2;
          font-size: 32px;
        }

        .empty-state strong {
          color: #e1efff;
          font-size: 13px;
        }

        .empty-state p {
          margin: 0;
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.7;
        }

        @media (max-width: 620px) {
          .media-page {
            gap: 13px;
          }

          .media-hero,
          .panel {
            padding: 14px;
          }

          .filter-form {
            grid-template-columns: 1fr;
          }

          .filter-actions {
            width: 100%;
          }

          .filter-button {
            flex: 1;
          }
        }

        @media (max-width: 390px) {
          .asset-form,
          .edit-form {
            grid-template-columns: 1fr;
          }

          .full-field {
            grid-column: auto;
          }

          .asset-heading {
            flex-direction: column;
          }
        }
      `}</style>
    </AdminShell>
  );
}
