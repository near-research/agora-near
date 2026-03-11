import { NextRequest, NextResponse } from "next/server";
import { generateRSAKeyPair } from "@/lib/api/discourse/crypto";
import { buildDiscourseAuthUrl, generateNonce } from "@/utils/discourse";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin") || request.nextUrl.origin;

  const { publicKeyPem, privateKeyPem } = generateRSAKeyPair();
  const nonce = generateNonce();
  const authUrl = buildDiscourseAuthUrl(nonce, publicKeyPem, origin);

  const response = NextResponse.json({ authUrl, nonce });

  // Store private key in an HTTP-only cookie for the verify step.
  // The key is ~1700 bytes PEM, well within the 4096-byte cookie limit.
  response.cookies.set("discourse_pk", privateKeyPem, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 600, // 10 minutes
    path: "/api/discourse",
  });

  return response;
}
