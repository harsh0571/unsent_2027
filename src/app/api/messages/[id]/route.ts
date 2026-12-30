import { NextResponse } from "next/server";
import { getTextById } from "@/lib/feed-service";
import { uuidSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid text ID." }, { status: 400 });
  }

  try {
    const text = await getTextById(id);
    if (!text) {
      return NextResponse.json({ error: "Text not found." }, { status: 404 });
    }
    return NextResponse.json({ text });
  } catch (err) {
    console.error("[GET /api/messages/[id]] Error:", err);
    return NextResponse.json(
      { error: "Could not fetch text." },
      { status: 500 }
    );
  }
}
