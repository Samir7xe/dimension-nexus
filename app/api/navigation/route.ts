
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeNavigationUrl(value: string | null) {
  if (!value) return null;

  const url = value.trim();

  if (
    url.startsWith("/") &&
    !url.startsWith("//") &&
    !/[\s\\]/.test(url)
  ) {
    return url;
  }

  try {
    const parsed = new URL(url);

    if (
      (parsed.protocol === "https:" ||
        parsed.protocol === "http:") &&
      parsed.hostname &&
      !parsed.username &&
      !parsed.password
    ) {
      return parsed.toString();
    }
  } catch {
    // Invalid URLs are not exposed.
  }

  return null;
}

export async function GET() {
  try {
    const menu = await prisma.navigationMenu.findUnique({
      where: {
        location: "main-header",
      },
      select: {
        id: true,
        name: true,
        location: true,
        isActive: true,
        items: {
          where: {
            parentId: null,
            isVisible: true,
          },
          orderBy: [
            { displayOrder: "asc" },
            { createdAt: "asc" },
          ],
          select: {
            id: true,
            label: true,
            url: true,
            target: true,
            displayOrder: true,
            children: {
              where: {
                isVisible: true,
              },
              orderBy: [
                { displayOrder: "asc" },
                { createdAt: "asc" },
              ],
              select: {
                id: true,
                label: true,
                url: true,
                target: true,
                displayOrder: true,
              },
            },
          },
        },
      },
    });

    if (!menu || !menu.isActive) {
      return NextResponse.json(
        {
          success: true,
          menu: null,
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "no-store, max-age=0",
          },
        }
      );
    }

    const items = menu.items.map((item) => ({
      id: item.id,
      label: item.label,
      url: safeNavigationUrl(item.url),
      target:
        item.target === "_blank" ? "_blank" : "_self",
      displayOrder: item.displayOrder,
      children: item.children.map((child) => ({
        id: child.id,
        label: child.label,
        url: safeNavigationUrl(child.url),
        target:
          child.target === "_blank" ? "_blank" : "_self",
        displayOrder: child.displayOrder,
      })),
    }));

    return NextResponse.json(
      {
        success: true,
        menu: {
          id: menu.id,
          name: menu.name,
          location: menu.location,
          items,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Public navigation API failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Navigation could not be loaded.",
        menu: null,
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  }
}
