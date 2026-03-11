import { generateKeyPairSync } from "crypto";
import JSEncrypt from "jsencrypt";

/**
 * Generate an RSA keypair for Discourse User API Key encryption.
 */
export function generateRSAKeyPair(): {
  publicKeyPem: string;
  privateKeyPem: string;
} {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });

  return { publicKeyPem: publicKey, privateKeyPem: privateKey };
}

/**
 * Decrypt a base64-encoded payload encrypted by Discourse with our RSA public key.
 * Uses jsencrypt (PKCS#1 v1.5) to avoid Node.js 18+ deprecation of RSA_PKCS1_PADDING.
 */
export function decryptPayload(
  encryptedBase64: string,
  privateKeyPem: string
): string {
  const normalized = encryptedBase64.replace(/\s+/g, "");

  const decrypt = new JSEncrypt();
  decrypt.setPrivateKey(privateKeyPem);
  const decrypted = decrypt.decrypt(normalized);

  if (!decrypted) {
    throw new Error("Decryption failed");
  }

  const data = JSON.parse(decrypted);
  if (typeof data.key !== "string" || !data.key.trim()) {
    throw new Error("Decrypted payload missing key");
  }

  return data.key.trim();
}
