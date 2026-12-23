import { NextRequest, NextResponse } from "next/server";
import { Script } from "node:vm";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PRODUCT_TYPES = [
  "ANDROID_APK",
  "PLAY_STORE_APP",
  "WEBSITE",
  "WEB_APP",
  "ONLINE_TOOL",
  "DIGITAL_PRODUCT",
  "FASHION",
] as const;

const CUSTOM_TYPE_ALLOWED_TYPES = [
  "WEB_APP",
  "ONLINE_TOOL",
  "DIGITAL_PRODUCT",
] as const;

const PUBLISH_STATUSES = ["draft", "published", "archived"] as const;
const DOWNLOAD_MODES = ["APK", "PLAY_STORE", "COMING_SOON"] as const;

const DESCRIPTION_FORMAT = "dimension-nexus-description-v1";
const MAX_DESCRIPTION_LENGTH = 200_000;
const MAX_CODE_LENGTH = 20_000;
const MAX_REQUEST_SIZE = 1_000_000;
const MAX_PRICE = "9999999999.99";
const MAX_CUSTOM_TYPE_LENGTH = 80;

type ProductType = (typeof PRODUCT_TYPES)[number];
type PublishStatus = (typeof PUBLISH_STATUSES)[number];
type DownloadMode = (typeof DOWNLOAD_MODES)[number];

type ProductInput = {
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  type: ProductType;
  customType: string | null;
  packageName: string;
  publishStatus: PublishStatus;
  categoryId: string;
  subcategoryId: string;
  logoMediaId: string;
  mediaIds: string[];
  displayOrder: number;
  priority: number;
  isFeatured: boolean;
  isVisible: boolean;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  canonicalUrl: string;
  websiteUrl: string;
  accessUrl: string;
  customActionLabel: string;
  sellingPrice: string | null;
  originalPrice: string | null;
  currency: string;
  downloadMode: DownloadMode | "";
  apkUrl: string;
  playStoreUrl: string;
  comingSoonMessage: string;
  fashionGender: "MALE" | "FEMALE" | "";
  fashionAgeGroup: "CHILD" | "TEENAGER" | "ADULT" | "ELDERLY" | "";
  fashionAffiliateUrl: string;
  fashionAvailability: string;
  fashionSeason: string;
};

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function validLength(value: string, max: number): boolean {
  return value.length <= max;
}

function validHttpUrl(value: string): boolean {
  if (!value) return true;

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

async function readJsonBody(
  request: NextRequest
): Promise<
  | { success: true; data: unknown }
  | { success: false; message: string }
> {
  const contentLength = Number(request.headers.get("content-length") || 0);

  if (contentLength > MAX_REQUEST_SIZE) {
    return {
      success: false,
      message: "Request data is too large.",
    };
  }

  try {
    const raw = await request.text();

    if (new TextEncoder().encode(raw).length > MAX_REQUEST_SIZE) {
      return {
        success: false,
        message: "Request data is too large.",
      };
    }

    return {
      success: true,
      data: JSON.parse(raw),
    };
  } catch {
    return {
      success: false,
      message: "Invalid JSON body.",
    };
  }
}

function parsePrice(
  value: unknown,
  fieldName: string
):
  | { success: true; value: string | null }
  | { success: false; message: string } {
  if (value === null || value === undefined || value === "") {
    return { success: true, value: null };
  }

  const raw =
    typeof value === "number" && Number.isFinite(value)
      ? String(value)
      : typeof value === "string"
        ? value.trim()
        : "";

  if (!raw || !/^\d{1,10}(?:\.\d{1,2})?$/.test(raw)) {
    return {
      success: false,
      message: `${fieldName} সঠিকভাবে লিখুন। সর্বোচ্চ ২টি decimal digit ব্যবহার করা যাবে।`,
    };
  }

  const normalized = new Prisma.Decimal(raw).toFixed(2);

  if (new Prisma.Decimal(normalized).greaterThan(MAX_PRICE)) {
    return {
      success: false,
      message: `${fieldName} অনুমোদিত সর্বোচ্চ সীমার বেশি।`,
    };
  }

  return {
    success: true,
    value: normalized,
  };
}

function validateCss(css: string, errors: string[]) {
  let braces = 0;
  let parentheses = 0;
  let brackets = 0;
  let quote = "";
  let comment = false;

  for (let index = 0; index < css.length; index++) {
    const current = css[index];
    const next = css[index + 1];

    if (comment) {
      if (current === "*" && next === "/") {
        comment = false;
        index++;
      }
      continue;
    }

    if (quote) {
      if (current === "\\") {
        index++;
        continue;
      }

      if (current === quote) quote = "";
      continue;
    }

    if (current === "/" && next === "*") {
      comment = true;
      index++;
      continue;
    }

    if (current === '"' || current === "'") {
      quote = current;
      continue;
    }

    if (current === "{") braces++;
    if (current === "}") braces--;
    if (current === "(") parentheses++;
    if (current === ")") parentheses--;
    if (current === "[") brackets++;
    if (current === "]") brackets--;

    if (braces < 0 || parentheses < 0 || brackets < 0) {
      errors.push("CSS-এ অতিরিক্ত closing bracket পাওয়া গেছে।");
      return;
    }
  }

  if (quote) {
    errors.push("CSS-এর একটি string quotation বন্ধ করা হয়নি।");
  }

  if (comment) {
    errors.push("CSS-এর একটি comment বন্ধ করা হয়নি।");
  }

  if (braces > 0) {
    errors.push("CSS-এর opening brace বন্ধ করা হয়নি।");
  }

  if (parentheses > 0) {
    errors.push("CSS-এর opening parenthesis বন্ধ করা হয়নি।");
  }

  if (brackets > 0) {
    errors.push("CSS-এর opening square bracket বন্ধ করা হয়নি।");
  }
}

function validateProductDescription(value: string): string | null {
  if (!value.trim()) return null;

  let html = value;
  let css = "";
  let javascript = "";

  try {
    const parsed: unknown = JSON.parse(value);

    if (
      parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed) &&
      (parsed as Record<string, unknown>).format === DESCRIPTION_FORMAT
    ) {
      const record = parsed as Record<string, unknown>;

      if (
        (record.html !== undefined && typeof record.html !== "string") ||
        (record.css !== undefined && typeof record.css !== "string") ||
        (record.javascript !== undefined &&
          typeof record.javascript !== "string")
      ) {
        return "Description-এর HTML, CSS অথবা JavaScript data format সঠিক নয়।";
      }

      html = typeof record.html === "string" ? record.html : "";
      css = typeof record.css === "string" ? record.css : "";
      javascript =
        typeof record.javascript === "string" ? record.javascript : "";
    }
  } catch {
    // Existing plain-text descriptions remain supported.
  }

  const errors: string[] = [];

  if (
    html.length > MAX_CODE_LENGTH ||
    css.length > MAX_CODE_LENGTH ||
    javascript.length > MAX_CODE_LENGTH
  ) {
    return "HTML, CSS এবং JavaScript-এর প্রতিটি অংশ সর্বোচ্চ ২০,০০০ অক্ষর হতে পারবে।";
  }

  if (/<\s*script\b/i.test(html)) {
    errors.push("HTML অংশে script tag ব্যবহার করা যাবে না।");
  }

  if (/\son[a-z]+\s*=/i.test(html)) {
    errors.push("HTML-এর inline event handler ব্যবহার করা যাবে না।");
  }

  if (/javascript\s*:/i.test(html)) {
    errors.push("HTML-এ javascript: URL ব্যবহার করা যাবে না।");
  }

  if (/\ssrcdoc\s*=/i.test(html)) {
    errors.push("HTML-এ iframe srcdoc ব্যবহার করা যাবে না।");
  }

  if (/<\s*(iframe|object|embed|base)\b/i.test(html)) {
    errors.push("HTML-এ iframe, object, embed অথবা base element ব্যবহার করা যাবে না।");
  }

  if (/@import\b/i.test(css)) {
    errors.push("CSS @import ব্যবহার করা যাবে না।");
  }

  validateCss(css, errors);

  if (javascript.includes("</script")) {
    errors.push("JavaScript-এ অনিরাপদ script closing sequence পাওয়া গেছে।");
  }

  if (javascript.trim()) {
    try {
      new Script(javascript);
    } catch (error) {
      errors.push(
        `JavaScript Syntax Error: ${
          error instanceof Error ? error.message : "Invalid JavaScript"
        }`
      );
    }
  }

  return errors.length
    ? `Description Code Error: ${errors.join(" ")}`
    : null;
}

function parseProductInput(
  body: unknown
):
  | { success: true; data: ProductInput }
  | { success: false; message: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { success: false, message: "Invalid product data." };
  }

  const value = body as Record<string, unknown>;

  const name = text(value.name);
  const slug = text(value.slug).toLowerCase();
  const description =
    typeof value.description === "string" ? value.description : "";
  const shortDescription = text(value.shortDescription);

  const type = text(value.type) || "DIGITAL_PRODUCT";
  const customTypeValue = text(value.customType);
  const customType = customTypeValue || null;
  const packageName = text(value.packageName);
  const publishStatus = text(value.publishStatus) || "draft";

  const categoryId = text(value.categoryId);
  const subcategoryId = text(value.subcategoryId);
  const logoMediaId = text(value.logoMediaId);

  const seoTitle = text(value.seoTitle);
  const seoDescription = text(value.seoDescription);
  const seoKeywords = text(value.seoKeywords);
  const canonicalUrl = text(value.canonicalUrl);

  const websiteUrl = text(value.websiteUrl);
  const accessUrl = text(value.accessUrl);
  const customActionLabel = text(value.customActionLabel);

  const downloadConfig =
    value.downloadConfig &&
    typeof value.downloadConfig === "object" &&
    !Array.isArray(value.downloadConfig)
      ? (value.downloadConfig as Record<string, unknown>)
      : {};

  const downloadMode = text(downloadConfig.mode ?? value.downloadMode);
  const apkUrl = text(downloadConfig.apkUrl ?? value.apkUrl);
  const playStoreUrl = text(
    downloadConfig.playStoreUrl ?? value.playStoreUrl
  );
  const comingSoonMessage = text(
    downloadConfig.comingSoonMessage ?? value.comingSoonMessage
  );

  const fashionGender = text(value.fashionGender);
  const fashionAgeGroup = text(value.fashionAgeGroup);
  const fashionAffiliateUrl = text(value.fashionAffiliateUrl);
  const fashionAvailability = text(value.fashionAvailability);
  const fashionSeason = text(value.fashionSeason);

  const displayOrder = Number(value.displayOrder ?? 0);
  const priority = Number(value.priority ?? 0);

  const currency = (text(value.currency) || "INR").toUpperCase();

  const sellingPriceResult = parsePrice(
    value.sellingPrice,
    "Selling Price"
  );

  if (!sellingPriceResult.success) return sellingPriceResult;

  const originalPriceResult = parsePrice(
    value.originalPrice,
    "Original Price"
  );

  if (!originalPriceResult.success) return originalPriceResult;

  const sellingPrice = sellingPriceResult.value;
  const originalPrice = originalPriceResult.value;

  if (!/^[A-Z]{3}$/.test(currency)) {
    return {
      success: false,
      message: "Currency অবশ্যই ৩ অক্ষরের currency code হতে হবে।",
    };
  }

  if (sellingPrice === null && originalPrice !== null) {
    return {
      success: false,
      message: "Original Price দেওয়ার আগে Selling Price দিতে হবে।",
    };
  }

  if (
    sellingPrice !== null &&
    originalPrice !== null &&
    new Prisma.Decimal(originalPrice).lessThan(
      new Prisma.Decimal(sellingPrice)
    )
  ) {
    return {
      success: false,
      message: "Original Price, Selling Price-এর চেয়ে কম হতে পারবে না।",
    };
  }

  const mediaIds =
    value.mediaIds === undefined
      ? []
      : Array.isArray(value.mediaIds) &&
          value.mediaIds.every((id) => typeof id === "string")
        ? [...new Set(value.mediaIds.map((id) => id.trim()).filter(Boolean))]
        : null;

  if (mediaIds === null || mediaIds.length > 30) {
    return {
      success: false,
      message: "Invalid media gallery selection. Maximum 30 items allowed.",
    };
  }

  if (!name || !validLength(name, 120)) {
    return {
      success: false,
      message: "Product name is required and must be within 120 characters.",
    };
  }

  if (
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
    !validLength(slug, 140)
  ) {
    return {
      success: false,
      message: "Enter a valid unique URL slug.",
    };
  }

  if (
    !validLength(description, MAX_DESCRIPTION_LENGTH) ||
    !validLength(shortDescription, 2000)
  ) {
    return {
      success: false,
      message: "Product description is too long.",
    };
  }

  const descriptionError = validateProductDescription(description);

  if (descriptionError) {
    return { success: false, message: descriptionError };
  }

  if (!PRODUCT_TYPES.includes(type as ProductType)) {
    return { success: false, message: "Invalid product type." };
  }

  if (fashionGender && !["MALE", "FEMALE"].includes(fashionGender)) {
    return {
      success: false,
      message: "Fashion Gender অবশ্যই Male অথবা Female হতে হবে।",
    };
  }

  if (
    fashionAgeGroup &&
    !["CHILD", "TEENAGER", "ADULT", "ELDERLY"].includes(fashionAgeGroup)
  ) {
    return {
      success: false,
      message: "Fashion Age Group সঠিক নয়।",
    };
  }

  if (type === "FASHION") {
    if (!fashionGender || !fashionAgeGroup) {
      return {
        success: false,
        message: "Fashion Product-এর Gender এবং Age Group নির্বাচন করুন।",
      };
    }

    if (
      !fashionAffiliateUrl ||
      !validLength(fashionAffiliateUrl, 2000) ||
      !validHttpUrl(fashionAffiliateUrl)
    ) {
      return {
        success: false,
        message: "Fashion Product-এর সঠিক Affiliate URL দিন।",
      };
    }
  } else if (
    fashionGender ||
    fashionAgeGroup ||
    fashionAffiliateUrl ||
    fashionAvailability ||
    fashionSeason
  ) {
    return {
      success: false,
      message: "Fashion-specific fields শুধু Fashion Product-এর জন্য ব্যবহার করা যাবে।",
    };
  }

  if (
    !validLength(fashionAvailability, 120) ||
    !validLength(fashionSeason, 120)
  ) {
    return {
      success: false,
      message: "Fashion information অনুমোদিত character limit অতিক্রম করেছে।",
    };
  }

  if (
    packageName &&
    (!validLength(packageName, 255) ||
      !/^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/.test(packageName))
  ) {
    return {
      success: false,
      message: "APK Package Name সঠিক format-এ লিখুন। উদাহরণ: com.example.app",
    };
  }

  if (customType !== null) {
    if (!validLength(customType, MAX_CUSTOM_TYPE_LENGTH)) {
      return {
        success: false,
        message: "Custom Type must be within 80 characters.",
      };
    }

    if (
      !CUSTOM_TYPE_ALLOWED_TYPES.includes(
        type as (typeof CUSTOM_TYPE_ALLOWED_TYPES)[number]
      )
    ) {
      return {
        success: false,
        message:
          "Custom Type is available only for Other Tools and Digital Products.",
      };
    }
  }

  if (!PUBLISH_STATUSES.includes(publishStatus as PublishStatus)) {
    return { success: false, message: "Invalid publishing status." };
  }

  if (
    !Number.isInteger(displayOrder) ||
    displayOrder < 0 ||
    displayOrder > 100000 ||
    !Number.isInteger(priority) ||
    priority < 0 ||
    priority > 100000
  ) {
    return {
      success: false,
      message: "Invalid display order or priority.",
    };
  }

  if (
    !validLength(seoTitle, 70) ||
    !validLength(seoDescription, 320) ||
    !validLength(seoKeywords, 500) ||
    !validLength(canonicalUrl, 500)
  ) {
    return {
      success: false,
      message: "SEO information exceeds its character limit.",
    };
  }

  if (!validHttpUrl(canonicalUrl)) {
    return { success: false, message: "Invalid canonical URL." };
  }

  if (
    !validLength(websiteUrl, 2000) ||
    !validLength(accessUrl, 2000)
  ) {
    return {
      success: false,
      message: "Product URL is too long.",
    };
  }

  if (!validHttpUrl(websiteUrl) || !validHttpUrl(accessUrl)) {
    return {
      success: false,
      message: "Product links must be valid HTTP or HTTPS URLs.",
    };
  }

  if (!validLength(customActionLabel, 15)) {
    return {
      success: false,
      message: "Custom Action Button label সর্বোচ্চ ১৫ অক্ষরের হতে পারবে।",
    };
  }

  if (
    customActionLabel &&
    !["WEBSITE", "WEB_APP", "ONLINE_TOOL", "DIGITAL_PRODUCT"].includes(type)
  ) {
    return {
      success: false,
      message: "Custom Action Button শুধু Website, Web App, Online Tools এবং Digital Products-এর জন্য ব্যবহার করা যাবে।",
    };
  }

  if (type === "WEBSITE" && !websiteUrl) {
    return {
      success: false,
      message: "Website URL দিন।",
    };
  }

  if (
    ["WEB_APP", "ONLINE_TOOL", "DIGITAL_PRODUCT"].includes(type) &&
    !accessUrl
  ) {
    return {
      success: false,
      message: "Product Access URL দিন।",
    };
  }

  if (
    downloadMode &&
    !DOWNLOAD_MODES.includes(downloadMode as DownloadMode)
  ) {
    return {
      success: false,
      message: "Invalid download configuration.",
    };
  }

  if (
    !validLength(apkUrl, 2000) ||
    !validLength(playStoreUrl, 2000) ||
    !validLength(comingSoonMessage, 500)
  ) {
    return {
      success: false,
      message: "Download information is too long.",
    };
  }

  if (!validHttpUrl(apkUrl) || !validHttpUrl(playStoreUrl)) {
    return {
      success: false,
      message: "Download links must be valid HTTP or HTTPS URLs.",
    };
  }

  if (
    type === "ANDROID_APK" &&
    (downloadMode === "PLAY_STORE" || Boolean(playStoreUrl))
  ) {
    return {
      success: false,
      message: "APK Application-এর জন্য Play Store configuration ব্যবহার করা যাবে না।",
    };
  }

  if (type === "PLAY_STORE_APP") {
    if (downloadMode === "APK" || Boolean(apkUrl)) {
      return {
        success: false,
        message: "Play Store Application-এর জন্য APK file বা APK URL ব্যবহার করা যাবে না।",
      };
    }

    if (
      publishStatus === "published" &&
      (downloadMode !== "PLAY_STORE" || !playStoreUrl)
    ) {
      return {
        success: false,
        message: "প্রকাশ করার আগে Google Play Store URL দিন এবং Play Store Download Mode নির্বাচন করুন।",
      };
    }

    if (downloadMode === "PLAY_STORE" && !playStoreUrl) {
      return {
        success: false,
        message: "Google Play Store URL দিন।",
      };
    }
  }

  if (
    ["WEBSITE", "WEB_APP", "ONLINE_TOOL", "DIGITAL_PRODUCT"].includes(type) &&
    (downloadMode === "APK" ||
      downloadMode === "PLAY_STORE" ||
      Boolean(apkUrl) ||
      Boolean(playStoreUrl))
  ) {
    return {
      success: false,
      message: "এই Product Department-এর জন্য APK বা Play Store download configuration ব্যবহার করা যাবে না।",
    };
  }

  if (downloadMode === "APK" && !apkUrl && type !== "ANDROID_APK") {
    return {
      success: false,
      message: "APK Download URL দিন।",
    };
  }

  if (downloadMode === "PLAY_STORE" && !playStoreUrl) {
    return {
      success: false,
      message: "Google Play Store URL দিন।",
    };
  }

  return {
    success: true,
    data: {
      name,
      slug,
      description,
      shortDescription,
      type: type as ProductType,
      customType,
      packageName,
      publishStatus: publishStatus as PublishStatus,
      categoryId,
      subcategoryId,
      logoMediaId,
      mediaIds,
      displayOrder,
      priority,
      isFeatured: value.isFeatured === true,
      isVisible: value.isVisible !== false,
      seoTitle,
      seoDescription,
      seoKeywords,
      canonicalUrl,
      websiteUrl,
      accessUrl,
      customActionLabel,
      sellingPrice,
      originalPrice,
      currency,
      downloadMode: downloadMode as DownloadMode | "",
      apkUrl,
      playStoreUrl,
      comingSoonMessage,
      fashionGender: fashionGender as ProductInput["fashionGender"],
      fashionAgeGroup: fashionAgeGroup as ProductInput["fashionAgeGroup"],
      fashionAffiliateUrl,
      fashionAvailability,
      fashionSeason,
    },
  };
}

async function isAdmin(): Promise<boolean> {
  const session = await getAdminSession();
  return session !== null;
}

async function validateSelections(data: ProductInput): Promise<string | null> {
  if (data.type === "FASHION" && !data.categoryId) {
    return "Fashion Product-এর জন্য Fashion Category নির্বাচন করুন।";
  }

  if (data.categoryId) {
    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
      select: { id: true, scope: true },
    });

    if (!category) {
      return "Selected category was not found.";
    }

    const expectedScope =
      data.type === "FASHION" ? "FASHION" : "APPLICATION_PRODUCT";

    if (category.scope !== expectedScope) {
      return data.type === "FASHION"
        ? "Fashion Product-এর জন্য Fashion Category নির্বাচন করুন।"
        : "Application Product-এর জন্য Application Product Category নির্বাচন করুন।";
    }
  }

  if (data.subcategoryId) {
    const subcategory = await prisma.subcategory.findUnique({
      where: { id: data.subcategoryId },
      select: { id: true, categoryId: true },
    });

    if (
      !subcategory ||
      !data.categoryId ||
      subcategory.categoryId !== data.categoryId
    ) {
      return "Selected subcategory does not belong to this category.";
    }
  }

  if (data.logoMediaId || data.mediaIds.length > 0) {
    const selectedIds = [
      ...new Set([
        ...(data.logoMediaId ? [data.logoMediaId] : []),
        ...data.mediaIds,
      ]),
    ];

    const media = await prisma.mediaAsset.findMany({
      where: { id: { in: selectedIds } },
      select: { id: true, mediaType: true },
    });

    if (media.length !== selectedIds.length) {
      return "One or more selected media files were not found.";
    }

    const mediaById = new Map(media.map((item) => [item.id, item]));

    if (data.logoMediaId) {
      const logo = mediaById.get(data.logoMediaId);

      if (!logo || logo.mediaType !== "IMAGE") {
        return "Product logo must be an image file. Please select an image.";
      }
    }

    for (const mediaId of data.mediaIds) {
      const item = mediaById.get(mediaId);

      if (!item || item.mediaType !== "IMAGE") {
        return "Product gallery can contain only image files.";
      }
    }
  }

  return null;
}

async function loadProduct(id: string) {
  return prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      subcategory: true,
      downloadConfig: true,
      mediaItems: {
        include: { media: true },
        orderBy: { displayOrder: "asc" },
      },
      logo: true,
    },
  });
}

function productData(data: ProductInput) {
  return {
    name: data.name,
    slug: data.slug,
    description: data.description || null,
    shortDescription: data.shortDescription || null,
    type: data.type,
    customType: data.customType,
    packageName: data.packageName || null,
    status: data.publishStatus,
    publishStatus: data.publishStatus,
    isFeatured: data.isFeatured,
    isVisible: data.isVisible,
    displayOrder: data.displayOrder,
    priority: data.priority,
    categoryId: data.categoryId || null,
    subcategoryId: data.subcategoryId || null,
    logoMediaId: data.logoMediaId || null,
    seoTitle: data.seoTitle || null,
    seoDescription: data.seoDescription || null,
    seoKeywords: data.seoKeywords || null,
    canonicalUrl: data.canonicalUrl || null,
    websiteUrl: data.websiteUrl || null,
    accessUrl: data.accessUrl || null,
    sellingPrice:
      data.sellingPrice === null
        ? null
        : new Prisma.Decimal(data.sellingPrice),
    originalPrice:
      data.originalPrice === null
        ? null
        : new Prisma.Decimal(data.originalPrice),
    currency: data.currency,
    fashionGender: data.type === "FASHION" ? data.fashionGender || null : null,
    fashionAgeGroup: data.type === "FASHION" ? data.fashionAgeGroup || null : null,
    fashionAffiliateUrl:
      data.type === "FASHION" ? data.fashionAffiliateUrl || null : null,
    fashionAvailability:
      data.type === "FASHION" ? data.fashionAvailability || null : null,
    fashionSeason:
      data.type === "FASHION" ? data.fashionSeason || null : null,
  };
}

function jsonSafe<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, item) =>
      typeof item === "bigint" ? item.toString() : item
    )
  ) as T;
}

function unauthorized() {
  return NextResponse.json(
    { success: false, message: "Unauthorized" },
    { status: 401 }
  );
}

function badRequest(message: string) {
  return NextResponse.json(
    { success: false, message },
    { status: 400 }
  );
}

export async function GET() {
  if (!(await isAdmin())) return unauthorized();

  try {
    const [products, categories, media] = await Promise.all([
      prisma.product.findMany({
        include: {
          category: {
            select: { id: true, name: true, slug: true },
          },
          subcategory: {
            select: { id: true, name: true, slug: true },
          },
          downloadConfig: true,
          mediaItems: {
            include: { media: true },
            orderBy: { displayOrder: "asc" },
          },
          logo: true,
        },
        orderBy: [
          { displayOrder: "asc" },
          { priority: "desc" },
          { createdAt: "desc" },
        ],
      }),
      prisma.category.findMany({
        include: {
          subcategories: {
            orderBy: { displayOrder: "asc" },
          },
        },
        orderBy: [
          { scope: "asc" },
          { displayOrder: "asc" },
          { name: "asc" },
        ],
      }),
      prisma.mediaAsset.findMany({
        where: { mediaType: "IMAGE" },
        orderBy: { createdAt: "desc" },
        take: 200,
        select: {
          id: true,
          name: true,
          fileName: true,
          fileUrl: true,
          mediaType: true,
          mimeType: true,
          altText: true,
          createdAt: true,
        },
      }),
    ]);

    return NextResponse.json(
      jsonSafe({
        success: true,
        products,
        categories,
        media,
      })
    );
  } catch (error) {
    console.error("Admin product list failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not load products and categories.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return unauthorized();

  const bodyResult = await readJsonBody(request);

  if (!bodyResult.success) {
    return badRequest(bodyResult.message);
  }

  const parsed = parseProductInput(bodyResult.data);

  if (!parsed.success) {
    return badRequest(parsed.message);
  }

  const data = parsed.data;

  try {
    const selectionError = await validateSelections(data);

    if (selectionError) return badRequest(selectionError);

    const product = await prisma.product.create({
      data: {
        ...productData(data),
        ...(data.customActionLabel
          ? { configuration: { customActionLabel: data.customActionLabel } }
          : {}),
        publishedAt:
          data.publishStatus === "published" ? new Date() : null,
        ...(data.mediaIds.length > 0
          ? {
              mediaItems: {
                create: data.mediaIds.map((mediaId, index) => ({
                  mediaId,
                  displayOrder: index,
                })),
              },
            }
          : {}),
        ...(data.downloadMode
          ? {
              downloadConfig: {
                create: {
                  mode: data.downloadMode,
                  apkUrl: data.apkUrl || null,
                  playStoreUrl: data.playStoreUrl || null,
                  comingSoonMessage: data.comingSoonMessage || null,
                  isEnabled: true,
                },
              },
            }
          : {}),
      },
    });

    const completeProduct = await loadProduct(product.id);

    return NextResponse.json(
      jsonSafe({
        success: true,
        message: "Product created successfully.",
        product: completeProduct,
      }),
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin product creation failed:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Could not create product. The slug may already exist or the submitted data may be invalid.",
      },
      { status: 409 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdmin())) return unauthorized();

  const bodyResult = await readJsonBody(request);

  if (!bodyResult.success) {
    return badRequest(bodyResult.message);
  }

  const body = bodyResult.data;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return badRequest("Invalid product data.");
  }

  const record = body as Record<string, unknown>;
  const id = text(record.id);

  if (!id) {
    return badRequest("Product ID is required.");
  }

  const parsed = parseProductInput(record);

  if (!parsed.success) {
    return badRequest(parsed.message);
  }

  const data = parsed.data;

  try {
    const existing = await prisma.product.findUnique({
      where: { id },
      select: { id: true, publishedAt: true, configuration: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Product not found." },
        { status: 404 }
      );
    }

    const selectionError = await validateSelections(data);

    if (selectionError) return badRequest(selectionError);

    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          ...productData(data),
          configuration: {
            ...(
              existing.configuration &&
              typeof existing.configuration === "object" &&
              !Array.isArray(existing.configuration)
                ? existing.configuration
                : {}
            ),
            customActionLabel: data.customActionLabel || null,
          },
          publishedAt:
            data.publishStatus === "published"
              ? existing.publishedAt || new Date()
              : null,
        },
      });

      await tx.productMedia.deleteMany({
        where: { productId: id },
      });

      if (data.mediaIds.length > 0) {
        await tx.productMedia.createMany({
          data: data.mediaIds.map((mediaId, index) => ({
            productId: id,
            mediaId,
            displayOrder: index,
          })),
        });
      }

      if (data.downloadMode) {
        await tx.productDownloadConfig.upsert({
          where: { productId: id },
          create: {
            productId: id,
            mode: data.downloadMode,
            apkUrl: data.apkUrl || null,
            playStoreUrl: data.playStoreUrl || null,
            comingSoonMessage: data.comingSoonMessage || null,
            isEnabled: true,
          },
          update: {
            mode: data.downloadMode,
            apkUrl: data.apkUrl || null,
            playStoreUrl: data.playStoreUrl || null,
            comingSoonMessage: data.comingSoonMessage || null,
            isEnabled: true,
          },
        });
      } else {
        await tx.productDownloadConfig.deleteMany({
          where: { productId: id },
        });
      }
    });

    const product = await loadProduct(id);

    return NextResponse.json(
      jsonSafe({
        success: true,
        message: "Product updated successfully.",
        product,
      })
    );
  } catch (error) {
    console.error("Admin product update failed:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Could not update product. The slug may already exist or the submitted data may be invalid.",
      },
      { status: 409 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await isAdmin())) return unauthorized();

  const bodyResult = await readJsonBody(request);

  if (!bodyResult.success) {
    return badRequest(bodyResult.message);
  }

  const body = bodyResult.data;

  const id =
    body && typeof body === "object" && !Array.isArray(body)
      ? text((body as Record<string, unknown>).id)
      : "";

  if (!id) {
    return badRequest("Product ID is required.");
  }

  try {
    const existing = await prisma.product.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Product not found." },
        { status: 404 }
      );
    }

    await prisma.product.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Product deleted successfully.",
      id,
    });
  } catch (error) {
    console.error("Admin product deletion failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not delete this product.",
      },
      { status: 500 }
    );
  }
}
