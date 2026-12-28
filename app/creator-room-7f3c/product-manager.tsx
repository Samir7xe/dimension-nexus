
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";

import ProductDescriptionEditor from "@/components/ProductDescriptionEditor";
import ProductTypeFields from "@/components/ProductTypeFields";
import AdminApkManager from "@/components/AdminApkManager";

type MediaAsset = {
  id: string;
  name: string;
  fileName: string;
  fileUrl: string;
  mediaType: string;
  mimeType: string | null;
  altText: string | null;
  createdAt: string;
};

type Category = {
  id: string;
  name: string;
  scope?: "FASHION" | "APPLICATION_PRODUCT";
  displayOrder?: number;
  subcategories: {
    id: string;
    name: string;
    categoryId: string;
  }[];
};

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  shortDescription: string | null;
  type: string;
  customType: string | null;
  packageName?: string | null;
  websiteUrl: string | null;
  configuration?: Record<string, unknown> | null;
  accessUrl: string | null;
  fashionAffiliateUrl?: string | null;
  fashionGender?: string | null;
  fashionAgeGroup?: string | null;
  fashionAvailability?: string | null;
  fashionSeason?: string | null;
  status: string;
  publishStatus: string;
  isFeatured: boolean;
  isVisible: boolean;
  displayOrder: number;
  priority: number;
  sellingPrice: string | number | null;
  originalPrice: string | number | null;
  currency: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  seoKeywords: string | null;
  canonicalUrl: string | null;
  categoryId: string | null;
  subcategoryId: string | null;
  category: { id: string; name: string } | null;
  subcategory: { id: string; name: string } | null;
  logoMediaId: string | null;
  logo: MediaAsset | null;
  mediaItems: {
    id: string;
    mediaId: string;
    media: MediaAsset;
    displayOrder: number;
  }[];
  downloadConfig: {
    mode: string;
    isEnabled: boolean;
    apkUrl: string | null;
    playStoreUrl: string | null;
    comingSoonMessage: string | null;
  } | null;
  createdAt: string;
};

type DescriptionVersion = {
  id: string;
  productId: string;
  version: number;
  description: string | null;
  changeNote: string | null;
  createdAt: string;
  createdBy: {
    id: string;
    name: string | null;
    email: string;
  } | null;
};

type ProductDepartment =
  | "ALL"
  | "FASHION"
  | "APPLICATION_PRODUCT"
  | "ANDROID_APK"
  | "PLAY_STORE_APP"
  | "WEBSITE"
  | "OTHER_TOOLS"
  | "DIGITAL_PRODUCTS";

type ProductManagerProps = {
  department?: ProductDepartment;
  showForm?: boolean;
  showProductList?: boolean;
  showOrganization?: boolean;
  productId?: string;
  hideHeader?: boolean;
};
type FormState = {
  name: string;
  slug: string;
  type: string;
  customType: string;
  packageName: string;
  websiteUrl: string;
  accessUrl: string;
  fashionAffiliateUrl: string;
  fashionGender: string;
  fashionAgeGroup: string;
  customActionLabel: string;
  fashionAvailability: string;
  fashionSeason: string;
  description: string;
  shortDescription: string;
  categoryId: string;
  subcategoryId: string;
  publishStatus: string;
  displayOrder: string;
  priority: string;
  isFeatured: boolean;
  isVisible: boolean;
  sellingPrice: string;
  originalPrice: string;
  currency: string;
  downloadMode: string;
  apkUrl: string;
  playStoreUrl: string;
  comingSoonMessage: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  canonicalUrl: string;
  logoMediaId: string;
  mediaIds: string[];
};

const PRODUCT_TYPES = [
  ["FASHION", "Fashion"],
  ["ANDROID_APK", "APK Application"],
  ["PLAY_STORE_APP", "Play Store App"],
  ["WEBSITE", "Website"],
  ["WEB_APP", "Web App"],
  ["ONLINE_TOOL", "Online Tool"],
  ["DIGITAL_PRODUCT", "Digital Product"],
] as const;


const PUBLISH_STATUSES = [
  ["draft", "Draft"],
  ["published", "Published"],
  ["archived", "Archived"],
] as const;

const DOWNLOAD_MODES = [
  ["APK", "Direct APK Download"],
  ["PLAY_STORE", "Google Play Store"],
  ["COMING_SOON", "Coming Soon"],
] as const;

const FASHION_GENDERS = [
  ["MALE", "Male"],
  ["FEMALE", "Female"],
] as const;

const FASHION_AGE_GROUPS = [
  ["CHILD", "Child"],
  ["TEENAGER", "Teenager"],
  ["ADULT", "Adult"],
  ["ELDERLY", "Elderly"],
] as const;

const MAX_FILE_SIZE = 6 * 1024 * 1024;
const MAX_FILES_PER_UPLOAD = 10;
const MAX_GALLERY_ITEMS = 30;

const EMPTY_FORM: FormState = {
  name: "",
  slug: "",
  type: "DIGITAL_PRODUCT",
  customType: "",
  packageName: "",
  websiteUrl: "",
  customActionLabel: "",
  accessUrl: "",
  fashionAffiliateUrl: "",
  fashionGender: "",
  fashionAgeGroup: "",
  fashionAvailability: "",
  fashionSeason: "",
  description: "",
  shortDescription: "",
  categoryId: "",
  subcategoryId: "",
  publishStatus: "draft",
  displayOrder: "0",
  priority: "0",
  isFeatured: false,
  isVisible: true,
  sellingPrice: "",
  originalPrice: "",
  currency: "INR",
  downloadMode: "",
  apkUrl: "",
  playStoreUrl: "",
  comingSoonMessage: "",
  seoTitle: "",
  seoDescription: "",
  seoKeywords: "",
  canonicalUrl: "",
  logoMediaId: "",
  mediaIds: [],
};

function isImageMedia(media: MediaAsset | null | undefined) {
  if (!media) return false;

  return (
    media.mediaType === "IMAGE" ||
    Boolean(media.mimeType?.toLowerCase().startsWith("image/"))
  );
}

function isValidHttpUrl(value: string) {
  if (!value.trim()) return true;

  try {
    const url = new URL(value.trim());

    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function calculateDiscount(
  sellingPrice: string | number | null | undefined,
  originalPrice: string | number | null | undefined
): number | null {
  if (
    sellingPrice === null ||
    sellingPrice === undefined ||
    sellingPrice === "" ||
    originalPrice === null ||
    originalPrice === undefined ||
    originalPrice === ""
  ) {
    return null;
  }

  const selling = Number(sellingPrice);
  const original = Number(originalPrice);

  if (
    !Number.isFinite(selling) ||
    !Number.isFinite(original) ||
    selling < 0 ||
    original <= selling ||
    original <= 0
  ) {
    return null;
  }

  return Math.round(((original - selling) / original) * 100);
}

function formatPrice(
  price: string | number | null | undefined,
  currency: string | null | undefined
) {
  if (price === null || price === undefined || price === "") return "";

  const amount = Number(price);
  if (!Number.isFinite(amount)) return "";

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: (currency || "INR").toUpperCase(),
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency || "INR"} ${amount.toFixed(2)}`;
  }
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getProductDepartment(type: string): ProductDepartment {
  if (type === "FASHION") return "FASHION";
  return "APPLICATION_PRODUCT";
}

function getDefaultType(department: ProductDepartment) {
  if (department === "FASHION") return "FASHION";
  if (department === "ANDROID_APK") return "ANDROID_APK";
  if (department === "PLAY_STORE_APP") return "PLAY_STORE_APP";
  if (department === "WEBSITE") return "WEBSITE";
  if (department === "OTHER_TOOLS") return "ONLINE_TOOL";
  return "DIGITAL_PRODUCT";
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "একটি অপ্রত্যাশিত সমস্যা হয়েছে।";
}

export default function ProductManager({
  department = "ALL",
  showForm = true,
  showProductList = true,
  showOrganization = true,
  productId,
  hideHeader = false,
}: ProductManagerProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [editingId, setEditingId] = useState("");

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");

  const [search, setSearch] = useState("");
  const [mediaSearch, setMediaSearch] = useState("");
  const [showMedia, setShowMedia] = useState(false);
  const [showSeo, setShowSeo] = useState(false);
  const [showVersionHistory, setShowVersionHistory] = useState(false);

  const [form, setForm] = useState<FormState>({
    ...EMPTY_FORM,
    type: getDefaultType(department),
  });

  const [descriptionVersions, setDescriptionVersions] = useState<
    DescriptionVersion[]
  >([]);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [versionSaving, setVersionSaving] = useState(false);
  const [restoringVersionId, setRestoringVersionId] = useState("");
  const [versionChangeNote, setVersionChangeNote] = useState("");

  const isFashionDepartment = department === "FASHION";
  const isFashionForm = form.type === "FASHION";

  const categoryScope = isFashionForm
    ? "FASHION"
    : "APPLICATION_PRODUCT";

  const scopedCategories = useMemo(
    () =>
      categories
        .filter(
          (category) =>
            !category.scope || category.scope === categoryScope
        )
        .sort(
          (a, b) =>
            (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
        ),
    [categories, categoryScope]
  );

  const selectedCategory = scopedCategories.find(
    (category) => category.id === form.categoryId
  );

  const availableSubcategories =
    selectedCategory?.subcategories || [];

  const galleryMedia = useMemo(
    () => media.filter(isImageMedia),
    [media]
  );

  const filteredMedia = useMemo(() => {
    const query = mediaSearch.trim().toLowerCase();

    return galleryMedia.filter(
      (item) =>
        !query ||
        `${item.name} ${item.fileName} ${item.altText || ""}`
          .toLowerCase()
          .includes(query)
    );
  }, [galleryMedia, mediaSearch]);

  const departmentProducts = useMemo(
    () =>
      products.filter((product) => {
        if (department === "ALL") return true;

        return getProductDepartment(product.type) === department;
      }),
    [products, department]
  );

    const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return departmentProducts.filter((product) => {
      const matchesSearch =
        !query ||
        [
          product.name,
          product.slug,
          product.description || "",
          product.shortDescription || "",
          product.customType || "",
          product.category?.name || "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);

      return (
        matchesSearch &&
        ["draft", "published"].includes(product.publishStatus)
      );
    });
  }, [departmentProducts, search]);

  const descriptionErrors = useMemo(() => {
    if (!form.description) return [];

    try {
      const parsed = JSON.parse(form.description);

      if (parsed?.format !== "dimension-nexus-description-v1") {
        return [];
      }

      const errors: string[] = [];
      const html = String(parsed.html || "");
      const css = String(parsed.css || "");
      const javascript = String(parsed.javascript || "");

      if (/<\s*script\b/i.test(html)) {
        errors.push("HTML অংশে script tag ব্যবহার করা যাবে না।");
      }

      if (/\son[a-z]+\s*=/i.test(html)) {
        errors.push("HTML-এর inline event handler সরিয়ে দিন।");
      }

      if (/javascript\s*:/i.test(html)) {
        errors.push("HTML-এ javascript: URL ব্যবহার করা যাবে না।");
      }

      if (/@import\b/i.test(css)) {
        errors.push("CSS @import ব্যবহার করা যাবে না।");
      }

      if (javascript.includes("</script")) {
        errors.push("JavaScript-এ অনিরাপদ script closing sequence পাওয়া গেছে।");
      }

      return errors;
    } catch {
      return [];
    }
  }, [form.description]);

  const refreshPreviews = useCallback(async (mediaIds: string[]) => {
    const uniqueIds = [...new Set(mediaIds)].filter(Boolean);
    if (uniqueIds.length === 0) return;

    const collected: Record<string, string> = {};

    for (let index = 0; index < uniqueIds.length; index += 100) {
      const batch = uniqueIds.slice(index, index + 100);

      try {
        const response = await fetch("/api/admin/media", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "preview",
            mediaIds: batch,
          }),
          cache: "no-store",
        });

        const data = await response.json();

        if (response.ok && data.success && data.previewUrls) {
          Object.assign(collected, data.previewUrls);
        }
      } catch (error) {
        console.error("Media preview request failed:", error);
      }
    }

    setPreviewUrls((current) => ({ ...current, ...collected }));
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch("/api/admin/products", {
        credentials: "same-origin",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Products load করা যায়নি।");
      }

      const nextProducts = Array.isArray(data.products)
        ? data.products
        : [];
      const nextMedia = Array.isArray(data.media) ? data.media : [];

      setProducts(nextProducts);
      setCategories(Array.isArray(data.categories) ? data.categories : []);
      setMedia(nextMedia);

      const ids = new Set<string>();

      for (const item of nextMedia as MediaAsset[]) {
        if (isImageMedia(item)) ids.add(item.id);
      }

      for (const product of nextProducts as Product[]) {
        if (isImageMedia(product.logo)) ids.add(product.logo!.id);

        for (const item of product.mediaItems || []) {
          if (isImageMedia(item.media)) ids.add(item.media.id);
        }
      }

      if (ids.size > 0) {
        await refreshPreviews([...ids]);
      }

      setMessage("");
    } catch (error) {
      setMessage(getErrorMessage(error));
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }, [refreshPreviews]);

  const loadDescriptionVersions = useCallback(async (productId: string) => {
    if (!productId) {
      setDescriptionVersions([]);
      return;
    }

    setVersionsLoading(true);

    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(productId)}/description-versions`,
        {
          credentials: "same-origin",
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Version History load করা যায়নি।");
      }

      setDescriptionVersions(
        Array.isArray(data.versions) ? data.versions : []
      );
    } catch (error) {
      setDescriptionVersions([]);
      setMessage(getErrorMessage(error));
      setMessageType("error");
    } finally {
      setVersionsLoading(false);
    }
  }, []);

    useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (!productId || loading) return;

    const product = products.find((item) => item.id === productId);

    if (!product) {
      setMessage("নির্বাচিত Product পাওয়া যায়নি।");
      setMessageType("error");
      return;
    }

    startEditing(product);
  }, [productId, loading, products]);

  useEffect(() => {
    if (editingId) {
      void loadDescriptionVersions(editingId);
    } else {
      setDescriptionVersions([]);
      setVersionChangeNote("");
      setShowVersionHistory(false);
    }
  }, [editingId, loadDescriptionVersions]);

  function updateField<K extends keyof FormState>(
    key: K,
    value: FormState[K]
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateName(value: string) {
    setForm((current) => ({
      ...current,
      name: value,
      ...(!editingId
        ? {
            slug: value
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, ""),
          }
        : {}),
    }));
  }

  function resetForm() {
    setEditingId("");
    setForm({
      ...EMPTY_FORM,
      type: getDefaultType(department),
    });
    setShowSeo(false);
    setShowMedia(false);
    setMediaSearch("");
    setDescriptionVersions([]);
    setVersionChangeNote("");
    setShowVersionHistory(false);
  }

  function startEditing(product: Product) {
    setEditingId(product.id);

    const imageIds = (product.mediaItems || [])
      .filter((item) => isImageMedia(item.media))
      .map((item) => item.mediaId);

    setForm({
      name: product.name,
      slug: product.slug,
      type: product.type || getDefaultType(department),
      customType: product.customType || "",
      packageName: product.packageName || "",
      websiteUrl: product.websiteUrl || "",
      accessUrl: product.accessUrl || "",
            customActionLabel:
        product.configuration &&
        typeof product.configuration === "object" &&
        !Array.isArray(product.configuration) &&
        typeof product.configuration.customActionLabel === "string"
          ? product.configuration.customActionLabel.slice(0, 15)
          : "",
      fashionAffiliateUrl: product.fashionAffiliateUrl || "",
      fashionGender: product.fashionGender || "",
      fashionAgeGroup: product.fashionAgeGroup || "",
      fashionAvailability: product.fashionAvailability || "",
      fashionSeason: product.fashionSeason || "",
      description: product.description || "",
      shortDescription: product.shortDescription || "",
      categoryId: product.categoryId || product.category?.id || "",
      subcategoryId:
        product.subcategoryId || product.subcategory?.id || "",
      publishStatus: product.publishStatus || product.status || "draft",
      displayOrder: String(product.displayOrder ?? 0),
      priority: String(product.priority ?? 0),
      isFeatured: Boolean(product.isFeatured),
      isVisible: product.isVisible !== false,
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
      currency: (product.currency || "INR").toUpperCase(),
      downloadMode: product.downloadConfig?.mode || "",
      apkUrl: product.downloadConfig?.apkUrl || "",
      playStoreUrl: product.downloadConfig?.playStoreUrl || "",
      comingSoonMessage:
        product.downloadConfig?.comingSoonMessage || "",
      seoTitle: product.seoTitle || "",
      seoDescription: product.seoDescription || "",
      seoKeywords: product.seoKeywords || "",
      canonicalUrl: product.canonicalUrl || "",
      logoMediaId:
        product.logoMediaId ||
        (isImageMedia(product.logo) ? product.logo!.id : ""),
      mediaIds: imageIds,
    });

    setShowSeo(true);
    setShowMedia(true);
    setMessage("");

    document.getElementById("pm-product-form")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function renderImagePreview(
    item: MediaAsset,
    className?: string
  ) {
    const src = previewUrls[item.id];

    if (!src) {
      return (
        <div className={`pm-preview-placeholder ${className || ""}`}>
          Preview unavailable
        </div>
      );
    }

    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={className}
        src={src}
        alt={item.altText || item.name}
        loading="lazy"
      />
    );
  }

  function toggleGalleryImage(id: string) {
    const selected = galleryMedia.some((item) => item.id === id);

    if (!selected) {
      setMessage("Gallery-তে শুধু Image যোগ করা যাবে।");
      setMessageType("error");
      return;
    }

    setForm((current) => ({
      ...current,
      mediaIds: current.mediaIds.includes(id)
        ? current.mediaIds.filter((item) => item !== id)
        : current.mediaIds.length < MAX_GALLERY_ITEMS
          ? [...current.mediaIds, id]
          : current.mediaIds,
    }));
  }

  async function uploadFiles(files: FileList | File[]) {
    const selectedFiles = Array.from(files);

    if (selectedFiles.length === 0) return;

    if (selectedFiles.length > MAX_FILES_PER_UPLOAD) {
      setMessage(
        `একবারে সর্বোচ্চ ${MAX_FILES_PER_UPLOAD}টি Image Upload করতে পারবেন।`
      );
      setMessageType("error");
      return;
    }

    for (const file of selectedFiles) {
      if (!file.type.toLowerCase().startsWith("image/")) {
        setMessage(`${file.name}: শুধু Image ফাইল Upload করা যাবে।`);
        setMessageType("error");
        return;
      }

      if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
        setMessage(`${file.name}: ফাইলের Size 6 MB-এর বেশি হতে পারবে না।`);
        setMessageType("error");
        return;
      }
    }

    setUploading(true);
    setMessage("");
    let uploadedCount = 0;

    try {
      for (let index = 0; index < selectedFiles.length; index++) {
        const file = selectedFiles[index];

        setUploadProgress(
          `Uploading ${index + 1}/${selectedFiles.length}: ${file.name}`
        );

        const signResponse = await fetch("/api/admin/media", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "sign",
            fileName: file.name,
            mimeType: file.type,
            fileSize: file.size,
          }),
        });

        const signData = await signResponse.json();

        if (!signResponse.ok || !signData.success) {
          throw new Error(signData.message || "Upload URL তৈরি হয়নি।");
        }

        const uploadUrl = new URL(signData.signedUrl);
        const isR2 = signData.storageProvider === "r2";

        if (!isR2 && signData.token) {
          uploadUrl.searchParams.set("token", signData.token);
        }

        const uploadHeaders: Record<string, string> =
          signData.uploadHeaders &&
          typeof signData.uploadHeaders === "object"
            ? signData.uploadHeaders
            : { "Content-Type": file.type };

        const uploadResponse = await fetch(uploadUrl.toString(), {
          method: "PUT",
          headers: uploadHeaders,
          body: file,
        });

        if (!uploadResponse.ok) {
          throw new Error(`${file.name}: Storage-এ Upload ব্যর্থ হয়েছে।`);
        }

        const completeResponse = await fetch("/api/admin/media", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "complete",
            storageKey: signData.storageKey,
            fileName: file.name,
            mimeType: file.type,
            fileSize: file.size,
            altText: "",
          }),
        });

        const completeData = await completeResponse.json();

        if (
          !completeResponse.ok ||
          !completeData.success ||
          !completeData.media
        ) {
          throw new Error(
            completeData.message ||
              `${file.name}: Media Library-তে সংরক্ষণ করা যায়নি।`
          );
        }

        const newMedia = completeData.media as MediaAsset;

        if (!isImageMedia(newMedia)) {
          throw new Error(
            `${file.name}: Media API Image হিসেবে ফাইলটি নিশ্চিত করেনি।`
          );
        }

        setMedia((current) =>
          current.some((item) => item.id === newMedia.id)
            ? current
            : [newMedia, ...current]
        );

        await refreshPreviews([newMedia.id]);

        setForm((current) => ({
          ...current,
          logoMediaId: current.logoMediaId || newMedia.id,
          mediaIds:
            current.mediaIds.length < MAX_GALLERY_ITEMS &&
            !current.mediaIds.includes(newMedia.id)
              ? [...current.mediaIds, newMedia.id]
              : current.mediaIds,
        }));

        uploadedCount++;
      }

      setMessage(
        `${uploadedCount}টি Image সফলভাবে Upload হয়েছে এবং Gallery-তে যোগ হয়েছে।`
      );
      setMessageType("success");
    } catch (error) {
      setMessage(getErrorMessage(error));
      setMessageType("error");
    } finally {
      setUploading(false);
      setUploadProgress("");
    }
  }

  async function saveDescriptionVersion() {
    if (!editingId) {
      setMessage("প্রথমে একটি Existing Product নির্বাচন করুন।");
      setMessageType("error");
      return;
    }

    if (descriptionErrors.length > 0) {
      setMessage("Description-এর Code Error ঠিক করার পর Version Save করুন।");
      setMessageType("error");
      return;
    }

    setVersionSaving(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(editingId)}/description-versions`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            description: form.description || null,
            changeNote: versionChangeNote,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Description version Save করা যায়নি।");
      }

      setVersionChangeNote("");
      await loadDescriptionVersions(editingId);

      setProducts((current) =>
        current.map((product) =>
          product.id === editingId
            ? { ...product, description: form.description || null }
            : product
        )
      );

      setMessage(data.message || "Description version saved successfully.");
      setMessageType("success");
    } catch (error) {
      setMessage(getErrorMessage(error));
      setMessageType("error");
    } finally {
      setVersionSaving(false);
    }
  }

  async function restoreDescriptionVersion(version: DescriptionVersion) {
    if (!editingId || restoringVersionId) return;

    if (
      !window.confirm(
        `Version ${version.version} Restore করতে চান? বর্তমান Description-এর জায়গায় এই Version বসবে।`
      )
    ) {
      return;
    }

    setRestoringVersionId(version.id);
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(editingId)}/description-versions`,
        {
          method: "PATCH",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ versionId: version.id }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Description version Restore করা যায়নি।");
      }

      const restoredDescription =
        typeof data.version?.description === "string"
          ? data.version.description
          : "";

      updateField("description", restoredDescription);

      setProducts((current) =>
        current.map((product) =>
          product.id === editingId
            ? { ...product, description: restoredDescription || null }
            : product
        )
      );

      await loadDescriptionVersions(editingId);
      setMessage(data.message || "Description version restored successfully.");
      setMessageType("success");
    } catch (error) {
      setMessage(getErrorMessage(error));
      setMessageType("error");
    } finally {
      setRestoringVersionId("");
    }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving || uploading) return;

    const invalid = (id: string, text: string) => {
      setMessage(text);
      setMessageType("error");
      document.getElementById(id)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      document.getElementById(id)?.focus();
    };

    if (!form.name.trim()) {
      invalid("pm-name", "Product Name লিখুন।");
      return;
    }

    if (!form.slug.trim()) {
      invalid("pm-slug", "Product Slug লিখুন।");
      return;
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())) {
      invalid("pm-slug", "Slug-এ শুধু ছোট হাতের ইংরেজি অক্ষর, সংখ্যা এবং hyphen ব্যবহার করুন।");
      return;
    }
    
    if (!form.categoryId) {
      invalid("pm-category", "একটি Category নির্বাচন করুন।");
      return;
    }

    if (isFashionForm) {
      if (!form.fashionGender) {
        invalid("pm-fashion-gender", "Gender নির্বাচন করুন।");
        return;
      }

      if (!form.fashionAgeGroup) {
        invalid("pm-fashion-age", "Age Group নির্বাচন করুন।");
        return;
      }

      if (!form.fashionAffiliateUrl.trim() ||
          !isValidHttpUrl(form.fashionAffiliateUrl)) {
        invalid("pm-fashion-affiliate", "সঠিক HTTP বা HTTPS Affiliate URL দিন।");
        return;
      }
    }

    if (
      form.type === "WEBSITE" &&
      (!form.websiteUrl.trim() || !isValidHttpUrl(form.websiteUrl))
    ) {
      invalid("pm-website-url", "সঠিক Website URL দিন।");
      return;
    }

        if (
      form.type === "ANDROID_APK" &&
      form.downloadMode === "APK" &&
      (!form.apkUrl.trim() || !isValidHttpUrl(form.apkUrl))
    ) {
      invalid("ptf-apk-url", "সঠিক Affiliate APK URL দিন।");
      return;
    }

    if (form.type === "PLAY_STORE_APP") {
      let validPlayStoreUrl = false;

      try {
        const url = new URL(form.playStoreUrl.trim());
        validPlayStoreUrl =
          url.protocol === "https:" &&
          url.hostname.toLowerCase() === "play.google.com" &&
          url.pathname.startsWith("/store/apps");
      } catch {
        validPlayStoreUrl = false;
      }

      if (!validPlayStoreUrl) {
        invalid("ptf-play-store-url", "সঠিক Google Play Store URL দিন।");
        return;
      }
    }
    
    if (form.accessUrl.trim() && !isValidHttpUrl(form.accessUrl)) {
      invalid("pm-access-url", "সঠিক Access URL দিন।");
      return;
    }

    if (
      form.sellingPrice.trim() &&
      (!Number.isFinite(Number(form.sellingPrice)) ||
        Number(form.sellingPrice) < 0)
    ) {
      invalid("pm-selling-price", "সঠিক Selling Price লিখুন।");
      return;
    }

    if (
      form.originalPrice.trim() &&
      (!Number.isFinite(Number(form.originalPrice)) ||
        Number(form.originalPrice) < 0)
    ) {
      invalid("pm-original-price", "সঠিক Original Price লিখুন।");
      return;
    }

    if (
      form.sellingPrice.trim() &&
      form.originalPrice.trim() &&
      Number(form.originalPrice) < Number(form.sellingPrice)
    ) {
      invalid("pm-original-price", "Original Price Selling Price-এর চেয়ে কম হতে পারবে না।");
      return;
    }

    if (descriptionErrors.length > 0) {
      invalid("pm-description-editor", "Description-এর Code Error ঠিক করুন।");
      return;
    }

    const selectedIds = [
      ...new Set([form.logoMediaId, ...form.mediaIds].filter(Boolean)),
    ];

    const selectedMedia = selectedIds
      .map((id) => media.find((item) => item.id === id))
      .filter((item): item is MediaAsset => Boolean(item));

    if (
      selectedMedia.length !== selectedIds.length ||
      selectedMedia.some((item) => !isImageMedia(item))
    ) {
      invalid("pm-media-section", "Logo এবং Gallery-তে শুধু Image ব্যবহার করুন।");
      return;
    }

    if (form.mediaIds.length > MAX_GALLERY_ITEMS) {
      invalid("pm-media-section", `সর্বোচ্চ ${MAX_GALLERY_ITEMS}টি Gallery Image যোগ করা যাবে।`);
      return;
    }

    setSaving(true);
    setMessage("");

    const payload = {
      id: editingId || undefined,
      name: form.name.trim(),
      slug: form.slug.trim(),
      type: form.type,
      customType: form.customType.trim() || null,
      packageName: form.packageName.trim() || null,
      websiteUrl: form.websiteUrl.trim() || null,
      accessUrl: form.accessUrl.trim() || null,
      customActionLabel: form.customActionLabel.trim().slice(0, 15) || null,
      fashionGender: isFashionForm ? form.fashionGender : null,
      fashionAgeGroup: isFashionForm ? form.fashionAgeGroup : null,
      fashionAffiliateUrl: isFashionForm
        ? form.fashionAffiliateUrl.trim()
        : null,
      fashionAvailability: isFashionForm
        ? form.fashionAvailability || null
        : null,
      fashionSeason: isFashionForm ? form.fashionSeason.trim() || null : null,
      description: form.description || null,
      shortDescription: form.shortDescription.trim() || null,
      categoryId: form.categoryId,
      subcategoryId: form.subcategoryId || null,
      publishStatus: form.publishStatus,
      status: form.publishStatus,
      displayOrder: Number(form.displayOrder) || 0,
      priority: Number(form.priority) || 0,
      isFeatured: form.isFeatured,
      isVisible: form.isVisible,
      sellingPrice: form.sellingPrice.trim()
        ? Number(form.sellingPrice)
        : null,
      originalPrice: form.originalPrice.trim()
        ? Number(form.originalPrice)
        : null,
      currency: form.currency || "INR",
      logoMediaId: form.logoMediaId || null,
      mediaIds: form.mediaIds,
      downloadMode: form.downloadMode || null,
      apkUrl: form.apkUrl.trim() || null,
      playStoreUrl: form.playStoreUrl.trim() || null,
      comingSoonMessage: form.comingSoonMessage.trim() || null,
      downloadConfig:
        ["ANDROID_APK", "PLAY_STORE_APP"].includes(form.type)
          ? {
              mode: form.downloadMode || "COMING_SOON",
              isEnabled: true,
              apkUrl: form.apkUrl.trim() || null,
              playStoreUrl: form.playStoreUrl.trim() || null,
              comingSoonMessage: form.comingSoonMessage.trim() || null,
            }
          : null,
      seoTitle: form.seoTitle.trim() || null,
      seoDescription: form.seoDescription.trim() || null,
      seoKeywords: form.seoKeywords.trim() || null,
      canonicalUrl: form.canonicalUrl.trim() || null,
    };

    try {
      const response = await fetch("/api/admin/products", {
        method: editingId ? "PATCH" : "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Product Save করা যায়নি।");
      }

      if (data.product) {
        const savedProduct = data.product as Product;

        setProducts((current) =>
          current.some((item) => item.id === savedProduct.id)
            ? current.map((item) =>
                item.id === savedProduct.id ? savedProduct : item
              )
            : [savedProduct, ...current]
        );
      } else {
        await loadProducts();
      }

      setMessage(
        data.message ||
          (editingId
            ? "Product Update হয়েছে।"
            : form.publishStatus === "published"
              ? "Product Publish হয়েছে।"
              : "Product Draft হিসেবে Save হয়েছে।")
      );
      setMessageType("success");
      resetForm();
    } catch (error) {
      setMessage(getErrorMessage(error));
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (deletingId) return;

    if (
      !window.confirm(
        `"${product.name}" Product Delete করতে চান? এই কাজটি Undo করা যাবে না।`
      )
    ) {
      return;
    }

    setDeletingId(product.id);
    setMessage("");

    try {
      const response = await fetch("/api/admin/products", {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: product.id }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Product Delete করা যায়নি।");
      }

      setProducts((current) =>
        current.filter((item) => item.id !== product.id)
      );

      if (editingId === product.id) resetForm();

      setMessage(data.message || "Product Delete হয়েছে।");
      setMessageType("success");
    } catch (error) {
      setMessage(getErrorMessage(error));
      setMessageType("error");
    } finally {
      setDeletingId("");
    }
  }

  async function changePublishStatus(
    product: Product,
    nextStatus: "draft" | "published"
  ) {
    if (saving || deletingId) return;

    if (
      nextStatus === "published" &&
      product.type === "FASHION" &&
      (!product.fashionGender ||
        !product.fashionAgeGroup ||
        !product.fashionAffiliateUrl)
    ) {
      setMessage("Fashion Product Publish করার আগে Gender, Age Group এবং Affiliate URL সম্পূর্ণ করুন।");
      setMessageType("error");
      startEditing(product);
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/products", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
          id: product.id,
          name: product.name,
          slug: product.slug,
          description: product.description || "",
          shortDescription: product.shortDescription || "",
          type: product.type,
          customType: product.customType || "",
          packageName: product.packageName || "",
          websiteUrl: product.websiteUrl || "",
          accessUrl: product.accessUrl || "",
          customActionLabel:
            product.configuration &&
            typeof product.configuration === "object" &&
            !Array.isArray(product.configuration) &&
            typeof product.configuration.customActionLabel === "string"
              ? product.configuration.customActionLabel
              : "",
          fashionGender: product.fashionGender || "",
          fashionAgeGroup: product.fashionAgeGroup || "",
          fashionAffiliateUrl: product.fashionAffiliateUrl || "",
          fashionAvailability: product.fashionAvailability || "",
          fashionSeason: product.fashionSeason || "",
          categoryId: product.categoryId || product.category?.id || "",
          subcategoryId:
            product.subcategoryId || product.subcategory?.id || "",
          publishStatus: nextStatus,
          status: nextStatus,
          displayOrder: product.displayOrder ?? 0,
          priority: product.priority ?? 0,
          isFeatured: product.isFeatured,
          isVisible: product.isVisible !== false,
          sellingPrice: product.sellingPrice ?? null,
          originalPrice: product.originalPrice ?? null,
          currency: product.currency || "INR",
          logoMediaId: product.logoMediaId || product.logo?.id || "",
          mediaIds: (product.mediaItems || []).map((item) => item.mediaId),
          downloadMode: product.downloadConfig?.mode || "",
          apkUrl: product.downloadConfig?.apkUrl || "",
          playStoreUrl: product.downloadConfig?.playStoreUrl || "",
          comingSoonMessage:
            product.downloadConfig?.comingSoonMessage || "",
          seoTitle: product.seoTitle || "",
          seoDescription: product.seoDescription || "",
          seoKeywords: product.seoKeywords || "",
          canonicalUrl: product.canonicalUrl || "",
           }),
        });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Publish Status পরিবর্তন করা যায়নি।");
      }

      if (data.product) {
        setProducts((current) =>
          current.map((item) =>
            item.id === product.id ? data.product : item
          )
        );
      } else {
        await loadProducts();
      }

      setMessage(
        nextStatus === "published"
          ? "Product Published হয়েছে।"
          : "Product Draft-এ সরানো হয়েছে।"
      );
      setMessageType("success");
    } catch (error) {
      setMessage(getErrorMessage(error));
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  }

  function statusLabel(status: string) {
    return (
      PUBLISH_STATUSES.find(([value]) => value === status)?.[1] ||
      status
    );
  }
  
  const departmentTypeOptions = useMemo(() => {
    if (department === "FASHION") {
      return PRODUCT_TYPES.filter(([value]) => value === "FASHION");
    }

    if (department === "APPLICATION_PRODUCT") {
      return PRODUCT_TYPES.filter(([value]) => value !== "FASHION");
    }

    if (department === "OTHER_TOOLS") {
      return PRODUCT_TYPES.filter(([value]) =>
        ["WEB_APP", "ONLINE_TOOL"].includes(value)
      );
    }

    if (department === "DIGITAL_PRODUCTS") {
      return PRODUCT_TYPES.filter(
        ([value]) => value === "DIGITAL_PRODUCT"
      );
    }

    if (department === "ALL") return PRODUCT_TYPES;

    return PRODUCT_TYPES.filter(
      ([value]) => value === getDefaultType(department)
    );
  }, [department]);

  const showTypeSelector =
    department === "ALL" || department === "APPLICATION_PRODUCT";

  const showCustomType =
    department === "ALL" || department === "DIGITAL_PRODUCTS";

  function formatVersionDate(value: string) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  }

  return (
    <section className="pm-root">
            {!hideHeader && (
        <div className="pm-heading">
          <div>
            <span className="pm-eyebrow">PRODUCT DATABASE</span>
            <h2>
              {isFashionDepartment
                ? "Fashion Management"
                : "Product Management"}
            </h2>
            <p>
              {isFashionDepartment
                ? "আপনার Fashion Product তালিকা এবং প্রকাশনার অবস্থা পরিচালনা করুন।"
                : "আপনার Application ও Digital Product এক জায়গা থেকে পরিচালনা করুন।"}
            </p>
          </div>

          <button
            type="button"
            className="pm-refresh"
            onClick={() => void loadProducts()}
            disabled={loading || uploading}
          >
            {loading ? "Loading..." : "Refresh Products"}
          </button>
        </div>
      )}
      
      {message && (
        <div className={`pm-message ${messageType}`} role="status">
          <strong>
            {messageType === "success" ? "Success" : "Action Failed"}
          </strong>
          <span>{message}</span>
        </div>
      )}

      {showForm && !isFashionDepartment && (
            <form
        id="pm-product-form"
        noValidate
        onSubmit={saveProduct}
        className="pm-form"
      >
        {editingId && (
          <div className="pm-edit-banner">
            <div>
              <strong>Editing Existing Product</strong>
              <small>
                আপনার পরিবর্তনগুলো এই Product-এর তথ্যেই সংরক্ষিত হবে।
              </small>
            </div>

            <button type="button" onClick={resetForm}>
              Cancel Editing
            </button>
          </div>
        )}

        <section className="pm-section">
          <div className="pm-section-heading">
            <span className="pm-section-number">01</span>
            <div>
              <span className="pm-eyebrow">PRODUCT INFORMATION</span>
              <h3>Basic Details</h3>
              <p>Product-এর নাম, পরিচিতি এবং ধরন নির্ধারণ করুন।</p>
            </div>
          </div>

          <div className="pm-fields">
            <label>
              Product Name <b>*</b>
              <input
                id="pm-name"
                required
                maxLength={120}
                value={form.name}
                onChange={(event) => updateName(event.target.value)}
                placeholder="Enter product name"
              />
            </label>

            <label>
              Unique URL Slug <b>*</b>
              <input
                id="pm-slug"
                required
                maxLength={140}
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                value={form.slug}
                onChange={(event) =>
                  updateField("slug", event.target.value.toLowerCase())
                }
                placeholder="my-product-name"
              />
            </label>

            {showTypeSelector ? (
              <label>
                Product Type <b>*</b>
                <select
                  value={form.type}
                  onChange={(event) => {
                    const nextType = event.target.value;

                    setForm((current) => ({
                      ...current,
                      type: nextType,
                      customType: "",
                      websiteUrl: "",
                      accessUrl: "",
                      categoryId: "",
                      subcategoryId: "",
                    }));
                  }}
                >
                  {departmentTypeOptions.map(([value, label]) => (
                    <option value={value} key={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label>
                Product Type
                <input
                  value={
                    PRODUCT_TYPES.find(
                      ([value]) => value === form.type
                    )?.[1] || "Product"
                  }
                  readOnly
                />
              </label>
            )}

            {showCustomType &&
              ["WEB_APP", "ONLINE_TOOL", "DIGITAL_PRODUCT"].includes(
                form.type
              ) && (
                <label>
                  Custom Type (Optional)
                  <input
                    value={form.customType}
                    maxLength={80}
                    onChange={(event) =>
                      updateField("customType", event.target.value)
                    }
                    placeholder="নিজের Custom Type লিখুন"
                    disabled={saving}
                  />
                </label>
              )}

            {!isFashionForm && (
              <div className="pm-full">
                <ProductTypeFields
                  type={
                    form.type as
                      | "ANDROID_APK"
                      | "PLAY_STORE_APP"
                      | "WEBSITE"
                      | "WEB_APP"
                      | "ONLINE_TOOL"
                      | "DIGITAL_PRODUCT"
                  }
                  websiteUrl={form.websiteUrl}
                  accessUrl={form.accessUrl}
                  playStoreUrl={form.playStoreUrl}
                  onChange={(field, value) =>
                    updateField(field, value)
                  }
                  disabled={saving}
                                    customActionLabel={form.customActionLabel}
                  onCustomActionLabelChange={(value) =>
                    updateField("customActionLabel", value)
                  }
                />
              </div>
            )}

            {isFashionForm && (
              <>
                <label>
                  Gender <b>*</b>
                  <select
                    id="pm-fashion-gender"
                    value={form.fashionGender}
                    onChange={(event) =>
                      updateField("fashionGender", event.target.value)
                    }
                    required
                  >
                    <option value="">Select Gender</option>
                    {FASHION_GENDERS.map(([value, label]) => (
                      <option value={value} key={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Age Group <b>*</b>
                  <select
                    id="pm-fashion-age"
                    value={form.fashionAgeGroup}
                    onChange={(event) =>
                      updateField("fashionAgeGroup", event.target.value)
                    }
                    required
                  >
                    <option value="">Select Age Group</option>
                    {FASHION_AGE_GROUPS.map(([value, label]) => (
                      <option value={value} key={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="pm-full">
                  Affiliate / Shop URL <b>*</b>
                  <input
                    id="pm-fashion-affiliate"
                    type="url"
                    value={form.fashionAffiliateUrl}
                    onChange={(event) =>
                      updateField(
                        "fashionAffiliateUrl",
                        event.target.value
                      )
                    }
                    placeholder="https://..."
                    required
                  />
                </label>

                <label>
                  Availability
                  <input
                    value={form.fashionAvailability}
                    onChange={(event) =>
                      updateField(
                        "fashionAvailability",
                        event.target.value
                      )
                    }
                    placeholder="যেমন: In Stock"
                  />
                </label>

                <label>
                  Season
                  <input
                    value={form.fashionSeason}
                    onChange={(event) =>
                      updateField("fashionSeason", event.target.value)
                    }
                    placeholder="যেমন: Summer"
                  />
                </label>
              </>
            )}

            <label className="pm-full">
              Short Description
              <textarea
                rows={2}
                maxLength={2000}
                value={form.shortDescription}
                onChange={(event) =>
                  updateField("shortDescription", event.target.value)
                }
                placeholder="A short introduction to this product"
              />
            </label>

            <div className="pm-full" id="pm-description-editor">
              <div className="pm-description-label">
                <strong>Full Description</strong>
                <small>
                  সাধারণ লেখা, HTML, CSS ও JavaScript-এর জন্য আলাদা Editor।
                </small>
              </div>

              <ProductDescriptionEditor
                value={form.description}
                onChange={(value) =>
                  updateField("description", value)
                }
                disabled={
                  saving ||
                  versionSaving ||
                  Boolean(restoringVersionId)
                }
              />

              {descriptionErrors.length > 0 && (
                <div className="pm-description-block">
                  <strong>Description Error</strong>
                  {descriptionErrors.map((error, index) => (
                    <p key={index}>{error}</p>
                  ))}
                </div>
              )}

              {editingId && (
                <div className="pm-version-panel">
                  <div className="pm-version-heading">
                    <div>
                      <span className="pm-eyebrow">
                        DESCRIPTION HISTORY
                      </span>
                      <h4>Version History</h4>
                      <p>
                        Description-এর Version সংরক্ষণ করুন এবং আগের
                        Version Restore করুন।
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setShowVersionHistory((current) => !current)
                      }
                    >
                      {showVersionHistory
                        ? "Hide History"
                        : "View History"}
                    </button>
                  </div>

                  <div className="pm-version-save">
                    <label>
                      Change Note
                      <input
                        value={versionChangeNote}
                        maxLength={2000}
                        onChange={(event) =>
                          setVersionChangeNote(event.target.value)
                        }
                        placeholder="Describe this change"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => void saveDescriptionVersion()}
                      disabled={
                        versionSaving ||
                        saving ||
                        Boolean(restoringVersionId) ||
                        descriptionErrors.length > 0
                      }
                    >
                      {versionSaving ? "Saving..." : "Save New Version"}
                    </button>
                  </div>

                  {showVersionHistory && (
                    <div className="pm-version-list">
                      {versionsLoading ? (
                        <p>Loading version history...</p>
                      ) : descriptionVersions.length === 0 ? (
                        <p>No saved versions yet.</p>
                      ) : (
                        descriptionVersions.map((version) => (
                          <div
                            className="pm-version-item"
                            key={version.id}
                          >
                            <div>
                              <strong>
                                Version {version.version}
                              </strong>
                              <small>
                                {formatVersionDate(version.createdAt)}
                              </small>
                              {version.changeNote && (
                                <p>{version.changeNote}</p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                void restoreDescriptionVersion(version)
                              }
                              disabled={
                                Boolean(restoringVersionId) ||
                                versionSaving
                              }
                            >
                              {restoringVersionId === version.id
                                ? "Restoring..."
                                : "Restore"}
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      {showOrganization && (
        <section className="pm-section">
          <div className="pm-section-heading">
            <span className="pm-section-number">02</span>
            <div>
              <span className="pm-eyebrow">ORGANIZATION</span>
              <h3>Category & Pricing</h3>
              <p>Product-এর বিভাগ, মূল্য এবং প্রদর্শনের ক্রম নির্ধারণ করুন।</p>
            </div>
          </div>

          <div className="pm-fields">
            <label>
              Category <b>*</b>
              <select
                value={form.categoryId}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    categoryId: event.target.value,
                    subcategoryId: "",
                  }))
                }
                required
                disabled={saving}
              >
                <option value="">Select Category</option>
                {scopedCategories.map((category) => (
                  <option value={category.id} key={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Subcategory
              <select
                value={form.subcategoryId}
                onChange={(event) =>
                  updateField("subcategoryId", event.target.value)
                }
                disabled={
                  saving ||
                  !form.categoryId ||
                  availableSubcategories.length === 0
                }
              >
                <option value="">No Subcategory</option>
                {availableSubcategories.map((subcategory) => (
                  <option value={subcategory.id} key={subcategory.id}>
                    {subcategory.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Selling Price
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.sellingPrice}
                onChange={(event) =>
                  updateField("sellingPrice", event.target.value)
                }
                placeholder="0.00"
                disabled={saving}
              />
            </label>

            <label>
              Original Price
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.originalPrice}
                onChange={(event) =>
                  updateField("originalPrice", event.target.value)
                }
                placeholder="0.00"
                disabled={saving}
              />
            </label>

            <label>
              Currency
              <select
                value={form.currency}
                onChange={(event) =>
                  updateField("currency", event.target.value)
                }
                disabled={saving}
              >
                <option value="INR">INR — Indian Rupee</option>
                <option value="USD">USD — US Dollar</option>
                <option value="EUR">EUR — Euro</option>
                <option value="GBP">GBP — Pound Sterling</option>
                <option value="BDT">BDT — Bangladeshi Taka</option>
              </select>
            </label>

            <label>
              Display Order
              <input
                type="number"
                value={form.displayOrder}
                onChange={(event) =>
                  updateField("displayOrder", event.target.value)
                }
                disabled={saving}
              />
            </label>

            <label>
              Priority
              <input
                type="number"
                value={form.priority}
                onChange={(event) =>
                  updateField("priority", event.target.value)
                }
                disabled={saving}
              />
            </label>

            <div className="pm-full pm-discount-preview">
              {calculateDiscount(form.sellingPrice, form.originalPrice) !==
                null && (
                <span>
                  {calculateDiscount(
                    form.sellingPrice,
                    form.originalPrice
                  )}
                  % Discount
                </span>
              )}

              {form.sellingPrice && (
                <strong>
                  Preview: {formatPrice(form.sellingPrice, form.currency)}
                </strong>
              )}

              {form.originalPrice && (
                <del>
                  {formatPrice(form.originalPrice, form.currency)}
                </del>
              )}
            </div>

            <div className="pm-full pm-checkbox-row">
              <label className="pm-checkbox">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(event) =>
                    updateField("isFeatured", event.target.checked)
                  }
                  disabled={saving}
                />
                <span>Featured Product</span>
              </label>

              <label className="pm-checkbox">
                <input
                  type="checkbox"
                  checked={form.isVisible}
                  onChange={(event) =>
                    updateField("isVisible", event.target.checked)
                  }
                  disabled={saving}
                />
                <span>Visible on Website</span>
              </label>
            </div>
          </div>
         </section>
        )}

        <section className="pm-section" id="pm-media-section">
          <div className="pm-section-heading">
            <span className="pm-section-number">03</span>
            <div>
              <span className="pm-eyebrow">PRODUCT IMAGES</span>
              <h3>Logo & Image Gallery</h3>
              <p>
                Product-এর প্রধান Image এবং অতিরিক্ত Gallery Image নির্বাচন
                করুন।
              </p>
            </div>
          </div>

          <div className="pm-media-toolbar">
            <button
              type="button"
              onClick={() => setShowMedia((current) => !current)}
              aria-expanded={showMedia}
            >
              {showMedia ? "Hide Media Library" : "Open Media Library"}
            </button>

            <label className="pm-upload-button">
              {uploading ? "Uploading..." : "Upload Images"}
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={uploading || saving}
                onChange={(event) => {
                  if (event.target.files) {
                    void uploadFiles(event.target.files);
                    event.target.value = "";
                  }
                }}
              />
            </label>
          </div>

          {uploadProgress && (
            <div className="pm-upload-progress" role="status">
              <span className="pm-loader" />
              {uploadProgress}
            </div>
          )}

          {form.logoMediaId && (
            <div className="pm-selected-logo">
              <strong>Selected Main Image</strong>
              <span>
                {media.find((item) => item.id === form.logoMediaId)?.name ||
                  "Selected image"}
              </span>
              <button
                type="button"
                onClick={() => updateField("logoMediaId", "")}
                disabled={saving}
              >
                Remove
              </button>
            </div>
          )}

          {showMedia && (
            <div className="pm-media-library">
              <div className="pm-media-search">
                <input
                  value={mediaSearch}
                  onChange={(event) => setMediaSearch(event.target.value)}
                  placeholder="Search images..."
                />
                <span>
                  {form.mediaIds.length}/{MAX_GALLERY_ITEMS} selected
                </span>
              </div>

              {filteredMedia.length === 0 ? (
                <div className="pm-empty">
                  <strong>No Images Found</strong>
                  <p>Media Library-তে কোনো matching Image নেই।</p>
                </div>
              ) : (
                <div className="pm-media-grid">
                  {filteredMedia.map((item) => {
                    const isLogo = form.logoMediaId === item.id;
                    const isGallery = form.mediaIds.includes(item.id);

                    return (
                      <div className="pm-media-card" key={item.id}>
                        <button
                          type="button"
                          className={`pm-media-image ${
                            isGallery ? "selected" : ""
                          }`}
                          onClick={() => toggleGalleryImage(item.id)}
                          aria-label={`Toggle ${item.name} in gallery`}
                          disabled={saving}
                        >
                          {renderImagePreview(item)}
                          {isGallery && (
                            <span className="pm-media-check">✓</span>
                          )}
                        </button>

                        <div className="pm-media-meta">
                          <span title={item.name}>{item.name}</span>
                          <button
                            type="button"
                            className={isLogo ? "active" : ""}
                            onClick={() =>
                              updateField("logoMediaId", item.id)
                            }
                            disabled={saving}
                          >
                            {isLogo ? "Main Image ✓" : "Set Main"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {form.mediaIds.length > 0 && (
            <div className="pm-selected-gallery">
              <strong>
                Selected Gallery Images ({form.mediaIds.length})
              </strong>
              <div className="pm-selected-gallery-list">
                {form.mediaIds.map((id) => {
                  const item = media.find((entry) => entry.id === id);
                  if (!item) return null;

                  return (
                    <div key={id}>
                      {renderImagePreview(item)}
                      <button
                        type="button"
                        onClick={() => toggleGalleryImage(id)}
                        aria-label={`Remove ${item.name}`}
                        disabled={saving}
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {!isFashionForm &&
          ["ANDROID_APK", "PLAY_STORE_APP"].includes(form.type) && (
            <section className="pm-section">
              <div className="pm-section-heading">
                <span className="pm-section-number">04</span>
                <div>
                  <span className="pm-eyebrow">APPLICATION RELEASES</span>
                  <h3>APK & Version Management</h3>
                  <p>
                    APK file, version, release information এবং download
                    configuration পরিচালনা করুন।
                  </p>
                </div>
              </div>

              <div className="pm-fields">
                <label>
                  Download Mode
                  <select
                    value={form.downloadMode}
                    onChange={(event) =>
                      updateField("downloadMode", event.target.value)
                    }
                    disabled={saving}
                  >
                    <option value="">Select Download Mode</option>
                    {DOWNLOAD_MODES.map(([value, label]) => (
                      <option value={value} key={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>

                {form.type === "ANDROID_APK" && (
                  <label>
                    APK Download URL
                    <input
                      value={form.apkUrl}
                      onChange={(event) =>
                        updateField("apkUrl", event.target.value)
                      }
                      placeholder="https://..."
                      disabled={saving}
                    />
                  </label>
                )}
                {form.downloadMode === "COMING_SOON" && (
                  <label className="pm-full">
                    Coming Soon Message
                    <input
                      value={form.comingSoonMessage}
                      onChange={(event) =>
                        updateField("comingSoonMessage", event.target.value)
                      }
                      placeholder="Coming soon..."
                      disabled={saving}
                    />
                  </label>
                )}
              </div>

              {editingId && form.type === "ANDROID_APK" && (
                <div className="pm-apk-manager">
                  <AdminApkManager />
                </div>
              )}

              {!editingId && (
                <p className="pm-hint">
                  প্রথমে Product Save করুন। এরপর Edit Mode-এ APK Version
                  Management ব্যবহার করতে পারবেন।
                </p>
              )}
            </section>
          )}

        <section className="pm-section">
          <div className="pm-section-heading">
            <span className="pm-section-number">05</span>
            <div>
              <span className="pm-eyebrow">SEARCH VISIBILITY</span>
              <h3>SEO Settings</h3>
              <p>
                Search Engine-এ Product-এর তথ্য কেমন দেখাবে তা নির্ধারণ
                করুন।
              </p>
            </div>
          </div>

          <button
            type="button"
            className="pm-secondary-toggle"
            onClick={() => setShowSeo((current) => !current)}
            aria-expanded={showSeo}
          >
            {showSeo ? "Hide SEO Settings" : "Edit SEO Settings"}
          </button>

          {showSeo && (
            <div className="pm-fields pm-seo-fields">
              <label>
                SEO Title
                <input
                  maxLength={160}
                  value={form.seoTitle}
                  onChange={(event) =>
                    updateField("seoTitle", event.target.value)
                  }
                  disabled={saving}
                />
              </label>

              <label>
                Canonical URL
                <input
                  value={form.canonicalUrl}
                  onChange={(event) =>
                    updateField("canonicalUrl", event.target.value)
                  }
                  placeholder="https://..."
                  disabled={saving}
                />
              </label>

              <label className="pm-full">
                SEO Description
                <textarea
                  rows={3}
                  maxLength={500}
                  value={form.seoDescription}
                  onChange={(event) =>
                    updateField("seoDescription", event.target.value)
                  }
                  disabled={saving}
                />
              </label>

              <label className="pm-full">
                SEO Keywords
                <input
                  value={form.seoKeywords}
                  onChange={(event) =>
                    updateField("seoKeywords", event.target.value)
                  }
                  placeholder="keyword one, keyword two"
                  disabled={saving}
                />
              </label>
            </div>
          )}
        </section>

        <section className="pm-section pm-publish-section">
          <div className="pm-section-heading">
            <span className="pm-section-number">06</span>
            <div>
              <span className="pm-eyebrow">PUBLISHING CONTROL</span>
              <h3>Save & Publish</h3>
              <p>
                Product-টি Draft হিসেবে রাখুন অথবা Website-এ Publish করুন।
              </p>
            </div>
          </div>

          <div className="pm-fields">
            <label>
              Publish Status
              <select
                value={form.publishStatus}
                onChange={(event) =>
                  updateField("publishStatus", event.target.value)
                }
                disabled={saving}
              >
                {PUBLISH_STATUSES.map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          
          {saving && (
            <div
              className="pm-save-progress"
              role="status"
              aria-live="polite"
            >
              <span className="pm-loader" aria-hidden="true" />
              <div>
                <strong>
                  {editingId
                    ? "Updating Product..."
                    : form.publishStatus === "published"
                      ? "Publishing Product..."
                      : "Saving Draft..."}
                </strong>
                <span>
                  Product-এর তথ্য সংরক্ষণ হচ্ছে। অনুগ্রহ করে অপেক্ষা করুন।
                </span>
              </div>
            </div>
          )}

          <div className="pm-form-actions">
            <button
              type="button"
              className="pm-cancel-button"
              onClick={resetForm}
              disabled={saving || uploading}
            >
              Reset Form
            </button>

            <button
              type="submit"
              className="pm-save-button"
                            disabled={saving || uploading}
              aria-busy={saving}
            >
              {saving ? (
                <>
                  <span
                    className="pm-save-spinner"
                    aria-hidden="true"
                  />
                  <span>
                    {editingId
                      ? "Updating Product..."
                      : form.publishStatus === "published"
                        ? "Publishing Product..."
                        : "Saving Draft..."}
                  </span>
                </>
              ) : editingId ? (
                "Save Product Changes"
              ) : form.publishStatus === "published" ? (
                "Create & Publish"
              ) : (
                "Create Product"
              )}
            </button>
          </div>
         </section>
       </form>
      )}
            {showProductList && (
      <section className="pm-section pm-products-section">
        <div className="pm-section-heading">
          <span className="pm-section-number">07</span>
          <div>
            <span className="pm-eyebrow">PRODUCT DATABASE</span>
            <h3>
              {isFashionDepartment
                ? "Fashion Products"
                : "Application Products"}
            </h3>
            <p>Draft এবং Published Product আলাদাভাবে পরিচালনা করুন।</p>
          </div>
        </div>

                <div className="pm-list-filters">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, slug or category..."
            aria-label="Search products"
          />
        </div>
        {loading ? (
          <div className="pm-empty">
            <span className="pm-loader" />
            <p>Loading Products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="pm-empty">
            <strong>No Products Found</strong>
            <p>
              Search বা Filter পরিবর্তন করুন অথবা নতুন Product তৈরি করুন।
            </p>
          </div>
        ) : (
          <>
                         {(["draft", "published"] as const).map((status) => {
              const group = filteredProducts.filter(
                (product) => product.publishStatus === status
              );
            
              return (
                <div className="pm-product-group" key={status}>
                  <div className="pm-product-group-heading">
                    <h4>{statusLabel(status)}</h4>
                    <span>{group.length}</span>
                  </div>

                  {group.length === 0 ? (
                    <p className="pm-group-empty">
                      এই বিভাগে কোনো Product নেই।
                    </p>
                  ) : (
                    <div className="pm-product-list">
                      {group.map((product) => {
                        const logo = product.logo;
                        const image =
                          logo && isImageMedia(logo) ? logo : null;

                        return (
                          <article
                            className="pm-product-card"
                            key={product.id}
                          >
                            <div className="pm-product-thumb">
                              {image ? (
                                renderImagePreview(image)
                              ) : (
                                <span>
                                  {product.type === "FASHION" ? "F" : "P"}
                                </span>
                              )}
                            </div>

                            <div className="pm-product-info">
                              <strong title={product.name}>
                                {product.name}
                              </strong>

                              <small>
                                {product.category?.name || "Uncategorized"}
                                {" · "}
                                {PRODUCT_TYPES.find(
                                  ([value]) => value === product.type
                                )?.[1] || product.type}
                              </small>
                            </div>

                                                        <div className="pm-product-actions">
                              <button
                                type="button"
                                className="pm-action-icon pm-edit-action"
                                                                onClick={() => {
                                  const publishingType =
                                    product.type === "FASHION"
                                      ? "fashion"
                                      : product.type === "ANDROID_APK"
                                        ? "apk-application"
                                        : product.type === "WEBSITE"
                                          ? "website"
                                          : product.type === "PLAY_STORE_APP"
                                            ? "play-store-app"
                                            : ["WEB_APP", "ONLINE_TOOL"].includes(
                                                  product.type
                                                )
                                              ? "online-tools"
                                              : "digital-products";

                                  window.location.assign(
                                    `/creator-room-7f3c/dashboard/publishing/${publishingType}?productId=${encodeURIComponent(product.id)}`
                                  );
                                }}
                                disabled={saving || Boolean(deletingId)}
                                title="Edit Product"
                                aria-label={`Edit ${product.name}`}
                              >
                                ✎
                              </button>

                              <button
                                type="button"
                                className="pm-action-icon pm-delete-button"
                                onClick={() => void deleteProduct(product)}
                                disabled={
                                  deletingId === product.id || saving
                                }
                                title="Delete Product"
                                aria-label={`Delete ${product.name}`}
                              >
                                {deletingId === product.id ? "…" : "🗑"}
                              </button>

                              {status === "published" ? (
                                <button
                                  type="button"
                                  className="pm-status-action pm-draft-action"
                                  onClick={() =>
                                    void changePublishStatus(product, "draft")
                                  }
                                  disabled={saving || Boolean(deletingId)}
                                  aria-label={`Move ${product.name} to Draft`}
                                >
                                  Draft
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="pm-status-action pm-publish-action"
                                  onClick={() =>
                                    void changePublishStatus(
                                      product,
                                      "published"
                                    )
                                  }
                                  disabled={saving || Boolean(deletingId)}
                                  aria-label={`Publish ${product.name}`}
                                >
                                  Publish
                                </button>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
     </section>
      )}
      <style jsx>{`
        .pm-root {
          --pm-bg: #071321;
          --pm-panel: #0d1d30;
          --pm-panel-soft: #10243a;
          --pm-border: rgba(115, 167, 205, 0.19);
          --pm-text: #eaf4ff;
          --pm-muted: #8fa9c2;
          --pm-cyan: #28d9ed;
          --pm-blue: #258cff;
          --pm-green: #24d6a0;
          --pm-red: #ff647c;
          color: var(--pm-text);
          width: 100%;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 18px;
          padding: 16px;
          box-sizing: border-box;
        }

        .pm-root * {
          box-sizing: border-box;
        }

        .pm-root button,
        .pm-root input,
        .pm-root select,
        .pm-root textarea {
          font: inherit;
        }

        .pm-root button {
          cursor: pointer;
        }

        .pm-root button:disabled {
          cursor: not-allowed;
          opacity: 0.55;
        }

        .pm-root input,
        .pm-root select,
        .pm-root textarea {
          width: 100%;
          min-width: 0;
          color: var(--pm-text);
          background: #071727;
          border: 1px solid var(--pm-border);
          border-radius: 10px;
          padding: 11px 12px;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .pm-root input:focus,
        .pm-root select:focus,
        .pm-root textarea:focus {
          border-color: var(--pm-cyan);
          box-shadow: 0 0 0 3px rgba(40, 217, 237, 0.1);
        }

        .pm-root input::placeholder,
        .pm-root textarea::placeholder {
          color: #617d98;
        }

        .pm-root select option {
          background: #0d1d30;
          color: var(--pm-text);
        }

        .pm-root label {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-width: 0;
          color: #c6d8e9;
          font-size: 13px;
          font-weight: 600;
        }

        .pm-root label b {
          color: var(--pm-red);
        }

        .pm-root .pm-section {
          width: 100%;
          min-width: 0;
          padding: 20px;
          border: 1px solid var(--pm-border);
          border-radius: 16px;
          background:
            radial-gradient(
              ellipse at top right,
              rgba(31, 145, 205, 0.08),
              transparent 45%
            ),
            var(--pm-panel);
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .pm-root .pm-section-heading {
          display: flex;
          align-items: flex-start;
          gap: 13px;
        }

        .pm-root .pm-section-number {
          width: 34px;
          height: 34px;
          flex: 0 0 34px;
          display: grid;
          place-items: center;
          border-radius: 10px;
          color: var(--pm-cyan);
          background: rgba(40, 217, 237, 0.1);
          border: 1px solid rgba(40, 217, 237, 0.2);
          font-size: 12px;
          font-weight: 800;
        }

        .pm-root .pm-eyebrow {
          display: block;
          color: var(--pm-cyan);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.7px;
          margin-bottom: 5px;
        }

        .pm-root .pm-section-heading h3 {
          margin: 0;
          color: var(--pm-text);
          font-size: 18px;
          font-weight: 750;
        }

        .pm-root .pm-section-heading p {
          margin: 6px 0 0;
          color: var(--pm-muted);
          font-size: 12px;
          line-height: 1.6;
        }

        .pm-root .pm-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }

        .pm-root .pm-full {
          grid-column: 1 / -1;
        }

        .pm-root .pm-checkbox-row {
          display: flex;
          flex-wrap: wrap;
          gap: 18px;
        }

        .pm-root .pm-checkbox {
          display: inline-flex;
          flex-direction: row;
          align-items: center;
          gap: 9px;
          cursor: pointer;
        }

        .pm-root .pm-checkbox input {
          width: 17px;
          height: 17px;
          accent-color: var(--pm-cyan);
        }

        .pm-root .pm-discount-preview {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          padding: 12px;
          border-radius: 10px;
          background: rgba(40, 217, 237, 0.06);
          border: 1px solid var(--pm-border);
          font-size: 12px;
        }

        .pm-root .pm-discount-preview span {
          color: var(--pm-green);
          font-weight: 800;
        }

        .pm-root .pm-discount-preview strong {
          color: var(--pm-text);
        }

        .pm-root .pm-discount-preview del,
        .pm-root .pm-product-price del {
          color: var(--pm-muted);
          font-size: 11px;
        }

        .pm-root .pm-media-toolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 10px;
        }

        .pm-root .pm-media-toolbar button,
        .pm-root .pm-secondary-toggle,
        .pm-root .pm-cancel-button {
          padding: 10px 14px;
          color: #c9e8f5;
          background: var(--pm-panel-soft);
          border: 1px solid var(--pm-border);
          border-radius: 9px;
          font-size: 12px;
          font-weight: 700;
        }

        .pm-root .pm-upload-button {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 10px 14px;
          color: #041521;
          background: linear-gradient(110deg, var(--pm-cyan), #70e7c3);
          border-radius: 9px;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .pm-root .pm-upload-button input {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          opacity: 0;
          cursor: pointer;
        }

        .pm-root .pm-upload-progress {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px;
          color: var(--pm-cyan);
          background: rgba(40, 217, 237, 0.07);
          border-radius: 9px;
          font-size: 12px;
        }

        .pm-root .pm-loader {
          display: inline-block;
          width: 17px;
          height: 17px;
          flex: 0 0 17px;
          border: 2px solid rgba(40, 217, 237, 0.2);
          border-top-color: var(--pm-cyan);
          border-radius: 50%;
          animation: pm-spin 0.8s linear infinite;
        }

        @keyframes pm-spin {
          to {
            transform: rotate(360deg);
          }
        }

        .pm-root .pm-selected-logo {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 12px;
          padding: 12px;
          border: 1px solid var(--pm-border);
          border-radius: 10px;
          background: var(--pm-panel-soft);
          font-size: 12px;
        }

        .pm-root .pm-selected-logo span {
          flex: 1;
          color: var(--pm-muted);
          overflow-wrap: anywhere;
        }

        .pm-root .pm-selected-logo button {
          color: var(--pm-red);
          background: transparent;
          border: 0;
          font-size: 11px;
          font-weight: 700;
        }

        .pm-root .pm-media-library {
          display: flex;
          flex-direction: column;
          gap: 14px;
          padding: 14px;
          background: rgba(3, 14, 26, 0.5);
          border: 1px solid var(--pm-border);
          border-radius: 12px;
        }

        .pm-root .pm-media-search {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .pm-root .pm-media-search span {
          flex: 0 0 auto;
          color: var(--pm-muted);
          font-size: 11px;
        }

        .pm-root .pm-media-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }

        .pm-root .pm-media-card {
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--pm-border);
          border-radius: 10px;
          background: var(--pm-panel);
        }

        .pm-root .pm-media-image {
          position: relative;
          display: block;
          width: 100%;
          aspect-ratio: 1;
          overflow: hidden;
          padding: 0;
          border: 0;
          background: #071321;
        }

        .pm-root .pm-media-image.selected {
          outline: 2px solid var(--pm-cyan);
          outline-offset: -2px;
        }

        .pm-root .pm-media-image img,
        .pm-root .pm-selected-gallery-list img,
        .pm-root .pm-product-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .pm-root .pm-media-check {
          position: absolute;
          top: 7px;
          right: 7px;
          width: 22px;
          height: 22px;
          display: grid;
          place-items: center;
          color: #03151c;
          background: var(--pm-cyan);
          border-radius: 50%;
          font-size: 12px;
          font-weight: 900;
        }

        .pm-root .pm-media-meta {
          display: flex;
          flex-direction: column;
          gap: 7px;
          padding: 9px;
        }

        .pm-root .pm-media-meta span {
          overflow: hidden;
          color: var(--pm-text);
          font-size: 10px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .pm-root .pm-media-meta button {
          padding: 6px;
          color: var(--pm-cyan);
          background: rgba(40, 217, 237, 0.07);
          border: 1px solid var(--pm-border);
          border-radius: 6px;
          font-size: 10px;
          font-weight: 700;
        }

        .pm-root .pm-media-meta button.active {
          color: var(--pm-green);
          border-color: rgba(36, 214, 160, 0.35);
        }

        .pm-root .pm-selected-gallery {
          display: flex;
          flex-direction: column;
          gap: 10px;
          color: var(--pm-muted);
          font-size: 12px;
        }

        .pm-root .pm-selected-gallery-list {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .pm-root .pm-selected-gallery-list > div {
          position: relative;
          width: 64px;
          height: 64px;
          overflow: hidden;
          border: 1px solid var(--pm-border);
          border-radius: 9px;
        }

        .pm-root .pm-selected-gallery-list button {
          position: absolute;
          top: 3px;
          right: 3px;
          width: 20px;
          height: 20px;
          color: white;
          background: rgba(0, 0, 0, 0.75);
          border: 0;
          border-radius: 50%;
        }

        .pm-root .pm-apk-manager {
          padding-top: 12px;
          border-top: 1px solid var(--pm-border);
        }

        .pm-root .pm-hint {
          margin: 0;
          padding: 12px;
          color: var(--pm-muted);
          background: rgba(40, 217, 237, 0.05);
          border-radius: 9px;
          font-size: 11px;
          line-height: 1.6;
        }

        .pm-root .pm-seo-fields {
          margin-top: 15px;
        }

        
        .pm-root .pm-form-actions {
          display: flex;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: 10px;
          padding-top: 16px;
          border-top: 1px solid var(--pm-border);
        }

        .pm-root .pm-save-progress {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          padding: 14px;
          border: 1px solid rgba(40, 217, 237, 0.3);
          border-radius: 10px;
          background: rgba(40, 217, 237, 0.08);
        }

        .pm-root .pm-save-progress > div {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .pm-root .pm-save-progress strong {
          color: var(--pm-cyan);
          font-size: 12px;
          font-weight: 850;
        }

        .pm-root .pm-save-progress div span {
          color: var(--pm-muted);
          font-size: 11px;
          line-height: 1.5;
        }

        .pm-root .pm-save-button {
          min-height: 44px;
          padding: 12px 22px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          color: #03151c;
          background: linear-gradient(110deg, var(--pm-cyan), #65e6bd);
          border: 0;
          border-radius: 10px;
          font-size: 12px;
          font-weight: 850;
          box-shadow: 0 5px 22px rgba(40, 217, 237, 0.12);
          transition: opacity 0.2s ease;
        }

        .pm-root .pm-save-button:disabled {
          opacity: 0.75;
          cursor: wait;
        }

        .pm-root .pm-save-spinner {
          display: inline-block;
          width: 15px;
          height: 15px;
          flex: 0 0 15px;
          border: 2px solid rgba(3, 21, 28, 0.25);
          border-top-color: #03151c;
          border-radius: 50%;
          animation: pm-spin 0.8s linear infinite;
        }


        .pm-root .pm-products-section {
          gap: 16px;
        }

        .pm-root .pm-list-filters {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr;
          gap: 10px;
        }

        .pm-root .pm-product-group {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .pm-root .pm-product-group-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 9px;
          border-bottom: 1px solid var(--pm-border);
        }

        .pm-root .pm-product-group-heading h4 {
          margin: 0;
          color: var(--pm-text);
          font-size: 13px;
        }

        .pm-root .pm-product-group-heading span {
          min-width: 25px;
          padding: 4px 7px;
          color: var(--pm-cyan);
          background: rgba(40, 217, 237, 0.09);
          border-radius: 20px;
          text-align: center;
          font-size: 10px;
          font-weight: 800;
        }

        .pm-root .pm-product-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

                  .pm-root .pm-product-card {
          width: 100%;
          max-width: 350px;
          height: 50px;
          min-height: 50px;
          box-sizing: border-box;
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 5px 7px;
          overflow: hidden;
          background: rgba(5, 17, 30, 0.65);
          border: 1px solid var(--pm-border);
          border-radius: 9px;
        }

        .pm-root .pm-product-thumb {
          width: 34px;
          height: 34px;
          flex: 0 0 34px;
          display: grid;
          place-items: center;
          overflow: hidden;
          color: var(--pm-cyan);
          background: var(--pm-panel-soft);
          border-radius: 7px;
          font-size: 15px;
          font-weight: 900;
        }

        .pm-root .pm-product-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .pm-root .pm-product-info {
          flex: 1 1 auto;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .pm-root .pm-product-info strong {
          overflow: hidden;
          color: var(--pm-text);
          font-size: 11px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .pm-root .pm-product-info small {
          overflow: hidden;
          color: var(--pm-muted);
          font-size: 8px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .pm-root .pm-product-actions {
          flex: 0 0 auto;
          display: flex;
          flex-wrap: nowrap;
          align-items: center;
          justify-content: flex-end;
          gap: 4px;
        }

        .pm-root .pm-product-actions button {
          min-height: 26px;
          padding: 4px 6px;
          border: 1px solid var(--pm-border);
          border-radius: 6px;
          font-size: 9px;
          font-weight: 750;
          white-space: nowrap;
          cursor: pointer;
        }

        .pm-root .pm-product-actions button:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .pm-root .pm-action-icon {
          width: 26px;
          min-width: 26px;
          padding: 3px !important;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 14px !important;
        }

        .pm-root .pm-edit-action {
          color: var(--pm-cyan);
          background: rgba(40, 217, 237, 0.07);
        }

        .pm-root .pm-status-action {
          min-width: 48px;
        }

        .pm-root .pm-publish-action {
          color: #06251c;
          background: #24d6a0;
          border-color: #24d6a0;
        }

        .pm-root .pm-publish-action:hover:not(:disabled) {
          background: #42e8b5;
        }

        .pm-root .pm-draft-action {
          color: var(--pm-cyan);
          background: rgba(40, 217, 237, 0.08);
        }

        .pm-root .pm-delete-button {
          color: var(--pm-red);
          background: rgba(255, 100, 124, 0.06);
          border-color: rgba(255, 100, 124, 0.2);
        }

        .pm-root .pm-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 110px;
          padding: 20px;
          color: var(--pm-muted);
          background: rgba(5, 17, 30, 0.5);
          border: 1px dashed var(--pm-border);
          border-radius: 12px;
          text-align: center;
          font-size: 12px;
        }

        .pm-root .pm-empty strong {
          color: var(--pm-text);
        }

        .pm-root .pm-empty p {
          margin: 0;
          line-height: 1.6;
        }

        .pm-root .pm-group-empty {
          margin: 0;
          padding: 12px;
          color: var(--pm-muted);
          background: rgba(5, 17, 30, 0.4);
          border-radius: 8px;
          font-size: 11px;
        }

        .pm-root .pm-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 110px;
          padding: 20px;
          color: var(--pm-muted);
          background: rgba(5, 17, 30, 0.5);
          border: 1px dashed var(--pm-border);
          border-radius: 12px;
          text-align: center;
          font-size: 12px;
        }

        .pm-root .pm-empty strong {
          color: var(--pm-text);
        }

        .pm-root .pm-empty p {
          margin: 0;
          line-height: 1.6;
        }

        .pm-root .pm-group-empty {
          margin: 0;
          padding: 12px;
          color: var(--pm-muted);
          background: rgba(5, 17, 30, 0.4);
          border-radius: 8px;
          font-size: 11px;
        }

        @media (max-width: 700px) {
          .pm-root {
            padding: 10px;
            gap: 12px;
          }

          .pm-root .pm-section {
            padding: 14px;
            gap: 16px;
          }

          .pm-root .pm-fields {
            grid-template-columns: 1fr;
            gap: 13px;
          }

          .pm-root .pm-full {
            grid-column: auto;
          }

          .pm-root .pm-media-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          .pm-root .pm-list-filters {
            grid-template-columns: 1fr;
          }

                    .pm-root .pm-product-card {
            flex-wrap: nowrap;
          }

          .pm-root .pm-product-info {
            flex: 1 1 auto;
            min-width: 0;
          }

          .pm-root .pm-product-actions {
            width: auto;
            flex: 0 0 auto;
            justify-content: flex-end;
            padding-top: 0;
            border-top: 0;
          }

          .pm-root .pm-product-actions button {
            flex: 0 0 auto;
            padding: 5px;
            font-size: 8px;
        }

        @media (max-width: 390px) {
          .pm-root .pm-media-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .pm-root .pm-section-heading h3 {
            font-size: 16px;
          }

          .pm-root .pm-form-actions {
            flex-direction: column-reverse;
          }

          .pm-root .pm-form-actions button {
            width: 100%;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .pm-root *,
          .pm-root *::before,
          .pm-root *::after {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </section>
  );
}
