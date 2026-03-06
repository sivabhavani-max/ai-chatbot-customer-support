import { NextResponse } from "next/server";
import { getProvider } from "@/lib/ai-provider";

export async function GET() {
  try {
    const provider = getProvider();
    return NextResponse.json({ provider });
  } catch {
    return NextResponse.json({ provider: "none" });
  }
}
