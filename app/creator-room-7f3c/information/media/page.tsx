
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";

const COOKIE = "dimension_admin_session";
const PAGE_PATH = "/creator-room-7f3c/information/media";

function verifyToken(token: string, secret: string) {
  const [expiry, signature] = token.split(".");
  if (
    !expiry ||
    !signature ||
    !/^\d+$/.test(expiry) ||
    Number(expiry) <= Math.floor(Date.now() / 1000)
  ) return false;

  const expected = createHmac("sha256", secret).update(expiry).digest("hex");
  const received = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  return received.length === expectedBuffer.length &&
    timingSafeEqual(received, expectedBuffer);
}

async function requireAdmin() {
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const token = (await cookies()).get(COOKIE)?.value || "";

  if (!secret || !verifyToken(token, secret)) {
    redirect("/creator-room-7f3c");
  }
}

function getText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

async function addMedia(formData: FormData) {
  "use server";

  await requireAdmin();

  const name = getText(formData.get("name"));
  const fileName = getText(formData.get("fileName"));
  const fileUrl = getText(formData.get("fileUrl"));
  const mediaType = getText(formData.get("mediaType"));
  const mimeType = getText(formData.get("mimeType"));
  const altText = getText(formData.get("altText"));
  const folder = getText(formData.get("folder"));

  const allowedTypes = ["IMAGE", "VIDEO", "AUDIO", "DOCUMENT", "OTHER"];

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(fileUrl);
  } catch {
    redirect(`${PAGE_PATH}?error=url`);
  }

  if (
    !name || name.length > 150 ||
    !fileName || fileName.length > 255 ||
    !["https:", "http:"].includes(parsedUrl.protocol) ||
    !allowedTypes.includes(mediaType) ||
    mimeType.length > 120 ||
    altText.length > 300 ||
    folder.length > 100
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  try {
    await prisma.mediaAsset.create({
      data: {
        name,
        fileName,
        fileUrl: parsedUrl.toString(),
        mediaType: mediaType as
          "IMAGE" | "VIDEO" | "AUDIO" | "DOCUMENT" | "OTHER",
        mimeType: mimeType || null,
        altText: altText || null,
        folder: folder || null,
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=save`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=added`);
}

const errors: Record<string, string> = {
  url: "সঠিক HTTP অথবা HTTPS URL দিন।",
  invalid: "তথ্যগুলো যাচাই করে আবার চেষ্টা করুন।",
  save: "মিডিয়া তথ্য সংরক্ষণ করা যায়নি।",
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
    },
  });

  const imageCount = assets.filter(a => a.mediaType === "IMAGE").length;
  const videoCount = assets.filter(a => a.mediaType === "VIDEO").length;

  return (
    <AdminShell
      activeGroup="information"
      title="Media Library"
      description="Manage image, video, logo and other media references."
    >
      <main className="media-page">
        <section className="intro">
          <span className="eyebrow">ASSET MANAGEMENT</span>
          <h2>Media Library</h2>
          <p>
            Keep media references organized with names, file URLs,
            media types, folders and accessibility descriptions.
          </p>

          <div className="stats">
            <div><strong>{assets.length}</strong><small>Total Assets</small></div>
            <div><strong>{imageCount}</strong><small>Images</small></div>
            <div><strong>{videoCount}</strong><small>Videos</small></div>
          </div>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            {errors[params.error] || "কাজটি সম্পন্ন করা যায়নি।"}
          </div>
        )}

        {params.success && (
          <div className="notice success" role="status">
            মিডিয়া তথ্য Library-তে সংরক্ষিত হয়েছে।
          </div>
        )}

        <section className="panel">
          <span className="eyebrow">ADD ASSET REFERENCE</span>
          <h2>Add Media Details</h2>
          <p className="hint">
            এই পর্যায়ে আগে থেকে Storage-এ থাকা ফাইলের URL যোগ করা যাবে।
            সরাসরি ফাইল আপলোডের সুবিধা Storage integration-এর পর যুক্ত হবে।
          </p>

          <form action={addMedia}>
            <label>
              Asset Name
              <input
                name="name"
                required
                maxLength={150}
                placeholder="e.g. Dimension Nexus Logo"
              />
            </label>

            <label>
              File Name
              <input
                name="fileName"
                required
                maxLength={255}
                placeholder="e.g. dimension-logo.png"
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
                placeholder="e.g. image/png"
              />
            </label>

            <label>
              Alt Text
              <input
                name="altText"
                maxLength={300}
                placeholder="Describe the image for accessibility"
              />
            </label>

            <label>
              Folder
              <input
                name="folder"
                maxLength={100}
                placeholder="e.g. logos, products, banners"
              />
            </label>

            <button type="submit">+ Add Media Reference</button>
          </form>
        </section>

        <section className="panel">
          <span className="eyebrow">LIBRARY COLLECTION</span>
          <h2>Saved Media Assets</h2>

          {assets.length === 0 ? (
            <div className="empty">
              এখনো কোনো Media Asset যোগ করা হয়নি।
            </div>
          ) : (
            <div className="asset-list">
              {assets.map(asset => (
                <article className="asset-card" key={asset.id}>
                  <div className="asset-top">
                    <div className="asset-icon">
                      {asset.mediaType === "IMAGE" ? "▧" :
                       asset.mediaType === "VIDEO" ? "▷" :
                       asset.mediaType === "AUDIO" ? "♫" :
                       asset.mediaType === "DOCUMENT" ? "▤" : "◇"}
                    </div>

                    <div className="asset-info">
                      <strong>{asset.name}</strong>
                      <small>{asset.fileName}</small>
                    </div>

                    <span className="type">{asset.mediaType}</span>
                  </div>

                  <div className="asset-details">
                    <p><b>Folder:</b> {asset.folder || "Uncategorized"}</p>
                    <p><b>MIME:</b> {asset.mimeType || "Not specified"}</p>

                    {asset.altText && (
                      <p><b>Alt:</b> {asset.altText}</p>
                    )}

                    <a
                      href={asset.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open Media URL ↗
                    </a>

                    <small>
                      Added: {asset.createdAt.toLocaleDateString("en-IN")}
                    </small>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <style>{`
        .media-page { max-width: 1000px; margin: 0 auto; color: #eaf4ff; }
        .intro, .panel {
          padding: 20px; margin-bottom: 20px;
          border: 1px solid #243951; border-radius: 17px;
          background: #0d1c30;
        }
        .intro { background: linear-gradient(125deg,#10243e,#0b182b); }
        .eyebrow { color: #22d3ee; font-size: 10px; font-weight: 800; letter-spacing: 1.5px; }
        h2 { margin: 9px 0 13px; font-size: 20px; }
        .intro p, .hint { color: #91a8c2; font-size: 12px; line-height: 1.7; }
        .stats { display: flex; gap: 9px; margin-top: 18px; }
        .stats div {
          flex: 1; display: grid; gap: 5px; padding: 12px;
          border: 1px solid #29445d; border-radius: 11px; background: #09182a;
        }
        .stats strong { color: #22d3ee; font-size: 21px; }
        .stats small { color: #91a8c2; font-size: 10px; }
        form { display: grid; gap: 14px; margin-top: 17px; }
        label { display: grid; gap: 7px; color: #b7c8dc; font-size: 12px; }
        input, select {
          width: 100%; box-sizing: border-box; padding: 13px;
          border: 1px solid #304761; border-radius: 10px;
          outline: none; background: #081629; color: #edf5ff;
          font: inherit; font-size: 13px;
        }
        input:focus, select:focus { border-color: #22d3ee; }
        button {
          min-height: 46px; border: 0; border-radius: 11px;
          background: linear-gradient(110deg,#70e8dc,#75a8ff);
          color: #061526; font-weight: 800; cursor: pointer;
        }
        .notice { padding: 13px; margin-bottom: 15px; border-radius: 10px; font-size: 12px; }
        .error { color: #ffb3bd; background: #4b1e2a; border: 1px solid #8c4554; }
        .success { color: #8af0c9; background: #10372f; border: 1px solid #286b5b; }
        .empty {
          padding: 18px; border: 1px dashed #38516a; border-radius: 12px;
          color: #91a8c2; font-size: 13px; text-align: center;
        }
        .asset-list { display: grid; gap: 12px; margin-top: 15px; }
        .asset-card {
          padding: 14px; border: 1px solid #29445d;
          border-radius: 12px; background: #09182a;
        }
        .asset-top { display: flex; align-items: center; gap: 10px; }
        .asset-icon {
          display: grid; place-items: center; width: 42px; height: 42px;
          flex-shrink: 0; border-radius: 11px; color: #22d3ee;
          background: #102c40; font-size: 21px;
        }
        .asset-info { display: grid; gap: 5px; min-width: 0; flex: 1; }
        .asset-info strong { font-size: 12px; overflow-wrap: anywhere; }
        .asset-info small, .asset-details small { color: #8199b4; font-size: 10px; overflow-wrap: anywhere; }
        .type {
          padding: 6px 8px; border-radius: 20px; color: #8be7f4;
          background: #103449; font-size: 9px; white-space: nowrap;
        }
        .asset-details {
          display: grid; gap: 7px; margin-top: 13px; padding-top: 11px;
          border-top: 1px solid #263c53;
        }
        .asset-details p { margin: 0; color: #91a8c2; font-size: 11px; overflow-wrap: anywhere; }
        .asset-details b { color: #d7e7f7; }
        .asset-details a { color: #22d3ee; font-size: 11px; text-decoration: none; overflow-wrap: anywhere; }
        @media(max-width:430px) {
          .intro, .panel { padding: 16px; }
          .stats { gap: 6px; }
          .stats div { padding: 9px; }
          .asset-top { flex-wrap: wrap; }
          .type { margin-left: 52px; }
        }
      `}</style>
    </AdminShell>
  );
}
