import { NextRequest, NextResponse } from "next/server";
import { DISCOURSE_BASE_URL } from "@/constants/discourse";
import { decryptPayload } from "@/lib/api/discourse/crypto";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const encryptedPayload = body.payload;

  if (!encryptedPayload || typeof encryptedPayload !== "string") {
    return NextResponse.json(
      { error: "Missing or invalid payload" },
      { status: 400 }
    );
  }

  const privateKeyPem = request.cookies.get("discourse_pk")?.value;
  if (!privateKeyPem) {
    return NextResponse.json(
      { error: "Session expired. Please restart the linking flow." },
      { status: 400 }
    );
  }

  let userApiKey: string;
  try {
    userApiKey = decryptPayload(encryptedPayload, privateKeyPem);
  } catch {
    return NextResponse.json(
      { error: "Failed to decrypt payload. Please try again." },
      { status: 400 }
    );
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    const discourseResponse = await fetch(
      `${DISCOURSE_BASE_URL}/session/current.json`,
      {
        headers: { "User-Api-Key": userApiKey },
        signal: controller.signal,
      }
    );
    clearTimeout(timeout);

    if (!discourseResponse.ok) {
      return NextResponse.json(
        { error: "Invalid Discourse API key or Discourse is unreachable" },
        { status: discourseResponse.status }
      );
    }

    const data = await discourseResponse.json();
    const username = data?.current_user?.username;

    if (!username) {
      return NextResponse.json(
        { error: "Could not determine Discourse username from API key" },
        { status: 422 }
      );
    }

    // Clear the private key cookie
    const response = NextResponse.json({ username });
    response.cookies.delete("discourse_pk");
    return response;
  } catch {
    return NextResponse.json(
      { error: "Failed to verify Discourse API key" },
      { status: 502 }
    );
  }
}
