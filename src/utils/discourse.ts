import {
  DISCOURSE_BASE_URL,
  DISCOURSE_CLIENT_ID,
  DISCOURSE_APP_NAME,
} from "@/constants/discourse";

export function generateNonce(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Build the Discourse User API Key authorization URL.
 * @see https://meta.discourse.org/t/user-api-keys-specification/48536
 */
export function buildDiscourseAuthUrl(
  nonce: string,
  publicKeyPem: string,
  callbackOrigin: string
): string {
  const params = new URLSearchParams({
    application_name: DISCOURSE_APP_NAME,
    client_id: DISCOURSE_CLIENT_ID,
    scopes: "read",
    public_key: publicKeyPem,
    auth_redirect: `${callbackOrigin}/discourse/callback`,
    nonce,
  });

  return `${DISCOURSE_BASE_URL}/user-api-key/new?${params.toString()}`;
}
