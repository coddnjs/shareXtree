import { NextResponse } from "next/server";
import { getTreePayload } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const payload = await getTreePayload();
    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("Failed to fetch tree payload", error);
    return NextResponse.json(
      { error: "트리 데이터를 불러오지 못했습니다" },
      { status: 500 }
    );
  }
}
