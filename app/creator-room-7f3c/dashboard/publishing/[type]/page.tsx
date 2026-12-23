
import { notFound, redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminShell } from "../../../admin-shell";
import PublishingForm from "./publishing-form";
import ApkPublishingForm from "./apk-publishing-form";
import PlayStorePublishingForm from "./play-store-publishing-form";
import OnlineToolsPublishingForm from "./online-tools-publishing-form";
import DigitalProductsPublishingForm from "./digital-products-publishing-form";

export const dynamic = "force-dynamic";

const PUBLISHING_TYPES = {
  fashion: {
    title: "Fashion",
    type: "FASHION",
    description: "Create and publish fashion products.",
  },
  "apk-application": {
    title: "APK Application",
    type: "ANDROID_APK",
    description: "Create an Android application product.",
  },
  website: {
    title: "Website",
    type: "WEBSITE",
    description: "Publish a website.",
  },
  "play-store-app": {
    title: "Play Store App",
    type: "PLAY_STORE_APP",
    description: "Publish a Google Play Store application.",
  },
  "online-tools": {
    title: "Online Tools",
    type: "ONLINE_TOOL",
    description: "Publish an online tool.",
  },
  "digital-products": {
    title: "Digital Products",
    type: "DIGITAL_PRODUCT",
    description: "Publish a digital product.",
  },
} as const;

type PublishingSlug = keyof typeof PUBLISHING_TYPES;

export default async function PublishingPage({
  params,
  searchParams,
}: {
  params: Promise<{ type: string }>;
  searchParams?: Promise<{ productId?: string }>;
}) {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }

  const { type } = await params;
  const query = searchParams ? await searchParams : {};
  const productId =
    typeof query.productId === "string"
      ? query.productId.trim()
      : undefined;

  if (!(type in PUBLISHING_TYPES)) {
    notFound();
  }

  const config =
    PUBLISHING_TYPES[type as PublishingSlug];

  return (
    <AdminShell
      activeGroup="home"
      title="Publishing"
      description="Dimension Nexus Admin Control Center."
    >
      {type === "apk-application" ? (
        <ApkPublishingForm />
      ) : type === "play-store-app" ? (
        <PlayStorePublishingForm />
      ) : type === "online-tools" ? (
        <OnlineToolsPublishingForm />
      ) : type === "digital-products" ? (
        <DigitalProductsPublishingForm />
      ) : (
        <PublishingForm
          title={config.title}
          productType={config.type}
          description={config.description}
          productId={type === "fashion" ? productId : undefined}
        />
      )}
    </AdminShell>
  );
}
