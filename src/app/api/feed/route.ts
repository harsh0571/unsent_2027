import { NextRequest, NextResponse } from "next/server";
import { getFeedData } from "@/lib/feed-service";
import { TAGS, type TextTag } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const rawTag = sp.get("tag")?.trim().toLowerCase() ?? "all";
    const rawLimit = sp.get("limit");

    const tag: TextTag | "all" =
      rawTag !== "all" && (TAGS as readonly string[]).includes(rawTag)
        ? (rawTag as TextTag)
        : "all";

    const parsedLimit = rawLimit ? Number.parseInt(rawLimit, 10) : 40;
    const limit = Number.isFinite(parsedLimit)
      ? Math.min(Math.max(parsedLimit, 1), 100)
      : 40;

    const data = await getFeedData({ tag, limit });

    return NextResponse.json(data, {
      headers: {
        "Cache-Control":
          data.source === "archive"
            ? "public, max-age=300, stale-while-revalidate=3600"
            : "no-store",
      },
    });
  } catch (err) {
    console.error("[GET /api/feed] Error:", err);
    return NextResponse.json(
      { error: "Could not load feed right now." },
      { status: 500 }
    );
  }
}
