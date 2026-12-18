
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
  websiteUrl: string | null;
  accessUrl: string | null;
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
  | "ANDROID_APK"
  | "PLAY_STORE_APP"
  | "WEBSITE"
  | "OTHER_TOOLS"
  | "DIGITAL_PRODUCTS";

type ProductManagerProps = {
  department?: ProductDepartment;
};

const DEPARTMENT_DEFAULT_TYPES: Record<ProductDepartment, string> = {
  ALL: "DIGITAL_PRODUCT",
  ANDROID_APK: "ANDROID_APK",
  PLAY_STORE_APP: "PLAY_STORE_APP",
  WEBSITE: "WEBSITE",
  OTHER_TOOLS: "WEB_APP",
  DIGITAL_PRODUCTS: "DIGITAL_PRODUCT",
};

const PRODUCT_TYPES = [
  ["ANDROID_APK", "Android APK"],
  ["PLAY_STORE_APP", "Play Store App"],
  ["WEBSITE", "Website"],
  ["WEB_APP", "Web App"],
  ["ONLINE_TOOL", "Online Tool"],
  ["DIGITAL_PRODUCT", "Other Digital Product"],
] as const;

const DOWNLOAD_MODES = [
  ["APK", "APK Download"],
  ["PLAY_STORE", "Google Play Store"],
  ["COMING_SOON", "Coming Soon"],
] as const;

const PUBLISH_STATUSES = [
  ["draft", "Draft"],
  ["published", "Published"],
  ["archived", "Archived"],
] as const;

const MAX_FILE_SIZE = 6 * 1024 * 1024;
const MAX_FILES_PER_UPLOAD = 10;
const MAX_GALLERY_ITEMS = 30;

const EMPTY_FORM = {
  name: "",
  slug: "",
  type: "DIGITAL_PRODUCT",
  customType: "",
  websiteUrl: "",
  accessUrl: "",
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
  mediaIds: [] as string[],
};

type FormState = typeof EMPTY_FORM;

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
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function validateDescription(value: string): string[] {
  if (!value.trim()) return [];

  let document: {
    format?: string;
    html?: string;
    css?: string;
    javascript?: string;
  };

  try {
    document = JSON.parse(value);
  } catch {
    return [];
  }

  if (document.format !== "dimension-nexus-description-v1") {
    return [];
  }

  const errors: string[] = [];
  const html = typeof document.html === "string" ? document.html : "";
  const css = typeof document.css === "string" ? document.css : "";
  const javascript =
    typeof document.javascript === "string"
      ? document.javascript
      : "";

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

  let braceCount = 0;

  for (const character of css) {
    if (character === "{") braceCount++;
    if (character === "}") braceCount--;

    if (braceCount < 0) {
      errors.push("CSS-এ অতিরিক্ত closing brace পাওয়া গেছে।");
      break;
    }
  }

  if (braceCount > 0) {
    errors.push("CSS-এর সব opening brace বন্ধ করা হয়নি।");
  }

  if (javascript.includes("</script")) {
    errors.push("JavaScript-এ অনিরাপদ script closing sequence পাওয়া গেছে।");
  }

  return errors;
}

function calculateDiscount(
  sellingPrice: string | number | null | undefined,
  originalPrice: string | number | null | undefined
): number | null {
  const selling = Number(sellingPrice);
  const original = Number(originalPrice);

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

  if (
    !Number.isFinite(selling) ||
    !Number.isFinite(original) ||
    selling < 0 ||
    original <= 0 ||
    original <= selling
  ) {
    return null;
  }

  return Math.round(((original - selling) / original) * 100);
}

function formatPrice(
  price: string | number | null | undefined,
  currency: string | null | undefined
): string {
  if (price === null || price === undefined || price === "") return "";

  const amount = Number(price);

  if (!Number.isFinite(amount)) return "";

  const currencyCode = (currency || "INR").toUpperCase();

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toFixed(2)}`;
  }
}

function formatVersionDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}


export default function ProductManager({
  department = "ALL",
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
  const [messageType, setMessageType] = useState<"success" | "error">(
    "success"
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [mediaSearch, setMediaSearch] = useState("");
  const [showSeo, setShowSeo] = useState(false);
  const [showMedia, setShowMedia] = useState(false);
  const [form, setForm] = useState<FormState>({ ...EMPTY_FORM });
  
  const departmentDefaultType = DEPARTMENT_DEFAULT_TYPES[department];

  const departmentTypeOptions = useMemo(() => {
    if (department === "OTHER_TOOLS") {
      return PRODUCT_TYPES.filter(
        ([value]) => value === "WEB_APP" || value === "ONLINE_TOOL"
      );
    }

    if (department === "DIGITAL_PRODUCTS") {
      return PRODUCT_TYPES.filter(
        ([value]) => value === "DIGITAL_PRODUCT"
      );
    }

    if (department === "ALL") {
      return PRODUCT_TYPES;
    }

    return PRODUCT_TYPES.filter(
      ([value]) => value === department
    );
  }, [department]);

  const showTypeSelector =
    department === "ALL" ||
    department === "OTHER_TOOLS" ||
    department === "DIGITAL_PRODUCTS";

  const showCustomType =
    department === "ALL" ||
    department === "OTHER_TOOLS" ||
    department === "DIGITAL_PRODUCTS";

  const [descriptionVersions, setDescriptionVersions] = useState<
    DescriptionVersion[]
  >([]);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [versionSaving, setVersionSaving] = useState(false);
  const [restoringVersionId, setRestoringVersionId] = useState("");
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [versionChangeNote, setVersionChangeNote] = useState("");

  const selectedCategory = categories.find(
    (category) => category.id === form.categoryId
  );

  const availableSubcategories = selectedCategory?.subcategories || [];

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
        return (
          department === "ALL" ||
          product.type === department ||
          (department === "OTHER_TOOLS" &&
            ["WEB_APP", "ONLINE_TOOL"].includes(product.type)) ||
          (department === "DIGITAL_PRODUCTS" &&
            product.type === "DIGITAL_PRODUCT")
        );
      }),
    [products, department]
  );

  const counts = useMemo(
    () => ({
      total: departmentProducts.length,
      published: departmentProducts.filter(
        (product) => product.publishStatus === "published"
      ).length,
      drafts: departmentProducts.filter(
        (product) => product.publishStatus === "draft"
      ).length,
      featured: departmentProducts.filter(
        (product) => product.isFeatured
      ).length,
    }),
    [departmentProducts]
  );
  
  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesDepartment =
        department === "ALL" ||
        product.type === department ||
        (department === "OTHER_TOOLS" &&
          ["WEB_APP", "ONLINE_TOOL"].includes(product.type)) ||
        (department === "DIGITAL_PRODUCTS" &&
          product.type === "DIGITAL_PRODUCT");

      const matchesSearch =
        !query ||
        [
          product.name,
          product.slug,
          product.description || "",
          product.shortDescription || "",
          product.customType || "",
          product.category?.name || "",
          product.subcategory?.name || "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);

      return (
        matchesDepartment &&
        matchesSearch &&
        (statusFilter === "all" ||
          product.publishStatus === statusFilter) &&
        (typeFilter === "all" || product.type === typeFilter)
      );
    });
  }, [products, search, statusFilter, typeFilter, department]);
  
  const descriptionErrors = useMemo(
    () => validateDescription(form.description),
    [form.description]
  );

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

      if (!response.ok) {
        throw new Error(data.message || "Products could not be loaded.");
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
        if (isImageMedia(product.logo)) {
          ids.add(product.logo!.id);
        }

        for (const item of product.mediaItems || []) {
          if (isImageMedia(item.media)) {
            ids.add(item.media.id);
          }
        }
      }

      if (ids.size > 0) {
        await refreshPreviews([...ids]);
      }

      setMessage("");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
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
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Version history could not be loaded."
        );
      }

      setDescriptionVersions(
        Array.isArray(data.versions) ? data.versions : []
      );
    } catch (error) {
      setDescriptionVersions([]);
      setMessage(
        error instanceof Error
          ? error.message
          : "Version history could not be loaded."
      );
      setMessageType("error");
    } finally {
      setVersionsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (editingId) {
      void loadDescriptionVersions(editingId);
    } else {
      setDescriptionVersions([]);
      setVersionChangeNote("");
      setShowVersionHistory(false);
    }
  }, [editingId, loadDescriptionVersions]);
  
  useEffect(() => {
    if (editingId) return;

    setForm((current) => ({
      ...current,
      type: departmentDefaultType,
      customType: "",
    }));
  }, [departmentDefaultType, editingId]);
  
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
      type: departmentDefaultType,
      customType: "",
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
      type: product.type || "DIGITAL_PRODUCT",
      customType: product.customType || "",
      websiteUrl: product.websiteUrl || "",
      accessUrl: product.accessUrl || "",
      description: product.description || "",
      shortDescription: product.shortDescription || "",
      categoryId: product.categoryId || product.category?.id || "",
      subcategoryId:
        product.subcategoryId || product.subcategory?.id || "",
      publishStatus:
        product.publishStatus || product.status || "draft",
      displayOrder: String(product.displayOrder ?? 0),
      priority: String(product.priority ?? 0),
      isFeatured: Boolean(product.isFeatured),
      isVisible: product.isVisible !== false,

      // Existing prices and currency are loaded into the edit form.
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

  async function saveDescriptionVersion() {
    if (!editingId) {
      setMessage("প্রথমে একটি Existing Product নির্বাচন করুন।");
      setMessageType("error");
      return;
    }

    if (descriptionErrors.length > 0) {
      setMessage(
        "Description-এর Code Error ঠিক করার পর Version Save করুন।"
      );
      setMessageType("error");
      document.getElementById("pm-description-editor")?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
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

      if (!response.ok) {
        throw new Error(
          data.message || "Description version could not be saved."
        );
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

      setMessage(
        data.message || "Description version saved successfully."
      );
      setMessageType("success");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Description version could not be saved."
      );
      setMessageType("error");
    } finally {
      setVersionSaving(false);
    }
  }

  async function restoreDescriptionVersion(version: DescriptionVersion) {
    if (!editingId || restoringVersionId) return;

    const confirmed = window.confirm(
      `Version ${version.version} Restore করতে চান? বর্তমান Description-এর জায়গায় এই Version বসবে। পুরোনো History মুছে যাবে না।`
    );

    if (!confirmed) return;

    setRestoringVersionId(version.id);
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(editingId)}/description-versions`,
        {
          method: "PATCH",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            versionId: version.id,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Description version could not be restored."
        );
      }

      const restoredDescription =
        typeof data.version?.description === "string"
          ? data.version.description
          : "";

      updateField("description", restoredDescription);

      setProducts((current) =>
        current.map((product) =>
          product.id === editingId
            ? {
                ...product,
                description: restoredDescription || null,
              }
            : product
        )
      );

      await loadDescriptionVersions(editingId);

      setMessage(
        data.message || "Description version restored successfully."
      );
      setMessageType("success");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Description version could not be restored."
      );
      setMessageType("error");
    } finally {
      setRestoringVersionId("");
    }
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
        setMessage(
          `${file.name}: ফাইলের Size 6 MB-এর বেশি হতে পারবে না।`
        );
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

// R2 Presigned URL-এর query পরিবর্তন করলে Signature Invalid হতে পারে।
if (!isR2 && signData.token) {
  uploadUrl.searchParams.set("token", signData.token);
}

const uploadHeaders: Record<string, string> =
  signData.uploadHeaders &&
  typeof signData.uploadHeaders === "object"
    ? signData.uploadHeaders
    : {
        "Content-Type": file.type,
      };

const uploadResponse = await fetch(uploadUrl.toString(), {
  method: "PUT",
  headers: uploadHeaders,
  body: file,
});
        if (!uploadResponse.ok) {
          throw new Error(
            `${file.name}: Storage-এ Upload ব্যর্থ হয়েছে।`
          );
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

        setMedia((current) => {
          if (current.some((item) => item.id === newMedia.id)) {
            return current;
          }

          return [newMedia, ...current];
        });

        await refreshPreviews([newMedia.id]);

        setForm((current) => {
          const next = { ...current };

          if (!next.logoMediaId) {
            next.logoMediaId = newMedia.id;
          }

          if (
            next.mediaIds.length < MAX_GALLERY_ITEMS &&
            !next.mediaIds.includes(newMedia.id)
          ) {
            next.mediaIds = [...next.mediaIds, newMedia.id];
          }

          return next;
        });

        uploadedCount++;
      }

      setMessage(
        `${uploadedCount}টি Image সফলভাবে Upload হয়েছে এবং Gallery-তে যোগ হয়েছে।`
      );
      setMessageType("success");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Image Upload সম্পন্ন হয়নি।"
      );
      setMessageType("error");
    } finally {
      setUploading(false);
      setUploadProgress("");
    }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (descriptionErrors.length > 0) {
      setMessage(
        "Description-এর Code Error ঠিক না করা পর্যন্ত Product Save বা Publish করা যাবে না।"
      );
      setMessageType("error");
      document.getElementById("pm-description-editor")?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }

    if (
      form.type === "WEBSITE" &&
      !form.websiteUrl.trim()
    ) {
      setMessage("Website URL দিন।");
      setMessageType("error");
      return;
    }

    if (
      ["WEB_APP", "ONLINE_TOOL", "DIGITAL_PRODUCT"].includes(form.type) &&
      !form.accessUrl.trim()
    ) {
      setMessage("Product Access URL দিন।");
      setMessageType("error");
      return;
    }

    if (
      form.type === "WEBSITE" &&
      !isValidHttpUrl(form.websiteUrl)
    ) {
      setMessage("সঠিক Website URL লিখুন।");
      setMessageType("error");
      return;
    }

    if (
      ["WEB_APP", "ONLINE_TOOL", "DIGITAL_PRODUCT"].includes(form.type) &&
      !isValidHttpUrl(form.accessUrl)
    ) {
      setMessage("সঠিক Product Access URL লিখুন।");
      setMessageType("error");
      return;
    }
    
    const normalizedCustomType = form.customType.trim();

    if (
      normalizedCustomType.length > 80 ||
      (normalizedCustomType &&
        !["WEB_APP", "ONLINE_TOOL", "DIGITAL_PRODUCT"].includes(form.type))
    ) {
      setMessage("Custom Type সর্বোচ্চ 80 অক্ষরের হতে হবে এবং শুধু অনুমোদিত Product Type-এ ব্যবহার করা যাবে।");
      setMessageType("error");
      return;
    }

    if (form.downloadMode === "APK" && !form.apkUrl.trim()) {
      setMessage("APK Download URL দিন।");
      setMessageType("error");
      return;
    }

    if (
      form.downloadMode === "PLAY_STORE" &&
      !form.playStoreUrl.trim()
    ) {
      setMessage("Google Play Store URL দিন।");
      setMessageType("error");
      return;
    }

    if (
      form.apkUrl.trim() &&
      !isValidHttpUrl(form.apkUrl)
    ) {
      setMessage("সঠিক APK Download URL লিখুন।");
      setMessageType("error");
      return;
    }

    if (
      form.playStoreUrl.trim() &&
      !isValidHttpUrl(form.playStoreUrl)
    ) {
      setMessage("সঠিক Play Store URL লিখুন।");
      setMessageType("error");
      return;
    }

    const sellingValue = form.sellingPrice.trim();
    const originalValue = form.originalPrice.trim();

    if (Boolean(sellingValue) !== Boolean(originalValue)) {
      setMessage(
        "Selling Price এবং Original Price দুটোই পূরণ করুন, অথবা দুটোই ফাঁকা রাখুন।"
      );
      setMessageType("error");
      return;
    }

    if (sellingValue && originalValue) {
      const selling = Number(sellingValue);
      const original = Number(originalValue);

      if (
        !Number.isFinite(selling) ||
        !Number.isFinite(original) ||
        selling < 0 ||
        original < 0
      ) {
        setMessage("সঠিক Price লিখুন।");
        setMessageType("error");
        return;
      }

      if (original < selling) {
        setMessage(
          "Original Price, Selling Price-এর সমান বা বেশি হতে হবে।"
        );
        setMessageType("error");
        return;
      }

      if (
        !/^\d{1,10}(\.\d{1,2})?$/.test(sellingValue) ||
        !/^\d{1,10}(\.\d{1,2})?$/.test(originalValue)
      ) {
        setMessage("Price সর্বোচ্চ 2 decimal place পর্যন্ত লিখুন।");
        setMessageType("error");
        return;
      }
    }

    const currency = form.currency.trim().toUpperCase();

    if (!/^[A-Z]{3}$/.test(currency)) {
      setMessage(
        "Currency অবশ্যই 3 অক্ষরের Code হতে হবে, যেমন INR বা USD।"
      );
      setMessageType("error");
      return;
    }

    if (
      form.logoMediaId &&
      !galleryMedia.some((item) => item.id === form.logoMediaId)
    ) {
      setMessage("Product Logo হিসেবে একটি Image নির্বাচন করুন।");
      setMessageType("error");
      return;
    }

    if (
      form.mediaIds.some(
        (id) => !galleryMedia.some((item) => item.id === id)
      )
    ) {
      setMessage("Gallery-তে শুধু Image নির্বাচন করা যাবে।");
      setMessageType("error");
      return;
    }

    setSaving(true);
    setMessage("");

    const payload = {
      ...(editingId ? { id: editingId } : {}),
      ...form,
      customType: normalizedCustomType || null,
      displayOrder: Number(form.displayOrder),
      priority: Number(form.priority),
      sellingPrice: sellingValue ? Number(sellingValue) : null,
      originalPrice: originalValue ? Number(originalValue) : null,
      currency,
      mediaIds: form.mediaIds.filter((id) =>
        galleryMedia.some((item) => item.id === id)
      ),
    };

    try {
      const response = await fetch("/api/admin/products", {
        method: editingId ? "PATCH" : "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Product could not be saved.");
      }

      await loadProducts();
      resetForm();

      setMessage(
        editingId
          ? "Product successfully updated."
          : "Product successfully created."
      );
      setMessageType("success");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (
      !window.confirm(
        `Permanently delete "${product.name}"? This action cannot be undone.`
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

      if (!response.ok) {
        throw new Error(data.message || "Product deletion failed.");
      }

      setProducts((current) =>
        current.filter((item) => item.id !== product.id)
      );

      if (editingId === product.id) resetForm();

      setMessage("Product deleted successfully.");
      setMessageType("success");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not delete product."
      );
      setMessageType("error");
    } finally {
      setDeletingId("");
    }
  }

  function statusLabel(status: string) {
    return (
      PUBLISH_STATUSES.find(([value]) => value === status)?.[1] ||
      status
    );
  }

  function mediaName(id: string) {
    return media.find((item) => item.id === id)?.name || "Selected image";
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

  return (
    <section className="pm-root">
      <div className="pm-heading">
        <div>
          <span className="pm-eyebrow">PRODUCT DATABASE</span>
          <h2>Product Management</h2>
          <p>
            এক জায়গা থেকে আপনার সব Digital Product তৈরি, সম্পাদনা
            এবং পরিচালনা করুন।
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

      <div className="pm-stats">
        <div className="pm-stat">
          <span className="pm-stat-icon">P</span>
          <div>
            <strong>{counts.total}</strong>
            <small>Total Products</small>
          </div>
        </div>

        <div className="pm-stat">
          <span className="pm-stat-icon published">✓</span>
          <div>
            <strong>{counts.published}</strong>
            <small>Published</small>
          </div>
        </div>

        <div className="pm-stat">
          <span className="pm-stat-icon draft">D</span>
          <div>
            <strong>{counts.drafts}</strong>
            <small>Drafts</small>
          </div>
        </div>

        <div className="pm-stat">
          <span className="pm-stat-icon featured">★</span>
          <div>
            <strong>{counts.featured}</strong>
            <small>Featured</small>
          </div>
        </div>
      </div>

      {message && (
        <div className={`pm-message ${messageType}`} role="status">
          <strong>
            {messageType === "success" ? "Success" : "Action Failed"}
          </strong>
          <span>{message}</span>
        </div>
      )}

      <form
        id="pm-product-form"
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
                required
                maxLength={140}
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                value={form.slug}
                onChange={(event) =>
                  updateField("slug", event.target.value.toLowerCase())
                }
                placeholder="my-digital-product"
              />
            </label>

            
            <label>
              Product Type <b>*</b>

              {showTypeSelector ? (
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
                    }));
                  }}
                >
                  {departmentTypeOptions.map(([value, label]) => (
                    <option value={value} key={value}>
                      {label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={
                    PRODUCT_TYPES.find(
                      ([value]) => value === form.type
                    )?.[1] || "Product"
                  }
                  readOnly
                />
              )}
            </label>

            {showCustomType &&
              ["WEB_APP", "ONLINE_TOOL", "DIGITAL_PRODUCT"].includes(
                form.type
              ) && (
                <label>
                  Custom Type (Optional)
                  <input
                    type="text"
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
                onChange={(field, value) => updateField(field, value)}
                disabled={saving}
              />
            </div>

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
                onChange={(value) => updateField("description", value)}
                disabled={saving || versionSaving || Boolean(restoringVersionId)}
              />

              {descriptionErrors.length > 0 && (
                <div className="pm-description-block">
                  <strong>Description Error</strong>
                  {descriptionErrors.map((error, index) => (
                    <p key={index}>{error}</p>
                  ))}
                  <small>
                    সব Error ঠিক করার পর আবার Save বা Publish করুন।
                  </small>
                </div>
              )}

              {editingId && (
                <div className="pm-version-panel">
                  <div className="pm-version-heading">
                    <div>
                      <span className="pm-eyebrow">DESCRIPTION HISTORY</span>
                      <h4>Version History</h4>
                      <p>
                        Description-এর আলাদা Version সংরক্ষণ করুন এবং প্রয়োজনে
                        আগের কোনো Version Restore করুন।
                      </p>
                    </div>

                    <button
                      type="button"
                      className="pm-version-toggle"
                      onClick={() =>
                        setShowVersionHistory((current) => !current)
                      }
                      aria-expanded={showVersionHistory}
                    >
                      {showVersionHistory ? "Hide History" : "View History"}
                    </button>
                  </div>

                  <div className="pm-version-save">
                    <label>
                      Change Note
                      <input
                        type="text"
                        maxLength={2000}
                        value={versionChangeNote}
                        onChange={(event) =>
                          setVersionChangeNote(event.target.value)
                        }
                        placeholder="যেমন: Updated layout and product details"
                        disabled={versionSaving || Boolean(restoringVersionId)}
                      />
                    </label>

                    <button
                      type="button"
                      className="pm-version-save-button"
                      onClick={() => void saveDescriptionVersion()}
                      disabled={
                        versionSaving ||
                        saving ||
                        Boolean(restoringVersionId) ||
                        descriptionErrors.length > 0
                      }
                    >
                      {versionSaving ? "Saving Version..." : "Save New Version"}
                    </button>

                    <small>
                      Save New Version চাপলে বর্তমান Description Product-এর
                      মূল Description হিসেবেও সংরক্ষিত হবে। Product-এর অন্য
                      তথ্য আলাদাভাবে Save Product Changes দিয়ে সংরক্ষণ করুন।
                    </small>
                  </div>

                  {showVersionHistory && (
                    <div className="pm-version-list">
                      <div className="pm-version-list-heading">
                        <strong>Saved Versions</strong>
                        <button
                          type="button"
                          onClick={() => void loadDescriptionVersions(editingId)}
                          disabled={versionsLoading}
                        >
                          {versionsLoading ? "Loading..." : "Refresh"}
                        </button>
                      </div>

                      {versionsLoading ? (
                        <div className="pm-version-empty">
                          <span className="pm-loader" />
                          Loading description history...
                        </div>
                      ) : descriptionVersions.length === 0 ? (
                        <div className="pm-version-empty">
                          <strong>No Version History Yet</strong>
                          <span>
                            প্রথম Version তৈরি করতে Save New Version চাপুন।
                          </span>
                        </div>
                      ) : (
                        <div className="pm-version-items">
                          {descriptionVersions.map((version) => (
                            <article
                              className="pm-version-item"
                              key={version.id}
                            >
                              <div className="pm-version-item-top">
                                <div>
                                  <strong>Version {version.version}</strong>
                                  <small>
                                    {formatVersionDate(version.createdAt)}
                                  </small>
                                </div>

                                <button
                                  type="button"
                                  className="pm-version-restore"
                                  onClick={() =>
                                    void restoreDescriptionVersion(version)
                                  }
                                  disabled={
                                    Boolean(restoringVersionId) ||
                                    versionSaving ||
                                    saving
                                  }
                                >
                                  {restoringVersionId === version.id
                                    ? "Restoring..."
                                    : "Restore"}
                                </button>
                              </div>

                              <p>
                                {version.changeNote ||
                                  "No change note provided."}
                              </p>

                              <small className="pm-version-author">
                                {version.createdBy?.name ||
                                  version.createdBy?.email ||
                                  "Admin"}
                              </small>

                              <details className="pm-version-preview">
                                <summary>View saved description</summary>
                                <pre>
                                  {version.description ||
                                    "This version contains an empty description."}
                                </pre>
                              </details>
                            </article>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="pm-section">
          <div className="pm-section-heading">
            <span className="pm-section-number">02</span>
            <div>
              <span className="pm-eyebrow">PRODUCT PRICING</span>
              <h3>Price & Discount</h3>
              <p>
                Product-এর Selling Price, Original Price এবং Currency নির্ধারণ করুন।
              </p>
            </div>
          </div>

          <div className="pm-fields">
            <label>
              Selling Price
              <input
                type="number"
                min="0"
                step="0.01"
                max="9999999999.99"
                value={form.sellingPrice}
                onChange={(event) =>
                  updateField("sellingPrice", event.target.value)
                }
                placeholder="যেমন: 499"
              />
              <small>ক্রেতা যে দাম দেবেন।</small>
            </label>

            <label>
              Original Price
              <input
                type="number"
                min="0"
                step="0.01"
                max="9999999999.99"
                value={form.originalPrice}
                onChange={(event) =>
                  updateField("originalPrice", event.target.value)
                }
                placeholder="যেমন: 999"
              />
              <small>Discount দেখানোর জন্য আগের/মূল দাম।</small>
            </label>

            <label>
              Currency
              <input
                type="text"
                maxLength={3}
                minLength={3}
                value={form.currency}
                onChange={(event) =>
                  updateField(
                    "currency",
                    event.target.value.toUpperCase()
                  )
                }
                placeholder="INR"
              />
              <small>৩ অক্ষরের Currency Code, যেমন INR, USD, EUR।</small>
            </label>

            <div className="pm-price-preview">
              <strong>Price Preview</strong>

              {form.sellingPrice.trim() ? (
                <div className="pm-price-preview-values">
                  <b>{formatPrice(form.sellingPrice, form.currency)}</b>

                  {form.originalPrice.trim() && (
                    <>
                      <del>
                        {formatPrice(form.originalPrice, form.currency)}
                      </del>

                      {calculateDiscount(
                        form.sellingPrice,
                        form.originalPrice
                      ) !== null && (
                        <span>
                          {calculateDiscount(
                            form.sellingPrice,
                            form.originalPrice
                          )}
                          % OFF
                        </span>
                      )}
                    </>
                  )}
                </div>
              ) : (
                <small>
                  Price ফাঁকা রাখলে Product Free হিসেবে দেখানো হবে।
                </small>
              )}
            </div>
          </div>

          {editingId && (
            <div className="pm-inline-note">
              Edit করার সময় আগের Price স্বয়ংক্রিয়ভাবে দেখানো হচ্ছে।
              Price মুছতে চাইলে সংশ্লিষ্ট ঘর ফাঁকা করে Save করুন।
            </div>
          )}
        </section>

        <section className="pm-section">
          <div className="pm-section-heading">
            <span className="pm-section-number">03</span>
            <div>
              <span className="pm-eyebrow">PRODUCT ORGANIZATION</span>
              <h3>Category & Subcategory</h3>
              <p>Product-কে সঠিক বিভাগে সাজিয়ে রাখুন।</p>
            </div>
          </div>

          <div className="pm-fields">
            <label>
              Category
              <select
                value={form.categoryId}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    categoryId: event.target.value,
                    subcategoryId: "",
                  }))
                }
              >
                <option value="">No category selected</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Subcategory
              <select
                value={form.subcategoryId}
                disabled={
                  !form.categoryId ||
                  availableSubcategories.length === 0
                }
                onChange={(event) =>
                  updateField("subcategoryId", event.target.value)
                }
              >
                <option value="">No subcategory selected</option>
                {availableSubcategories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {categories.length === 0 && (
            <div className="pm-inline-note">
              এখনো কোনো Category নেই। প্রথমে Categories & Subcategories
              বিভাগে Category তৈরি করুন।
            </div>
          )}
        </section>

        <section className="pm-section">
          <div className="pm-section-heading">
            <span className="pm-section-number">04</span>
            <div>
              <span className="pm-eyebrow">IMAGE LIBRARY</span>
              <h3>Product Logo & Gallery</h3>
              <p>
                সরাসরি Image Upload করুন অথবা Media Library থেকে নির্বাচন করুন।
              </p>
            </div>
          </div>

          <div className="pm-upload-panel">
            <label className="pm-upload-button">
              <span className="pm-upload-icon">＋</span>
              <strong>
                {uploading ? "Uploading..." : "Upload Images"}
              </strong>
              <small>
                প্রতি ফাইল সর্বোচ্চ 6 MB · একবারে সর্বোচ্চ 10টি
              </small>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                multiple
                disabled={uploading || saving}
                onChange={(event) => {
                  if (event.target.files) {
                    void uploadFiles(event.target.files);
                  }
                  event.currentTarget.value = "";
                }}
              />
            </label>

            {uploading && (
              <div className="pm-upload-progress" role="status">
                <span className="pm-loader" />
                <span>{uploadProgress}</span>
              </div>
            )}

            <p className="pm-picker-instruction">
              এখানে শুধু Image Upload করা যাবে। Upload করা Image
              স্বয়ংক্রিয়ভাবে Media Library-তে যুক্ত হবে।
            </p>
          </div>

          <div className="pm-media-summary">
            <div>
              <strong>Product Logo</strong>
              <small>
                {form.logoMediaId
                  ? mediaName(form.logoMediaId)
                  : "No logo selected"}
              </small>
            </div>

            {form.logoMediaId && (
              <button
                type="button"
                onClick={() => updateField("logoMediaId", "")}
              >
                Remove Logo
              </button>
            )}
          </div>

          {form.logoMediaId &&
            galleryMedia.find(
              (item) => item.id === form.logoMediaId
            ) && (
              <div className="pm-logo-preview">
                {renderImagePreview(
                  galleryMedia.find(
                    (item) => item.id === form.logoMediaId
                  )!,
                  "pm-logo-image"
                )}
              </div>
            )}

          <div className="pm-media-summary">
            <div>
              <strong>Product Gallery</strong>
              <small>
                {form.mediaIds.length} of {MAX_GALLERY_ITEMS} images selected
              </small>
            </div>

            <button
              type="button"
              className="pm-media-open"
              onClick={() => setShowMedia((current) => !current)}
            >
              {showMedia ? "Hide Media Library" : "Choose Images"}
            </button>
          </div>

          {showMedia && (
            <div className="pm-media-picker">
              <label className="pm-media-search">
                Search Media Library
                <input
                  value={mediaSearch}
                  onChange={(event) => setMediaSearch(event.target.value)}
                  placeholder="Search image name..."
                />
              </label>

              {filteredMedia.length === 0 ? (
                <div className="pm-inline-note">
                  Media Library-তে কোনো Image পাওয়া যায়নি।
                  উপরের Upload অপশন ব্যবহার করুন।
                </div>
              ) : (
                <>
                  <p className="pm-picker-instruction">
                    Image-কে Logo করতে “Set as Logo” চাপুন।
                    Gallery-তে যোগ করতে “Add to Gallery” নির্বাচন করুন।
                  </p>

                  <div className="pm-media-grid">
                                        {filteredMedia.map((item) => {
                      const isLogo = form.logoMediaId === item.id;
                      const isGallery = form.mediaIds.includes(item.id);

                      return (
                        <article
                          className={`pm-media-card ${isLogo ? "selected" : ""}`}
                          key={item.id}
                        >
                          {renderImagePreview(item, "pm-media-preview")}
                          <strong title={item.name}>{item.name}</strong>
                          <small className="pm-media-type">
                            {item.mediaType}
                          </small>

                          <div className="pm-media-actions">
                            {item.mediaType === "IMAGE" && (
                              <button
                                type="button"
                                className={isLogo ? "active" : ""}
                                onClick={() =>
                                  updateField(
                                    "logoMediaId",
                                    isLogo ? "" : item.id
                                  )
                                }
                              >
                                {isLogo ? "Logo Selected" : "Set as Logo"}
                              </button>
                            )}

                            <button
                              type="button"
                              className={isGallery ? "active" : ""}
                              onClick={() => toggleGalleryImage(item.id)}
                              disabled={
                                !isGallery &&
                                form.mediaIds.length >= MAX_GALLERY_ITEMS
                              }
                            >
                              {isGallery
                                ? "Remove Gallery"
                                : "Add to Gallery"}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {filteredMedia.length === 0 && (
                    <div className="pm-inline-note">
                      এই নামে কোনো Media পাওয়া যায়নি।
                    </div>
                  )}
                </>
              )}
            </div>
          )}

        
          {form.mediaIds.length > 0 && (
            <div className="pm-selected-list">
              <strong>Selected Gallery Images</strong>
              {form.mediaIds.map((id) => (
                <div key={id}>
                  <span>{mediaName(id)}</span>
                  <button
                    type="button"
                    onClick={() => toggleGalleryImage(id)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="pm-section">
          <div className="pm-section-heading">
            <span className="pm-section-number">05</span>
            <div>
              <span className="pm-eyebrow">DOWNLOAD CONFIGURATION</span>
              <h3>Download Options</h3>
              <p>
                Product-এর জন্য কোন Download Button দেখানো হবে
                তা নির্বাচন করুন।
              </p>
            </div>
          </div>

          <label>
            Download Mode
            <select
              value={form.downloadMode}
              onChange={(event) =>
                updateField("downloadMode", event.target.value)
              }
            >
              <option value="">No Download Button</option>
              {DOWNLOAD_MODES.map(([value, label]) => (
                <option value={value} key={value}>{label}</option>
              ))}
            </select>
          </label>

          {form.downloadMode === "APK" && (
            <label className="pm-download-field">
              APK Download URL <b>*</b>
              <input
                type="url"
                required
                value={form.apkUrl}
                onChange={(event) => updateField("apkUrl", event.target.value)}
                placeholder="https://example.com/app.apk"
              />
            </label>
          )}

          {form.downloadMode === "PLAY_STORE" && (
            <label className="pm-download-field">
              Google Play Store URL <b>*</b>
              <input
                type="url"
                required
                value={form.playStoreUrl}
                onChange={(event) =>
                  updateField("playStoreUrl", event.target.value)
                }
                placeholder="https://play.google.com/store/apps/..."
              />
            </label>
          )}

          {form.downloadMode === "COMING_SOON" && (
            <label className="pm-download-field">
              Coming Soon Message
              <input
                maxLength={500}
                value={form.comingSoonMessage}
                onChange={(event) =>
                  updateField("comingSoonMessage", event.target.value)
                }
                placeholder="This product will be available soon."
              />
            </label>
          )}

          {!form.downloadMode && (
            <div className="pm-inline-note">
              Download Mode নির্বাচন করা হয়নি। এই Product-এর জন্য
              কোনো Download Button Configuration সংরক্ষণ হবে না।
            </div>
          )}
        </section>

        <section className="pm-section">
          <div className="pm-section-heading">
            <span className="pm-section-number">06</span>
            <div>
              <span className="pm-eyebrow">PUBLISHING CONTROL</span>
              <h3>Visibility & Display</h3>
              <p>
                Product-এর প্রকাশনা, অবস্থান এবং Featured Status
                নিয়ন্ত্রণ করুন।
              </p>
            </div>
          </div>

          <div className="pm-fields">
            <label>
              Publishing Status
              <select
                value={form.publishStatus}
                onChange={(event) =>
                  updateField("publishStatus", event.target.value)
                }
              >
                {PUBLISH_STATUSES.map(([value, label]) => (
                  <option value={value} key={value}>{label}</option>
                ))}
              </select>
            </label>

            <label>
              Display Order
              <input
                type="number"
                min="0"
                max="100000"
                value={form.displayOrder}
                onChange={(event) =>
                  updateField("displayOrder", event.target.value)
                }
              />
            </label>

            <label>
              Priority
              <input
                type="number"
                min="0"
                max="100000"
                value={form.priority}
                onChange={(event) => updateField("priority", event.target.value)}
              />
            </label>
          </div>

          <div className="pm-switch-list">
            <label className="pm-switch">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(event) =>
                  updateField("isFeatured", event.target.checked)
                }
              />
              <span className="pm-switch-ui" />
              <span>
                <strong>Featured Product</strong>
                <small>বিশেষ Product হিসেবে চিহ্নিত করুন।</small>
              </span>
            </label>

            <label className="pm-switch">
              <input
                type="checkbox"
                checked={form.isVisible}
                onChange={(event) =>
                  updateField("isVisible", event.target.checked)
                }
              />
              <span className="pm-switch-ui" />
              <span>
                <strong>Visible on Website</strong>
                <small>
                  Public Website-এ Product দেখানোর অনুমতি দিন।
                </small>
              </span>
            </label>
          </div>
        </section>

        <section className="pm-section">
          <button
            type="button"
            className="pm-seo-toggle"
            onClick={() => setShowSeo((current) => !current)}
            aria-expanded={showSeo}
          >
            <span className="pm-section-number">07</span>
            <span className="pm-seo-title">
              <span className="pm-eyebrow">SEARCH ENGINE OPTIMIZATION</span>
              <strong>SEO Information</strong>
              <small>
                Search Title, Description, Keywords ও Canonical URL
              </small>
            </span>
            <span className="pm-toggle-label">
              {showSeo ? "Hide SEO" : "Open SEO"}
            </span>
          </button>

          {showSeo && (
            <div className="pm-fields pm-seo-fields">
              <label className="pm-full">
                SEO Title
                <input
                  maxLength={70}
                  value={form.seoTitle}
                  onChange={(event) => updateField("seoTitle", event.target.value)}
                  placeholder="Search engine title"
                />
              </label>

              <label className="pm-full">
                SEO Description
                <textarea
                  rows={3}
                  maxLength={320}
                  value={form.seoDescription}
                  onChange={(event) =>
                    updateField("seoDescription", event.target.value)
                  }
                  placeholder="Search engine description"
                />
              </label>

              <label className="pm-full">
                SEO Keywords
                <input
                  maxLength={500}
                  value={form.seoKeywords}
                  onChange={(event) =>
                    updateField("seoKeywords", event.target.value)
                  }
                  placeholder="keyword one, keyword two"
                />
              </label>

              <label className="pm-full">
                Canonical URL
                <input
                  type="url"
                  maxLength={500}
                  value={form.canonicalUrl}
                  onChange={(event) =>
                    updateField("canonicalUrl", event.target.value)
                  }
                  placeholder="https://example.com/product"
                />
              </label>
            </div>
          )}
        </section>

        <div className="pm-form-actions">
          <button
            type="button"
            className="pm-secondary"
            onClick={resetForm}
            disabled={saving || uploading}
          >
            {editingId ? "Cancel Editing" : "Clear Form"}
          </button>

          <button
            type="submit"
            className="pm-submit"
            disabled={saving || uploading}
          >
            {saving
              ? "Saving Product..."
              : editingId
                ? "Save Product Changes"
                : "Create Product"}
          </button>
        </div>
      </form>

      <section className="pm-directory">
        <div className="pm-directory-heading">
          <div>
            <span className="pm-eyebrow">PRODUCT DATABASE</span>
            <h3>Saved Products</h3>
            <p>
              আপনার তৈরি করা Product-গুলোর তালিকা ও Management Control।
            </p>
          </div>
          <span className="pm-total">{departmentProducts.length} PRODUCTS</span>
        </div>

        <div className="pm-filter-panel">
          <label className="pm-search">
            <span>Search Products</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, slug, description or category..."
            />
          </label>

          <div className="pm-filter-grid">
            <label>
              Publishing Status
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="all">All Statuses</option>
                {PUBLISH_STATUSES.map(([value, label]) => (
                  <option value={value} key={value}>{label}</option>
                ))}
              </select>
            </label>

            <label>
              Product Type
              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
              >
                <option value="all">All Product Types</option>
                {PRODUCT_TYPES.map(([value, label]) => (
                  <option value={value} key={value}>{label}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="pm-filter-footer">
            <span>{filteredProducts.length} matching products</span>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setTypeFilter("all");
              }}
            >
              Reset Filters
            </button>
          </div>
        </div>

        {loading ? (
          <div className="pm-empty">
            <span className="pm-loader" />
            Loading product records...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="pm-empty">
            <span className="pm-empty-icon">P</span>
            <strong>No Products Found</strong>
            <p>
              {products.length === 0
                ? "এখনো কোনো Product তৈরি করা হয়নি।"
                : "আপনার Search বা Filter অনুযায়ী কোনো Product পাওয়া যায়নি।"}
            </p>
          </div>
        ) : (
          <div className="pm-product-list">
            {filteredProducts.map((product) => {
              const status = product.publishStatus || product.status;
              const productType =
                product.customType?.trim() ||
                PRODUCT_TYPES.find(([value]) => value === product.type)?.[1] ||
                "Digital Product";
              const logoPreview = product.logo
                ? previewUrls[product.logo.id]
                : "";
              const sellingPrice = formatPrice(
                product.sellingPrice,
                product.currency
              );
              const originalPrice = formatPrice(
                product.originalPrice,
                product.currency
              );
              const discount = calculateDiscount(
                product.sellingPrice,
                product.originalPrice
              );

              return (
                <article className="pm-product-card" key={product.id}>
                  <div className="pm-product-header">
                    <div className="pm-product-identity">
                      {logoPreview && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          className="pm-product-logo"
                          src={logoPreview}
                          alt={product.logo?.altText || product.name}
                        />
                      )}
                      <span className="pm-product-type">{productType}</span>
                      <h4>{product.name}</h4>
                      <code>/{product.slug}</code>
                    </div>

                    <span className={`pm-status pm-status-${status}`}>
                      {statusLabel(status)}
                    </span>
                  </div>

                  {product.shortDescription && (
                    <p className="pm-short-description">
                      {product.shortDescription}
                    </p>
                  )}

                  {(sellingPrice || originalPrice) && (
                    <div className="pm-saved-price">
                      <strong>{sellingPrice || "Price unavailable"}</strong>
                      {originalPrice && originalPrice !== sellingPrice && (
                        <del>{originalPrice}</del>
                      )}
                      {discount !== null && <span>{discount}% OFF</span>}
                    </div>
                  )}

                  <div className="pm-product-tags">
                    {product.category?.name && (
                      <span>{product.category.name}</span>
                    )}
                    {product.subcategory?.name && (
                      <span>{product.subcategory.name}</span>
                    )}
                    {product.downloadConfig?.mode && (
                      <span>
                        {product.downloadConfig.mode.replace("_", " ")}
                      </span>
                    )}
                    {product.mediaItems?.length > 0 && (
                      <span>{product.mediaItems.length} Gallery Items</span>
                    )}
                    {product.isFeatured && (
                      <span className="pm-featured-tag">Featured</span>
                    )}
                    <span
                      className={
                        product.isVisible
                          ? "pm-visible-tag"
                          : "pm-hidden-tag"
                      }
                    >
                      {product.isVisible ? "Visible" : "Hidden"}
                    </span>
                  </div>

                  <div className="pm-product-footer">
                    <div className="pm-order-info">
                      <span>
                        Display Order <strong>{product.displayOrder ?? 0}</strong>
                      </span>
                      <span>
                        Priority <strong>{product.priority ?? 0}</strong>
                      </span>
                    </div>

                    <div className="pm-product-actions">
                      <button
                        type="button"
                        className="pm-edit-button"
                        onClick={() => startEditing(product)}
                        disabled={Boolean(deletingId) || uploading}
                      >
                        Edit Product
                      </button>

                      <button
                        type="button"
                        className="pm-delete-button"
                        onClick={() => void deleteProduct(product)}
                        disabled={Boolean(deletingId) || uploading}
                      >
                        {deletingId === product.id
                          ? "Deleting..."
                          : "Delete Product"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <style jsx>{`
                  
          .pm-stat-icon.published {
          color: #8af0c9;
          border-color: #286b5b;
          background: #10372f;
        }

        .pm-stat-icon.draft {
          color: #c4d3eb;
        }

        .pm-stat-icon.featured {
          color: #f2d58b;
          border-color: #6a5934;
          background: #332b1c;
        }

        .pm-stat div {
          display: grid;
          gap: 4px;
          min-width: 0;
        }

        .pm-stat strong {
          font-size: 19px;
          color: #eaf4ff;
        }

        .pm-stat small {
          font-size: 9px;
          color: #91a8c2;
        }

        .pm-message {
          display: grid;
          gap: 4px;
          margin: 0 0 16px;
          padding: 13px 15px;
          border-radius: 11px;
          font-size: 11px;
          line-height: 1.7;
        }

        .pm-message strong {
          font-size: 9px;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        .pm-message.success {
          border: 1px solid #286b61;
          background: #102e30;
          color: #8ce8d7;
        }

        .pm-message.error {
          border: 1px solid #87434c;
          background: #321c2a;
          color: #ffbdc5;
        }

        .pm-form {
          display: grid;
          gap: 13px;
          scroll-margin-top: 90px;
        }

        .pm-edit-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          padding: 14px;
          border: 1px solid #247c91;
          border-radius: 12px;
          background: #103244;
        }

        .pm-edit-banner div {
          display: grid;
          gap: 5px;
        }

        .pm-edit-banner strong {
          color: #8cecff;
          font-size: 12px;
        }

        .pm-edit-banner small {
          color: #a8c8d8;
          font-size: 10px;
        }

        .pm-edit-banner button,
        .pm-media-summary button {
          padding: 9px 12px;
          border: 1px solid #42718a;
          border-radius: 8px;
          background: #172a40;
          color: #eaf4ff;
          font-size: 10px;
          font-weight: 750;
          cursor: pointer;
        }

        .pm-section {
          display: grid;
          gap: 17px;
          padding: 18px;
          border: 1px solid #263e57;
          border-radius: 15px;
          background: linear-gradient(145deg, #102139, #0b192b);
        }

        .pm-section-heading {
          display: flex;
          align-items: center;
          gap: 12px;
          padding-bottom: 14px;
          border-bottom: 1px solid #293f56;
        }

        .pm-section-number {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          border: 1px solid #286176;
          border-radius: 12px;
          background: #10344a;
          color: #76e4df;
          font-size: 12px;
          font-weight: 900;
        }

        .pm-section-heading h3 {
          margin: 4px 0;
          font-size: 15px;
          font-weight: 850;
        }

        .pm-section-heading p {
          margin: 0;
          color: #8fa8c0;
          font-size: 10px;
          line-height: 1.7;
        }

        .pm-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .pm-section label,
        .pm-filter-panel label {
          display: grid;
          gap: 7px;
          color: #b7c8dc;
          font-size: 10px;
          font-weight: 750;
          min-width: 0;
        }

        .pm-section label b {
          color: #ffabb5;
        }

        .pm-section input:not([type="checkbox"]):not([type="file"]),
        .pm-section textarea,
        .pm-section select,
        .pm-filter-panel input,
        .pm-filter-panel select {
          width: 100%;
          box-sizing: border-box;
          padding: 12px 13px;
          border: 1px solid #304a63;
          border-radius: 9px;
          background: #081629;
          color: #edf5ff;
          font: inherit;
          font-size: 12px;
          outline: none;
          min-width: 0;
        }

        .pm-section input:focus,
        .pm-section textarea:focus,
        .pm-section select:focus,
        .pm-filter-panel input:focus,
        .pm-filter-panel select:focus {
          border-color: #61d9dc;
          box-shadow: 0 0 0 2px #61d9dc15;
        }

        .pm-section textarea {
          resize: vertical;
          line-height: 1.7;
        }

        .pm-section label small {
          color: #819bb2;
          font-size: 9px;
          font-weight: 500;
          line-height: 1.6;
        }

        .pm-full {
          grid-column: 1 / -1;
          min-width: 0;
        }

        .pm-description-label {
          display: grid;
          gap: 5px;
          margin-bottom: 10px;
        }

        .pm-description-label strong {
          color: #dceeff;
          font-size: 11px;
        }

        .pm-description-label small {
          color: #91a8c2;
          font-size: 9px;
          line-height: 1.7;
        }

        .pm-description-block {
          display: grid;
          gap: 6px;
          margin-top: 10px;
          padding: 12px;
          border: 1px solid #87434c;
          border-radius: 9px;
          background: #321c2a;
          color: #ffc1c8;
        }

        .pm-description-block strong {
          font-size: 10px;
        }

        .pm-description-block p {
          margin: 0;
          font-size: 10px;
          line-height: 1.6;
        }

        .pm-description-block small {
          color: #ffadb8;
          font-size: 9px;
        }

        .pm-version-panel {
          display: grid;
          gap: 14px;
          margin-top: 16px;
          padding: 15px;
          border: 1px solid #2c5269;
          border-radius: 12px;
          background: #0a1c30;
        }

        .pm-version-heading {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }

        .pm-version-heading h4 {
          margin: 4px 0;
          color: #e2f4ff;
          font-size: 14px;
          font-weight: 850;
        }

        .pm-version-heading p {
          max-width: 520px;
          margin: 0;
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.7;
        }

        .pm-version-toggle,
        .pm-version-list-heading button {
          padding: 9px 11px;
          border: 1px solid #347087;
          border-radius: 8px;
          background: #123247;
          color: #8cecff;
          font-size: 10px;
          font-weight: 800;
          cursor: pointer;
        }

        .pm-version-save {
          display: grid;
          gap: 10px;
          padding: 12px;
          border: 1px solid #29475e;
          border-radius: 10px;
          background: #0d2438;
        }

        .pm-version-save label {
          display: grid;
          gap: 7px;
          color: #b7c8dc;
          font-size: 10px;
          font-weight: 750;
        }

        .pm-version-save input {
          width: 100%;
          box-sizing: border-box;
          padding: 11px 12px;
          border: 1px solid #304a63;
          border-radius: 8px;
          background: #081629;
          color: #edf5ff;
          font: inherit;
          font-size: 11px;
          outline: none;
        }

        .pm-version-save input:focus {
          border-color: #61d9dc;
          box-shadow: 0 0 0 2px #61d9dc15;
        }

        .pm-version-save-button {
          min-height: 39px;
          padding: 9px 13px;
          border: 1px solid #267d83;
          border-radius: 8px;
          background: #12434a;
          color: #9af4e8;
          font-size: 10px;
          font-weight: 850;
          cursor: pointer;
        }

        .pm-version-save-button:disabled,
        .pm-version-restore:disabled,
        .pm-version-toggle:disabled,
        .pm-version-list-heading button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .pm-version-save > small {
          color: #91a8c2;
          font-size: 9px;
          line-height: 1.7;
        }

        .pm-version-list {
          display: grid;
          gap: 11px;
          padding-top: 13px;
          border-top: 1px solid #294158;
        }

        .pm-version-list-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .pm-version-list-heading strong {
          color: #dceeff;
          font-size: 11px;
        }

        .pm-version-empty {
          display: grid;
          justify-items: center;
          gap: 8px;
          padding: 20px 12px;
          border: 1px dashed #36516c;
          border-radius: 9px;
          color: #91a8c2;
          font-size: 10px;
          text-align: center;
        }

        .pm-version-empty strong {
          color: #c8dbea;
          font-size: 11px;
        }

        .pm-version-items {
          display: grid;
          gap: 9px;
        }

        .pm-version-item {
          display: grid;
          gap: 9px;
          min-width: 0;
          padding: 12px;
          border: 1px solid #29465d;
          border-radius: 10px;
          background: #0d2135;
        }

        .pm-version-item-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .pm-version-item-top > div {
          display: grid;
          gap: 4px;
        }

        .pm-version-item-top strong {
          color: #8cecff;
          font-size: 11px;
        }

        .pm-version-item-top small,
        .pm-version-author {
          color: #91a8c2;
          font-size: 9px;
        }

        .pm-version-item > p {
          margin: 0;
          color: #c0d2e2;
          font-size: 10px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .pm-version-restore {
          padding: 8px 11px;
          border: 1px solid #347087;
          border-radius: 7px;
          background: #123247;
          color: #8cecff;
          font-size: 9px;
          font-weight: 850;
          cursor: pointer;
        }

        .pm-version-preview {
          border-top: 1px solid #294158;
          padding-top: 8px;
        }

        .pm-version-preview summary {
          color: #83dfe2;
          font-size: 9px;
          font-weight: 800;
          cursor: pointer;
        }

        .pm-version-preview pre {
          max-height: 220px;
          margin: 9px 0 0;
          padding: 10px;
          overflow: auto;
          border: 1px solid #29445d;
          border-radius: 7px;
          background: #071525;
          color: #b9d8e9;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 9px;
          line-height: 1.6;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .pm-inline-note {
          padding: 12px;
          border: 1px dashed #38566b;
          border-radius: 10px;
          background: #0b2030;
          color: #9db7c9;
          font-size: 10px;
          line-height: 1.8;
        }

        .pm-price-preview {
          display: grid;
          align-content: start;
          gap: 9px;
          padding: 13px;
          border: 1px solid #31546b;
          border-radius: 10px;
          background: #0b2030;
        }

        .pm-price-preview > strong {
          color: #b9d8e9;
          font-size: 10px;
        }

        .pm-price-preview > small {
          color: #91a8c2;
          font-size: 9px;
        }

        .pm-price-preview-values {
          display: flex;
          align-items: center;
          gap: 9px;
          flex-wrap: wrap;
        }

        .pm-price-preview-values b {
          color: #8af0c9;
          font-size: 17px;
        }

        .pm-price-preview-values del {
          color: #91a8c2;
          font-size: 11px;
        }

        .pm-price-preview-values span,
        .pm-saved-price span {
          padding: 5px 7px;
          border: 1px solid #286b61;
          border-radius: 6px;
          background: #10372f;
          color: #8af0c9;
          font-size: 9px;
          font-weight: 850;
        }

        .pm-saved-price {
          display: flex;
          align-items: center;
          gap: 9px;
          flex-wrap: wrap;
          margin-top: 13px;
          padding: 11px 12px;
          border: 1px solid #31546b;
          border-radius: 9px;
          background: #0b2030;
        }

        .pm-saved-price strong {
          color: #8af0c9;
          font-size: 15px;
        }

        .pm-saved-price del {
          color: #91a8c2;
          font-size: 10px;
        }

        .pm-download-field {
          padding: 13px;
          border: 1px solid #31546b;
          border-radius: 11px;
          background: #0b2030;
        }

        .pm-switch-list {
          display: grid;
          gap: 10px;
        }

        .pm-switch {
          display: flex !important;
          align-items: center;
          gap: 11px;
          padding: 12px;
          border: 1px solid #29465d;
          border-radius: 11px;
          background: #0b1d30;
          cursor: pointer;
        }

        .pm-switch input {
          position: absolute;
          opacity: 0;
          width: 1px;
          height: 1px;
        }

        .pm-switch-ui {
          width: 37px;
          height: 21px;
          flex-shrink: 0;
          border: 1px solid #496078;
          border-radius: 20px;
          background: #26384a;
          position: relative;
          transition: 0.2s;
        }

        .pm-switch-ui:after {
          content: "";
          position: absolute;
          top: 3px;
          left: 3px;
          width: 13px;
          height: 13px;
          border-radius: 50%;
          background: #a8bbcd;
          transition: 0.2s;
        }

        .pm-switch input:checked + .pm-switch-ui {
          background: #17606a;
          border-color: #4bd2cc;
        }

        .pm-switch input:checked + .pm-switch-ui:after {
          left: 19px;
          background: #a4fff0;
        }

        .pm-switch span:last-child {
          display: grid;
          gap: 4px;
        }

        .pm-switch strong {
          color: #d9e9f5;
          font-size: 11px;
        }

        .pm-switch small {
          color: #8fa8bf;
          font-size: 9px;
          font-weight: 500;
        }

        .pm-upload-panel {
          display: grid;
          gap: 10px;
          padding: 14px;
          border: 1px dashed #36718a;
          border-radius: 12px;
          background: #0b2030;
        }

        .pm-upload-button {
          display: grid !important;
          justify-items: center;
          gap: 7px;
          padding: 20px 12px;
          border: 1px solid #286176;
          border-radius: 10px;
          background: #102e40;
          color: #dffaff;
          text-align: center;
          cursor: pointer;
        }

        .pm-upload-button strong {
          font-size: 12px;
        }

        .pm-upload-button small {
          color: #91b5c9;
          font-size: 9px;
        }

        .pm-upload-button input {
          display: none;
        }

        .pm-upload-icon {
          display: grid;
          place-items: center;
          width: 34px;
          height: 34px;
          border: 1px solid #39849a;
          border-radius: 10px;
          color: #81f1ed;
          font-size: 22px;
        }

        .pm-upload-progress {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #8cecff;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .pm-picker-instruction {
          margin: 0;
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.7;
        }

        .pm-media-summary {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          padding: 12px;
          border: 1px solid #29465d;
          border-radius: 11px;
          background: #0b1d30;
        }

        .pm-media-summary div {
          display: grid;
          gap: 5px;
        }

        .pm-media-summary strong {
          font-size: 11px;
          color: #e5f4ff;
        }

        .pm-media-summary small {
          font-size: 9px;
          color: #91a8c2;
          overflow-wrap: anywhere;
        }

        .pm-media-summary button {
          color: #8cecff;
        }

        .pm-media-open {
          background: #123748 !important;
          border-color: #247c91 !important;
        }

        .pm-logo-preview {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .pm-logo-image {
          width: 82px;
          height: 82px;
          object-fit: contain;
          padding: 8px;
          border: 1px solid #31546b;
          border-radius: 12px;
          background: #081629;
        }

        .pm-media-picker {
          display: grid;
          gap: 12px;
          padding: 13px;
          border: 1px solid #29465d;
          border-radius: 12px;
          background: #091a2d;
        }

        .pm-media-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }

        .pm-media-card {
          min-width: 0;
          padding: 9px;
          border: 1px solid #2b435e;
          border-radius: 10px;
          background: #102239;
          display: grid;
          gap: 8px;
        }

        .pm-media-card.selected {
          border-color: #54d6d6;
        }

        .pm-media-preview {
          width: 100%;
          height: 95px;
          object-fit: contain;
          border-radius: 7px;
          background: #081629;
        }

        .pm-preview-placeholder {
          display: grid;
          place-items: center;
          min-height: 95px;
          border-radius: 7px;
          background: #081629;
          color: #819bb2;
          font-size: 9px;
        }

        .pm-media-card > strong {
          font-size: 9px;
          color: #c8dbea;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .pm-media-type {
          color: #81cbd7;
          font-size: 8px;
        }

        .pm-media-actions {
          display: grid;
          gap: 6px;
        }

        .pm-media-actions button {
          padding: 7px 5px;
          border: 1px solid #36536e;
          border-radius: 7px;
          background: #142a40;
          color: #c7e7f4;
          font-size: 8px;
          font-weight: 800;
          cursor: pointer;
        }

        .pm-media-actions button.active {
          border-color: #286b61;
          background: #10372f;
          color: #8af0c9;
        }

        .pm-media-actions button:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .pm-selected-list {
          display: grid;
          gap: 7px;
        }

        .pm-selected-list > strong {
          font-size: 10px;
          color: #b9d8e9;
        }

        .pm-selected-list > div {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          padding: 8px 10px;
          border: 1px solid #29445d;
          border-radius: 8px;
          background: #0b1d30;
        }

        .pm-selected-list span {
          font-size: 9px;
          color: #b9d8e9;
          overflow-wrap: anywhere;
        }

        .pm-selected-list button {
          border: 0;
          background: transparent;
          color: #ffb2bb;
          font-size: 9px;
          font-weight: 800;
          cursor: pointer;
        }

        .pm-seo-toggle {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 0;
          border: 0;
          background: transparent;
          color: #eaf4ff;
          text-align: left;
          cursor: pointer;
        }

        .pm-seo-title {
          display: grid;
          gap: 4px;
          flex: 1;
        }

        .pm-seo-title strong {
          font-size: 13px;
        }

        .pm-seo-title small {
          color: #8fa8c0;
          font-size: 9px;
        }

        .pm-toggle-label {
          padding: 8px 11px;
          border: 1px solid #36516c;
          border-radius: 8px;
          background: #172a40;
          color: #a9eafa;
          font-size: 10px;
          font-weight: 800;
        }

        .pm-seo-fields {
          padding-top: 16px;
          border-top: 1px solid #294158;
        }

        .pm-form-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          flex-wrap: wrap;
        }

        .pm-submit {
          min-height: 43px;
          padding: 0 20px;
          border: 0;
          border-radius: 10px;
          background: linear-gradient(110deg, #70e8dc, #75a8ff);
          color: #061526;
          font-size: 11px;
          font-weight: 900;
          cursor: pointer;
        }

        .pm-submit:disabled {
          opacity: 0.55;
          cursor: wait;
        }

        .pm-directory {
          margin-top: 30px;
          padding-top: 22px;
          border-top: 1px solid #263b55;
        }

        .pm-directory-heading h3 {
          margin: 5px 0;
          font-size: 19px;
        }

        .pm-total {
          padding: 8px 11px;
          border: 1px solid #2b4b62;
          border-radius: 9px;
          background: #0a1b2d;
          color: #70dfda;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 0.7px;
        }

        .pm-filter-panel {
          display: grid;
          gap: 13px;
          padding: 15px;
          border: 1px solid #29445d;
          border-radius: 13px;
          background: #0d1e31;
        }

        .pm-filter-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 11px;
        }

        .pm-search span {
          color: #b7c8dc;
          font-size: 10px;
          font-weight: 750;
        }

        .pm-filter-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding-top: 10px;
          border-top: 1px solid #293f56;
        }

        .pm-filter-footer span {
          color: #91a8c2;
          font-size: 10px;
        }

        .pm-filter-footer button {
          border: 0;
          background: transparent;
          color: #73dfdc;
          font-size: 10px;
          font-weight: 800;
          cursor: pointer;
        }

        .pm-product-list {
          display: grid;
          gap: 12px;
          margin-top: 14px;
        }

        .pm-product-card {
          padding: 16px;
          border: 1px solid #29445d;
          border-radius: 14px;
          background: linear-gradient(145deg, #102239, #0b192b);
        }

        .pm-product-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
        }

        .pm-product-identity {
          min-width: 0;
        }

        .pm-product-logo {
          width: 48px;
          height: 48px;
          object-fit: contain;
          padding: 5px;
          margin-bottom: 8px;
          border: 1px solid #31546b;
          border-radius: 10px;
          background: #081629;
        }

        .pm-product-type {
          display: block;
          color: #6edbdc;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: 0.8px;
          text-transform: uppercase;
        }

        .pm-product-identity h4 {
          margin: 6px 0;
          font-size: 14px;
          font-weight: 850;
          overflow-wrap: anywhere;
        }

        .pm-product-identity code {
          color: #8ea9c0;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .pm-status {
          padding: 6px 9px;
          border: 1px solid #36536c;
          border-radius: 8px;
          background: #142b40;
          color: #b9d8e9;
          font-size: 8px;
          font-weight: 850;
          text-transform: uppercase;
          white-space: nowrap;
        }

        .pm-status-published {
          border-color: #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        .pm-status-draft {
          border-color: #665a37;
          background: #302a1c;
          color: #f0d58c;
        }

        .pm-status-archived {
          border-color: #5b4a69;
          background: #282238;
          color: #d4b8ef;
        }

        .pm-short-description {
          margin: 12px 0;
          color: #a4b9cc;
          font-size: 10px;
          line-height: 1.8;
        }

        .pm-product-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-top: 13px;
        }

        .pm-product-tags span {
          padding: 6px 8px;
          border: 1px solid #2b435e;
          border-radius: 7px;
          color: #a9c7dc;
          background: #0b1c2e;
          font-size: 8px;
        }

        .pm-product-tags .pm-featured-tag {
          border-color: #6a5934;
          background: #332b1c;
          color: #f2d58b;
        }

        .pm-product-tags .pm-visible-tag {
          border-color: #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        .pm-product-tags .pm-hidden-tag {
          border-color: #71394b;
          background: #351b29;
          color: #ffb3bd;
        }

        .pm-product-footer {
          display: grid;
          gap: 13px;
          margin-top: 14px;
          padding-top: 13px;
          border-top: 1px solid #263b55;
        }

        .pm-order-info {
          display: flex;
          gap: 15px;
          flex-wrap: wrap;
        }

        .pm-order-info span {
          color: #819bb2;
          font-size: 9px;
        }

        .pm-order-info strong {
          color: #c8dbea;
          margin-left: 4px;
        }

        .pm-product-actions {
          display: flex;
          gap: 9px;
          flex-wrap: wrap;
        }

        .pm-product-actions button {
          flex: 1;
          min-width: 120px;
          min-height: 39px;
          padding: 9px 12px;
          border-radius: 9px;
          font-size: 10px;
          font-weight: 850;
          cursor: pointer;
        }

        .pm-product-actions button:disabled {
          opacity: 0.5;
          cursor: wait;
        }

        .pm-edit-button {
          border: 1px solid #247c91;
          background: #123748;
          color: #8cecff;
        }

        .pm-delete-button {
          border: 1px solid #78404c;
          background: #351b29;
          color: #ffb2bb;
        }

        .pm-empty {
          display: grid;
          justify-items: center;
          gap: 9px;
          margin-top: 14px;
          padding: 30px 15px;
          border: 1px dashed #36516c;
          border-radius: 12px;
          color: #91a8c2;
          font-size: 11px;
          text-align: center;
        }

        .pm-empty p {
          margin: 0;
          line-height: 1.7;
        }

        .pm-empty-icon {
          display: grid;
          place-items: center;
          width: 43px;
          height: 43px;
          border: 1px solid #2c6376;
          border-radius: 13px;
          background: #103247;
          color: #71dfdc;
          font-size: 17px;
          font-weight: 850;
        }

        .pm-loader {
          width: 20px;
          height: 20px;
          border: 2px solid #31566b;
          border-top-color: #71dfdc;
          border-radius: 50%;
          animation: pm-spin 0.8s linear infinite;
        }

        @keyframes pm-spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 650px) {
          .pm-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .pm-fields {
            grid-template-columns: 1fr;
          }

          .pm-full {
            grid-column: auto;
          }

          .pm-media-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 420px) {
          .pm-section {
            padding: 14px;
          }

          .pm-product-card {
            padding: 13px;
          }

          .pm-product-header {
            flex-direction: column;
          }

          .pm-filter-grid {
            grid-template-columns: 1fr;
          }

          .pm-form-actions {
            display: grid;
            grid-template-columns: 1fr;
          }

          .pm-form-actions button {
            width: 100%;
          }

          .pm-product-actions {
            display: grid;
            grid-template-columns: 1fr;
          }

          .pm-product-actions button {
            width: 100%;
          }
        }
      `}</style>
    </section>
  );
}
