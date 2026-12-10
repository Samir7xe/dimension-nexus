
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

const PAGE_PATH = "/creator-room-7f3c/information/media";

const allowedTypes = ["IMAGE", "VIDEO", "AUDIO", "DOCUMENT", "OTHER"] as const;

type MediaType = (typeof allowedTypes)[number];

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
    !["https:", "http:"].includes(parsedUrl.protocol) ||
    !allowedTypes.includes(mediaType as MediaType) ||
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
  save: "মিডিয়া তথ্য সংরক্ষণ করা যায়নি।",
  delete: "মিডিয়া Asset মুছে ফেলা যায়নি।",
  "not-found": "এই Media Asset খুঁজে পাওয়া যায়নি।",
  "in-use": "এই Asset কোনো Product বা Product Logo-তে ব্যবহৃত হচ্ছে। আগে সেই সংযোগ সরাতে হবে।",
};

const successMessages: Record<string, string> = {
  added: "নতুন Media Asset যোগ হয়েছে।",
  updated: "Media Asset-এর তথ্য আপডেট হয়েছে।",
  deleted: "Media Asset মুছে ফেলা হয়েছে।",
};

export default async function MediaLibrary({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireAdmin();

  const params = await searchParams;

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
      createdAt: true,
      _count: {
        select: {
          productLinks: true,
          logoProducts: true,
        },
      },
    },
  });

  const imageCount = assets.filter((a) => a.mediaType === "IMAGE").length;
  const videoCount = assets.filter((a) => a.mediaType === "VIDEO").length;
  const otherCount = assets.length - imageCount - videoCount;

  return (
    <AdminShell
      activeGroup="information"
      title="Media Library"
      description="Manage images, videos, logos and other media assets."
    >
      <main className="media-page">
        <section className="intro">
          <span className="eyebrow">ASSET MANAGEMENT</span>
          <h2>Media Library</h2>
          <p>
            আপনার Website-এর ছবি, ভিডিও, Logo এবং অন্যান্য Media
            Reference এখানে পরিচালনা করুন।
          </p>

          <div className="stats">
            <div>
              <strong>{assets.length}</strong>
              <small>Total Assets</small>
            </div>
            <div>
              <strong>{imageCount}</strong>
              <small>Images</small>
            </div>
            <div>
              <strong>{videoCount}</strong>
              <small>Videos</small>
            </div>
            <div>
              <strong>{otherCount}</strong>
              <small>Others</small>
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
          <span className="eyebrow">ADD NEW ASSET</span>
          <h2>Add Media Details</h2>
          <p className="hint">
            আগে থেকে Storage-এ থাকা ফাইলের URL এখানে যোগ করুন।
            সরাসরি ফাইল Upload করার সুবিধার জন্য Storage integration
            আলাদাভাবে যুক্ত করতে হবে।
          </p>

          <form action={addMedia}>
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

            <label>
              File URL
              <input
                name="fileUrl"
                type="url"
                required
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

            <label>
              Folder
              <input
                name="folder"
                maxLength={100}
                placeholder="logos, products, banners"
              />
            </label>

            <button className="primary-button" type="submit">
              Add Media Asset
            </button>
          </form>
        </section>

        <section className="panel">
          <div className="collection-heading">
            <div>
              <span className="eyebrow">LIBRARY COLLECTION</span>
              <h2>Saved Media Assets</h2>
            </div>
            <span className="total-count">{assets.length} Assets</span>
          </div>

          {assets.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">▧</div>
              <strong>No Media Assets Yet</strong>
              <p>নতুন Asset যোগ করলে এখানে দেখা যাবে।</p>
            </div>
          ) : (
            <div className="asset-list">
              {assets.map((asset) => {
                const isUsed =
                  asset._count.productLinks > 0 ||
                  asset._count.logoProducts > 0;

                return (
                  <article className="asset-card" key={asset.id}>
                    <div className="asset-top">
                      <div className="asset-icon">
                        {asset.mediaType === "IMAGE"
                          ? "▧"
                          : asset.mediaType === "VIDEO"
                            ? "▷"
                            : asset.mediaType === "AUDIO"
                              ? "♫"
                              : asset.mediaType === "DOCUMENT"
                                ? "▤"
                                : "◇"}
                      </div>

                      <div className="asset-info">
                        <strong>{asset.name}</strong>
                        <small>{asset.fileName}</small>
                      </div>

                      <span className="type">{asset.mediaType}</span>
                    </div>

                    <div className="asset-details">
                      <p>
                        <b>Folder:</b> {asset.folder || "Uncategorized"}
                      </p>
                      <p>
                        <b>MIME:</b> {asset.mimeType || "Not specified"}
                      </p>

                      {asset.altText && (
                        <p>
                          <b>Alt Text:</b> {asset.altText}
                        </p>
                      )}

                      <p>
                        <b>Product Links:</b>{" "}
                        {asset._count.productLinks}
                      </p>

                      <p>
                        <b>Product Logos:</b>{" "}
                        {asset._count.logoProducts}
                      </p>

                      <a
                        href={asset.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open Media URL
                      </a>

                      <small>
                        Added: {asset.createdAt.toLocaleDateString("en-IN")}
                      </small>
                    </div>

                    <details className="edit-panel">
                      <summary>Edit Media Details</summary>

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

                        <label>
                          Folder
                          <input
                            name="folder"
                            maxLength={100}
                            defaultValue={asset.folder || ""}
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
                          ? "Currently Used - Cannot Delete"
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
          max-width: 1000px;
          margin: 0 auto;
          color: #eaf4ff;
          padding-bottom: 20px;
        }

        .intro, .panel {
          padding: 21px;
          margin-bottom: 20px;
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }

        .intro {
          background: linear-gradient(125deg,#10243e,#0b182b);
        }

        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        h2 {
          margin: 9px 0 13px;
          font-size: 20px;
        }

        .intro p, .hint {
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(4,minmax(0,1fr));
          gap: 9px;
          margin-top: 18px;
        }

        .stats div {
          display: grid;
          gap: 5px;
          padding: 12px;
          border: 1px solid #29445d;
          border-radius: 11px;
          background: #09182a;
        }

        .stats strong {
          color: #22d3ee;
          font-size: 21px;
        }

        .stats small {
          color: #91a8c2;
          font-size: 10px;
        }

        form {
          display: grid;
          gap: 14px;
          margin-top: 17px;
        }

        label {
          display: grid;
          gap: 7px;
          color: #b7c8dc;
          font-size: 12px;
        }

        input, select {
          width: 100%;
          box-sizing: border-box;
          padding: 13px;
          border: 1px solid #304761;
          border-radius: 10px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font: inherit;
          font-size: 13px;
        }

        input:focus, select:focus {
          border-color: #22d3ee;
        }

        button {
          min-height: 44px;
          border: 0;
          border-radius: 10px;
          font: inherit;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          transition: opacity .2s, transform .2s;
        }

        button:active {
          transform: scale(.985);
        }

        button:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .primary-button {
          padding: 12px 17px;
          background: linear-gradient(110deg,#70e8dc,#75a8ff);
          color: #061526;
        }

        .notice {
          padding: 13px;
          margin-bottom: 15px;
          border-radius: 10px;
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

        .collection-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .total-count {
          padding: 7px 10px;
          border-radius: 20px;
          color: #8be7f4;
          background: #103449;
          font-size: 10px;
          white-space: nowrap;
        }

        .empty {
          display: grid;
          justify-items: center;
          gap: 8px;
          padding: 30px 15px;
          border: 1px dashed #38516a;
          border-radius: 12px;
          color: #91a8c2;
          text-align: center;
        }

        .empty-icon {
          display: grid;
          place-items: center;
          width: 48px;
          height: 48px;
          border-radius: 14px;
          color: #22d3ee;
          background: #102c40;
          font-size: 25px;
        }

        .empty strong {
          color: #dcecff;
          font-size: 13px;
        }

        .empty p {
          margin: 0;
          font-size: 11px;
        }

        .asset-list {
          display: grid;
          gap: 13px;
          margin-top: 15px;
        }

        .asset-card {
          padding: 15px;
          border: 1px solid #29445d;
          border-radius: 13px;
          background: #09182a;
        }

        .asset-top {
          display: flex;
          align-items: center;
          gap: 11px;
        }

        .asset-icon {
          display: grid;
          place-items: center;
          width: 44px;
          height: 44px;
          flex-shrink: 0;
          border-radius: 11px;
          color: #22d3ee;
          background: #102c40;
          font-size: 21px;
        }

        .asset-info {
          display: grid;
          gap: 5px;
          min-width: 0;
          flex: 1;
        }

        .asset-info strong {
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .asset-info small, .asset-details small {
          color: #8199b4;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .type {
          padding: 6px 9px;
          border-radius: 20px;
          color: #8be7f4;
          background: #103449;
          font-size: 9px;
          white-space: nowrap;
        }

        .asset-details {
          display: grid;
          gap: 8px;
          margin-top: 14px;
          padding-top: 12px;
          border-top: 1px solid #263c53;
        }

        .asset-details p {
          margin: 0;
          color: #91a8c2;
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .asset-details b {
          color: #d7e7f7;
        }

        .asset-details a {
          color: #22d3ee;
          font-size: 11px;
          text-decoration: none;
          overflow-wrap: anywhere;
        }

        .edit-panel {
          margin-top: 14px;
          border: 1px solid #29445d;
          border-radius: 10px;
          background: #0d2035;
        }

        .edit-panel summary {
          padding: 13px;
          color: #72e5ee;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .edit-form {
          padding: 0 13px 14px;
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

        @media(max-width:520px) {
          .intro, .panel {
            padding: 16px;
          }

          .stats {
            grid-template-columns: repeat(2,minmax(0,1fr));
          }

          .asset-top {
            flex-wrap: wrap;
          }

          .type {
            margin-left: 55px;
          }

          .collection-heading {
            align-items: flex-start;
          }
        }
      `}</style>
    </AdminShell>
  );
}
