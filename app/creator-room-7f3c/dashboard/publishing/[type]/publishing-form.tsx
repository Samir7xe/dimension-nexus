"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ProductManager from "@/app/creator-room-7f3c/product-manager";

type PublishingProductType =
  | "FASHION"
  | "ANDROID_APK"
  | "WEBSITE"
  | "PLAY_STORE_APP"
  | "ONLINE_TOOL"
  | "DIGITAL_PRODUCT";

type ProductManagerDepartment =
  | "FASHION"
  | "ANDROID_APK"
  | "WEBSITE"
  | "PLAY_STORE_APP"
  | "OTHER_TOOLS"
  | "DIGITAL_PRODUCTS";

type PublishingFormProps = {
  title: string;
  productType: PublishingProductType;
  description: string;
  productId?: string;
};

type ExistingFashionProduct = {
  id: string;
  type: string;
  name: string;
  slug: string;
  categoryId: string | null;
  subcategoryId: string | null;
  category?: { id: string } | null;
  subcategory?: { id: string } | null;
  fashionGender: string | null;
  fashionAgeGroup: string | null;
  fashionAffiliateUrl: string | null;
  fashionAvailability: string | null;
  fashionSeason: string | null;
  sellingPrice: string | number | null;
  originalPrice: string | number | null;
  shortDescription: string | null;
  description: string | null;
  publishStatus: string;
  status: string;
  logoMediaId: string | null;
  logo?: { id: string } | null;
  mediaItems?: { mediaId: string }[];
  displayOrder?: number;
  priority?: number;
  isFeatured?: boolean;
  isVisible?: boolean;
  currency?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoKeywords?: string | null;
  canonicalUrl?: string | null;
  configuration?: Record<string, unknown> | null;
  downloadConfig?: {
    mode?: string;
    apkUrl?: string | null;
    playStoreUrl?: string | null;
    comingSoonMessage?: string | null;
  } | null;
};

type Subcategory = {
  id: string;
  name: string;
  slug?: string;
  categoryId: string;
  isVisible?: boolean;
};

type Category = {
  id: string;
  name: string;
  scope?: "FASHION" | "APPLICATION_PRODUCT";
  subcategories?: Subcategory[];
};

type UploadedMedia = {
  id: string;
  name: string;
  fileName: string;
  fileUrl: string;
  mediaType: string;
  mimeType: string | null;
  altText: string | null;
  createdAt: string;
};

const DEPARTMENT_BY_TYPE: Record<
  PublishingProductType,
  ProductManagerDepartment
> = {
  FASHION: "FASHION",
  ANDROID_APK: "ANDROID_APK",
  WEBSITE: "WEBSITE",
  PLAY_STORE_APP: "PLAY_STORE_APP",
  ONLINE_TOOL: "OTHER_TOOLS",
  DIGITAL_PRODUCT: "DIGITAL_PRODUCTS",
};

const MAX_IMAGE_SIZE = 6 * 1024 * 1024;

const INITIAL_FASHION_FORM = {
  name: "",
  slug: "",
  categoryId: "",
  subcategoryId: "",
  gender: "MALE",
  ageGroup: "ADULT",
  sellingPrice: "",
  originalPrice: "",
  affiliateUrl: "",
  shortDescription: "",
  description: "",
  publishStatus: "draft",
};

function makeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 140);
}

function validHttpUrl(value: string) {
  try {
    const url = new URL(value.trim());

    return (
      ["https:", "http:"].includes(url.protocol) &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "একটি অপ্রত্যাশিত সমস্যা হয়েছে।";
}

function FashionPublishingForm({ productId }: { productId?: string }) {
  const router = useRouter();
  const [form, setForm] = useState(INITIAL_FASHION_FORM);

  const [existingProduct, setExistingProduct] =
    useState<ExistingFashionProduct | null>(null);

  const [existingMediaId, setExistingMediaId] = useState("");
  const [existingImagePreview, setExistingImagePreview] = useState("");

  const [loadingProduct, setLoadingProduct] = useState(Boolean(productId));

  const [categories, setCategories] = useState<Category[]>([]);
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [uploadedMediaId, setUploadedMediaId] = useState("");

  const [loadingCategories, setLoadingCategories] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const selectedCategory = categories.find(
    (category) => category.id === form.categoryId
  );

  const availableSubcategories = (
    selectedCategory?.subcategories || []
  ).filter(
    (subcategory) =>
      !subcategory.isVisible || subcategory.isVisible === true
  );

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const response = await fetch("/api/admin/products", {
          credentials: "same-origin",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Category লোড করা যায়নি।"
          );
        }

        if (active) {
          const fashionCategories = (
            Array.isArray(data.categories) ? data.categories : []
          ).filter(
            (category: Category) =>
              !category.scope || category.scope === "FASHION"
          );

          setCategories(fashionCategories);

          if (productId) {
            const product = (
              Array.isArray(data.products) ? data.products : []
            ).find(
              (item: ExistingFashionProduct) =>
                item.id === productId && item.type === "FASHION"
            ) as ExistingFashionProduct | undefined;

            if (!product) {
              throw new Error("এই Fashion Product-টি পাওয়া যায়নি।");
            }

            setExistingProduct(product);

            setForm({
              name: product.name || "",
              slug: product.slug || "",
              categoryId:
                product.categoryId || product.category?.id || "",
              subcategoryId:
                product.subcategoryId || product.subcategory?.id || "",
              gender: product.fashionGender || "MALE",
              ageGroup: product.fashionAgeGroup || "ADULT",

              sellingPrice:
                product.sellingPrice === null ||
                product.sellingPrice === undefined
                  ? ""
                  : String(product.sellingPrice),

              originalPrice:
                product.originalPrice === null ||
                product.originalPrice === undefined
                  ? ""
                  : String(product.originalPrice),

              affiliateUrl: product.fashionAffiliateUrl || "",
              shortDescription: product.shortDescription || "",
              description: product.description || "",

              publishStatus:
                product.publishStatus || product.status || "draft",
            });

            const mediaId =
              product.logoMediaId || product.logo?.id || "";

            setExistingMediaId(mediaId);

            if (mediaId) {
              const previewResponse = await fetch("/api/admin/media", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  action: "preview",
                  mediaIds: [mediaId],
                }),
                cache: "no-store",
              });

              const previewData = await previewResponse.json();

              if (
                active &&
                previewResponse.ok &&
                previewData.success &&
                previewData.previewUrls?.[mediaId]
              ) {
                setExistingImagePreview(
                  previewData.previewUrls[mediaId]
                );
              }
            }
          }
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoadingCategories(false);
          setLoadingProduct(false);
        }
      }
    }

    void loadCategories();

    return () => {
      active = false;
    };
  }, [productId]);

  useEffect(() => {
    if (!image) {
      setImagePreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(image);
    setImagePreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [image]);

  useEffect(() => {
    if (!success) return;

    const timeout = window.setTimeout(() => {
      setSuccess(false);
      router.push("/creator-room-7f3c/dashboard/products/FASHION");
    }, 1000);

    return () => window.clearTimeout(timeout);
  }, [success, router]);

  function updateField(
    field: keyof typeof INITIAL_FASHION_FORM,
    value: string
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function handleCategoryChange(categoryId: string) {
    setForm((current) => ({
      ...current,
      categoryId,
      subcategoryId: "",
    }));
  }

  function handleNameChange(value: string) {
    setForm((current) => ({
      ...current,
      name: value,
      slug: makeSlug(value),
    }));
  }

  function handleImageChange(file: File | null) {
    setError("");
    setUploadedMediaId("");

    if (!file) {
      setImage(null);
      return;
    }

    if (!file.type.toLowerCase().startsWith("image/")) {
      setError("শুধু Image ফাইল Upload করা যাবে।");
      return;
    }

    if (file.size <= 0 || file.size > MAX_IMAGE_SIZE) {
      setError("Image-এর সর্বোচ্চ Size 6 MB হতে পারবে।");
      return;
    }

    setImage(file);
  }

  async function uploadImage(): Promise<string> {
    if (!image) {
      if (existingMediaId) return existingMediaId;

      throw new Error("একটি Product Image Upload করুন।");
    }

    if (uploadedMediaId) return uploadedMediaId;

    setUploading(true);

    try {
      const signResponse = await fetch("/api/admin/media", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "sign",
          fileName: image.name,
          mimeType: image.type,
          fileSize: image.size,
        }),
      });

      const signData = await signResponse.json();

      if (!signResponse.ok || !signData.success) {
        throw new Error(
          signData.message || "Image Upload URL তৈরি করা যায়নি।"
        );
      }

      const uploadUrl = new URL(signData.signedUrl);

      if (signData.storageProvider !== "r2" && signData.token) {
        uploadUrl.searchParams.set("token", signData.token);
      }

      const uploadHeaders =
        signData.uploadHeaders &&
        typeof signData.uploadHeaders === "object"
          ? signData.uploadHeaders
          : { "Content-Type": image.type };

      const uploadResponse = await fetch(uploadUrl.toString(), {
        method: "PUT",
        headers: uploadHeaders,
        body: image,
      });

      if (!uploadResponse.ok) {
        throw new Error("Storage-এ Image Upload ব্যর্থ হয়েছে।");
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
          fileName: image.name,
          mimeType: image.type,
          fileSize: image.size,
          altText: form.name.trim(),
        }),
      });

      const completeData = await completeResponse.json();

      if (
        !completeResponse.ok ||
        !completeData.success ||
        !completeData.media?.id
      ) {
        throw new Error(
          completeData.message ||
            "Image Media Library-তে সংরক্ষণ করা যায়নি।"
        );
      }

      const media = completeData.media as UploadedMedia;

      if (
        media.mediaType !== "IMAGE" &&
        !media.mimeType?.toLowerCase().startsWith("image/")
      ) {
        throw new Error("Uploaded ফাইলটি Image হিসেবে নিশ্চিত হয়নি।");
      }

      setUploadedMediaId(media.id);

      return media.id;
    } finally {
      setUploading(false);
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving || uploading) return;

    setError("");

    if (!form.name.trim()) {
      setError("Product Name লিখুন।");
      return;
    }

    if (!form.slug.trim()) {
      setError("একটি সঠিক Slug লিখুন।");
      return;
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())) {
      setError(
        "Slug-এ ছোট হাতের ইংরেজি অক্ষর, সংখ্যা এবং hyphen ব্যবহার করুন।"
      );
      return;
    }

    if (!form.categoryId) {
      setError("একটি Category নির্বাচন করুন।");
      return;
    }

    if (
      form.subcategoryId &&
      !availableSubcategories.some(
        (subcategory) => subcategory.id === form.subcategoryId
      )
    ) {
      setError("নির্বাচিত Subcategory এই Category-র অন্তর্ভুক্ত নয়।");
      return;
    }

    if (!form.gender) {
      setError("Gender নির্বাচন করুন।");
      return;
    }

    if (!form.ageGroup) {
      setError("Audience Age Group নির্বাচন করুন।");
      return;
    }

    if (
      !form.affiliateUrl.trim() ||
      !validHttpUrl(form.affiliateUrl)
    ) {
      setError("সঠিক HTTP অথবা HTTPS Affiliate URL দিন।");
      return;
    }

    if (
      form.sellingPrice.trim() &&
      (!/^\d{1,10}(?:\.\d{1,2})?$/.test(form.sellingPrice) ||
        Number(form.sellingPrice) < 0)
    ) {
      setError("সঠিক Price লিখুন।");
      return;
    }

    if (
      form.originalPrice.trim() &&
      (!/^\d{1,10}(?:\.\d{1,2})?$/.test(form.originalPrice) ||
        Number(form.originalPrice) < 0)
    ) {
      setError("সঠিক Old Price লিখুন।");
      return;
    }

    if (
      form.sellingPrice.trim() &&
      form.originalPrice.trim() &&
      Number(form.originalPrice) < Number(form.sellingPrice)
    ) {
      setError("Old Price, Price-এর চেয়ে কম হতে পারবে না।");
      return;
    }

    if (!form.shortDescription.trim()) {
      setError("Short Description লিখুন।");
      return;
    }

    if (!form.description.trim()) {
      setError("Long Description লিখুন।");
      return;
    }

    if (!image && !uploadedMediaId && !existingMediaId) {
      setError("একটি Product Image Upload করুন।");
      return;
    }

    setSaving(true);

    try {
      const mediaId = await uploadImage();

      const payload = {
        id: productId || undefined,

        name: form.name.trim(),
        slug: form.slug.trim(),

        type: "FASHION",

        customType: null,
        packageName: null,
        websiteUrl: null,
        accessUrl: null,

        fashionGender: form.gender,
        fashionAgeGroup: form.ageGroup,
        fashionAffiliateUrl: form.affiliateUrl.trim(),

        fashionAvailability:
          existingProduct?.fashionAvailability || null,

        fashionSeason:
          existingProduct?.fashionSeason || null,

        description: form.description.trim(),
        shortDescription: form.shortDescription.trim(),

        categoryId: form.categoryId,
        subcategoryId: form.subcategoryId || null,

        publishStatus: form.publishStatus,
        status: form.publishStatus,

        displayOrder: existingProduct?.displayOrder ?? 0,
        priority: existingProduct?.priority ?? 0,

        isFeatured: existingProduct?.isFeatured ?? false,
        isVisible: existingProduct?.isVisible ?? true,

        sellingPrice: form.sellingPrice.trim()
          ? Number(form.sellingPrice)
          : null,

        originalPrice: form.originalPrice.trim()
          ? Number(form.originalPrice)
          : null,

        currency: existingProduct?.currency || "INR",

        logoMediaId: mediaId,

        mediaIds: (existingProduct?.mediaItems || []).map(
          (item) => item.mediaId
        ),

        downloadMode:
          existingProduct?.downloadConfig?.mode || null,

        apkUrl:
          existingProduct?.downloadConfig?.apkUrl || null,

        playStoreUrl:
          existingProduct?.downloadConfig?.playStoreUrl || null,

        comingSoonMessage:
          existingProduct?.downloadConfig?.comingSoonMessage || null,

        customActionLabel:
          typeof existingProduct?.configuration?.customActionLabel === "string"
            ? existingProduct.configuration.customActionLabel
            : null,

        seoTitle: existingProduct?.seoTitle || null,
        seoDescription: existingProduct?.seoDescription || null,
        seoKeywords: existingProduct?.seoKeywords || null,
        canonicalUrl: existingProduct?.canonicalUrl || null,
      };

      const response = await fetch("/api/admin/products", {
        method: productId ? "PATCH" : "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Fashion Product Create করা যায়নি।"
        );
      }

      setError("");
      setForm(INITIAL_FASHION_FORM);
      setImage(null);
      setUploadedMediaId("");
      setExistingMediaId("");
      setExistingImagePreview("");
      setSuccess(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="fashion-publishing">
      <section className="fashion-hero">
        <span>DIMENSION NEXUS / FASHION</span>

        <h1>
          {productId ? "Edit Fashion Product" : "Fashion Publishing"}
        </h1>

        <p>
          {productId
            ? "আগের Fashion Product-এর তথ্য সংশোধন করে Update করুন।"
            : "নতুন Fashion Product তৈরি করুন এবং Publish করুন।"}
        </p>
      </section>

      <form className="fashion-form" onSubmit={handleCreate}>
        <fieldset
          className="form-lock"
          disabled={saving || uploading || success}
        >
        <div className="field">
          <label htmlFor="fashion-name">Product Name</label>

          <input
            id="fashion-name"
            value={form.name}
            onChange={(event) => handleNameChange(event.target.value)}
            maxLength={120}
            placeholder="Enter product name"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="fashion-slug">Slug</label>

          <input
            id="fashion-slug"
            value={form.slug}
            onChange={(event) => updateField("slug", event.target.value)}
            maxLength={140}
            placeholder="product-name"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="fashion-category">Category</label>

          <select
            id="fashion-category"
            value={form.categoryId}
            onChange={(event) =>
              handleCategoryChange(event.target.value)
            }
            required
            disabled={loadingCategories}
          >
            <option value="">
              {loadingCategories
                ? "Loading categories..."
                : "Select Category"}
            </option>

            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="fashion-subcategory">Subcategory</label>

          <select
            id="fashion-subcategory"
            value={form.subcategoryId}
            onChange={(event) =>
              updateField("subcategoryId", event.target.value)
            }
            disabled={
              loadingCategories ||
              !form.categoryId ||
              availableSubcategories.length === 0
            }
          >
            <option value="">
              {!form.categoryId
                ? "আগে Category নির্বাচন করুন"
                : availableSubcategories.length === 0
                  ? "এই Category-তে Subcategory নেই"
                  : "Select Subcategory"}
            </option>

            {availableSubcategories.map((subcategory) => (
              <option key={subcategory.id} value={subcategory.id}>
                {subcategory.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Gender</label>

          <div className="choice-row">
            {[
              ["MALE", "Male"],
              ["FEMALE", "Female"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={form.gender === value ? "choice active" : "choice"}
                aria-pressed={form.gender === value}
                onClick={() => updateField("gender", value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label htmlFor="fashion-age">Audience Age Group</label>

          <select
            id="fashion-age"
            value={form.ageGroup}
            onChange={(event) =>
              updateField("ageGroup", event.target.value)
            }
            required
          >
            <option value="CHILD">Child</option>
            <option value="TEENAGER">Teen</option>
            <option value="ADULT">Adult</option>
            <option value="ELDERLY">Senior</option>
          </select>
        </div>

        <div className="price-row">
          <div className="field">
            <label htmlFor="fashion-price">Price</label>

            <input
              id="fashion-price"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={form.sellingPrice}
              onChange={(event) =>
                updateField("sellingPrice", event.target.value)
              }
              placeholder="0.00"
            />
          </div>

          <div className="field">
            <label htmlFor="fashion-old-price">Old Price</label>

            <input
              id="fashion-old-price"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={form.originalPrice}
              onChange={(event) =>
                updateField("originalPrice", event.target.value)
              }
              placeholder="0.00"
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="fashion-affiliate">Affiliate URL</label>

          <input
            id="fashion-affiliate"
            type="url"
            inputMode="url"
            value={form.affiliateUrl}
            onChange={(event) =>
              updateField("affiliateUrl", event.target.value)
            }
            placeholder="https://example.com/product"
            maxLength={2000}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="fashion-image">Image Upload</label>

          <input
            id="fashion-image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            onChange={(event) =>
              handleImageChange(event.target.files?.[0] || null)
            }
            disabled={saving || uploading}
          />

          {(imagePreview || (!image && existingImagePreview)) && (
            <div className="image-preview">
              <img
                src={imagePreview || existingImagePreview}
                alt="Fashion product preview"
              />
            </div>
          )}

          {productId && existingMediaId && !image && (
            <p className="existing-image-note">
              আগের Product Image রাখা হয়েছে। নতুন Image দিলে সেটি পরিবর্তন হবে।
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="fashion-short-description">
            Short Description
          </label>

          <textarea
            id="fashion-short-description"
            rows={2}
            maxLength={2000}
            value={form.shortDescription}
            onChange={(event) =>
              updateField("shortDescription", event.target.value)
            }
            placeholder="Write a short 2–3 line description"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="fashion-long-description">
            Long Description
          </label>

          <textarea
            id="fashion-long-description"
            rows={6}
            value={form.description}
            onChange={(event) =>
              updateField("description", event.target.value)
            }
            placeholder="Write the full product description"
            required
          />
        </div>

        <div className="field">
          <label>Publish / Draft</label>

          <div className="choice-row">
            {[
              ["published", "Publish"],
              ["draft", "Draft"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={
                  form.publishStatus === value
                    ? "choice active"
                    : "choice"
                }
                aria-pressed={form.publishStatus === value}
                onClick={() => updateField("publishStatus", value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

<button
  className="create-button"
  type="submit"
  disabled={
    saving || uploading || loadingCategories || loadingProduct
  }
  aria-busy={saving || uploading}
>
  {loadingProduct ? (
    "Loading Product..."
  ) : uploading ? (
    <>
      <span className="button-spinner" />
      Uploading Image...
    </>
  ) : saving ? (
    <>
      <span className="button-spinner" />
      {productId ? "Updating..." : "Publishing..."}
    </>
  ) : productId ? (
    "Update Product"
  ) : (
    "Create & Publish"
  )}
</button>
        </fieldset>
      </form>

      <style jsx>{`
  .button-spinner {
    display: inline-block;
    width: 16px;
    height: 16px;
    border: 2px solid rgba(255, 255, 255, 0.35);
    border-top-color: #ffffff;
    border-radius: 50%;
    animation: button-spin 0.7s linear infinite;
    vertical-align: middle;
    margin-right: 9px;
  }

  @keyframes button-spin {
    to {
      transform: rotate(360deg);
    }
  }
`}</style>

      {success && (
        <div className="success-popup" role="status">
          {productId
            ? "Product Updated Successfully"
            : "Product Created Successfully"}
        </div>
      )}

      <style jsx>{`
        .fashion-publishing {
          width: 100%;
          min-width: 0;
          display: grid;
          gap: 18px;
          color: #eaf4ff;
        }

        .fashion-hero {
          padding: 23px 20px;
          border: 1px solid rgba(63, 190, 224, 0.25);
          border-radius: 15px;
          background:
            radial-gradient(
              ellipse at top right,
              rgba(24, 173, 201, 0.18),
              transparent 58%
            ),
            linear-gradient(135deg, #102d45, #091a2d);
        }

        .fashion-hero span {
          color: #55dce9;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.5px;
        }

        .fashion-hero h1 {
          margin: 9px 0 6px;
          color: #f2f8ff;
          font-size: clamp(24px, 5vw, 34px);
          line-height: 1.2;
          font-weight: 850;
        }

        .fashion-hero p {
          margin: 0;
          color: #a3bad0;
          font-size: 12px;
          line-height: 1.7;
        }

        .fashion-form {
          display: grid;
          gap: 16px;
          width: 100%;
          padding: 18px;
          border: 1px solid rgba(87, 176, 220, 0.2);
          border-radius: 15px;
          background: rgba(8, 25, 42, 0.86);
        }

        .form-lock {
          display: contents;
          min-width: 0;
          margin: 0;
          padding: 0;
          border: 0;
        }

        .field {
          display: grid;
          gap: 7px;
          min-width: 0;
        }

        .field label {
          color: #dceeff;
          font-size: 12px;
          font-weight: 750;
        }

        .field input,
        .field select,
        .field textarea {
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
          min-height: 43px;
          padding: 11px 12px;
          border: 1px solid #31516b;
          border-radius: 9px;
          outline: none;
          background: #07182a;
          color: #edf7ff;
          font: inherit;
          font-size: 12px;
        }

        .field textarea {
          min-height: 76px;
          resize: vertical;
          line-height: 1.65;
        }

        .field input:focus,
        .field select:focus,
        .field textarea:focus {
          border-color: #38d8e8;
          box-shadow: 0 0 0 2px rgba(56, 216, 232, 0.12);
        }

        .field input[type="file"] {
          padding: 9px;
          color: #a9c0d5;
        }

        .choice-row {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
        }

        .choice {
          min-width: 105px;
          min-height: 40px;
          padding: 9px 15px;
          border: 1px solid #31516b;
          border-radius: 9px;
          background: #0a2035;
          color: #b5c9dc;
          font-size: 12px;
          font-weight: 750;
          cursor: pointer;
        }

        .choice.active {
          border-color: #36cfe1;
          background: rgba(22, 119, 145, 0.28);
          color: #8cecff;
        }

        .price-row {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .image-preview {
          width: 100%;
          max-width: 180px;
          overflow: hidden;
          border: 1px solid #31516b;
          border-radius: 10px;
          background: #07182a;
        }

        .image-preview img {
          display: block;
          width: 100%;
          aspect-ratio: 1 / 1;
          object-fit: cover;
        }

        .existing-image-note {
          margin: 0;
          color: #8faec5;
          font-size: 11px;
          line-height: 1.6;
        }

        .form-error {
          margin: 0;
          padding: 10px 12px;
          border: 1px solid rgba(255, 111, 132, 0.4);
          border-radius: 8px;
          background: rgba(112, 35, 52, 0.2);
          color: #ffb4c0;
          font-size: 11px;
          line-height: 1.6;
        }

        .create-button {
          min-height: 46px;
          border: 1px solid #39d2df;
          border-radius: 10px;
          background: linear-gradient(100deg, #087e9c, #087c72);
          color: #ffffff;
          font-size: 13px;
          font-weight: 850;
          cursor: pointer;
        }

        .create-button:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .success-popup {
          position: fixed;
          z-index: 1000;
          top: 22px;
          left: 50%;
          transform: translateX(-50%);
          padding: 12px 19px;
          border: 1px solid rgba(87, 231, 184, 0.55);
          border-radius: 10px;
          background: #103b35;
          color: #a6ffdc;
          box-shadow: 0 12px 35px rgba(0, 0, 0, 0.35);
          font-size: 12px;
          font-weight: 800;
          white-space: nowrap;
          animation: popup-in 180ms ease-out, popup-out 250ms ease-in 750ms forwards;
        }

        @keyframes popup-in {
          from {
            opacity: 0;
            transform: translate(-50%, -8px);
          }
          to {
            opacity: 1;
            transform: translate(-50%, 0);
          }
        }

        @keyframes popup-out {
          to {
            opacity: 0;
            transform: translate(-50%, -8px);
          }
        }

        @media (max-width: 480px) {
          .fashion-form {
            padding: 14px;
          }

          .fashion-hero {
            padding: 19px 15px;
          }

          .price-row {
            gap: 9px;
          }

          .choice {
            flex: 1 1 0;
            min-width: 0;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .success-popup {
            animation: none;
          }
        }
      `}</style>
    </main>
  );
}

export default function PublishingForm({
  title,
  productType,
  description,
  productId,
}: PublishingFormProps) {
  const department = DEPARTMENT_BY_TYPE[productType];

  if (productType === "FASHION") {
    return <FashionPublishingForm productId={productId} />;
  }

  const hideOrganization =
    productType === "WEBSITE" ||
    productType === "PLAY_STORE_APP";

  return (
    <main className="publishing-page">
      <header className="publishing-heading">
        <div className="publishing-heading-copy">
          <span className="publishing-eyebrow">
            DIMENSION NEXUS / ADMIN / PUBLISHING
          </span>

          <h1>{title}</h1>

          <p>{description}</p>
        </div>

        <Link
          href="/creator-room-7f3c/dashboard"
          className="publishing-back"
          aria-label="Back to Admin Home"
        >
          <span aria-hidden="true">←</span>
          <span>Home</span>
        </Link>
      </header>

      <section className="publishing-form-container">
        <div className="publishing-form-intro">
          <span className="publishing-form-indicator">
            PUBLISHING WORKSPACE
          </span>

          <h2>Create {title}</h2>

          <p>
            প্রয়োজনীয় তথ্য পূরণ করে Product-টি Draft হিসেবে সংরক্ষণ
            অথবা Publish করুন। সংরক্ষিত Product পরিচালনার জন্য Home
            পেজের Product List ব্যবহার করুন।
          </p>
        </div>

        <ProductManager
          department={department}
          productId={productId}
          showProductList={false}
          showOrganization={!hideOrganization}
        />
      </section>

      <style jsx>{`
        .publishing-page {
          width: 100%;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 22px;
          color: #eaf4ff;
        }

        .publishing-heading {
          width: 100%;
          min-width: 0;
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 18px;
          padding: 8px 2px 20px;
          border-bottom: 2px solid rgba(72, 181, 226, 0.3);
        }

        .publishing-heading-copy {
          min-width: 0;
        }

        .publishing-eyebrow,
        .publishing-form-indicator {
          display: inline-block;
          color: #38d8ec;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .publishing-heading h1 {
          margin: 9px 0 6px;
          color: #f2f8ff;
          font-size: clamp(24px, 4vw, 34px);
          line-height: 1.2;
          font-weight: 850;
          overflow-wrap: anywhere;
        }

        .publishing-heading p {
          margin: 0;
          color: #9bb2c9;
          font-size: 13px;
          line-height: 1.7;
        }

        .publishing-back {
          flex: 0 0 auto;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          min-height: 40px;
          padding: 0 13px;
          border: 1px solid rgba(87, 176, 220, 0.3);
          border-radius: 10px;
          color: #c8eaff;
          background: rgba(25, 67, 99, 0.3);
          text-decoration: none;
          font-size: 12px;
          font-weight: 700;
          transition:
            background 0.2s ease,
            border-color 0.2s ease,
            transform 0.2s ease;
        }

        .publishing-back:hover {
          background: rgba(30, 117, 158, 0.25);
          border-color: #36cde5;
          transform: translateY(-1px);
        }

        .publishing-back span:first-child {
          font-size: 19px;
          line-height: 1;
        }

        .publishing-form-container {
          width: 100%;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .publishing-form-intro {
          padding: 17px 18px;
          border: 1px solid rgba(87, 176, 220, 0.2);
          border-radius: 14px;
          background:
            radial-gradient(
              ellipse at top right,
              rgba(26, 158, 194, 0.1),
              transparent 55%
            ),
            rgba(10, 30, 49, 0.72);
        }

        .publishing-form-intro h2 {
          margin: 7px 0 6px;
          color: #edf7ff;
          font-size: 19px;
          font-weight: 800;
        }

        .publishing-form-intro p {
          max-width: 760px;
          margin: 0;
          color: #9bb2c9;
          font-size: 12px;
          line-height: 1.75;
        }

        @media (max-width: 560px) {
          .publishing-page {
            gap: 16px;
          }

          .publishing-heading {
            align-items: flex-start;
            flex-direction: column;
            gap: 13px;
            padding-bottom: 15px;
          }

          .publishing-back {
            min-height: 36px;
          }

          .publishing-form-intro {
            padding: 14px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .publishing-back {
            transition: none;
          }
        }
      `}</style>
    </main>
  );
}
