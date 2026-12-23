/**
 * Encrypts customer credentials (chat webhooks, bot tokens, signing secrets) before they reach D1.
 * Format: enc:v1:<ivBase64>:<ciphertextBase64>, AES-256-GCM with a key derived from SECRETS_ENCRYPTION_KEY.
 * Values without the prefix are legacy plaintext and are returned unchanged.
 */
const PREFIX = "enc:v1:";

interface SecretsEnv {
  SECRETS_ENCRYPTION_KEY?: string;
}

async function getKey(passphrase: string): Promise<CryptoKey> {
  const raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(passphrase));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (value: string) => Uint8Array.from(atob(value), (ch) => ch.charCodeAt(0));

export function isEncrypted(value: string): boolean {
  return value.startsWith(PREFIX);
}

export async function encryptSecret(env: SecretsEnv, value: string): Promise<string> {
  if (!env.SECRETS_ENCRYPTION_KEY) {
    console.error(JSON.stringify({ level: "warn", event: "secrets.key_missing" }));
    return value;
  }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await getKey(env.SECRETS_ENCRYPTION_KEY),
    new TextEncoder().encode(value)
  );
  return `${PREFIX}${toBase64(iv)}:${toBase64(new Uint8Array(cipher))}`;
}

/** Returns null when there is no value or it cannot be decrypted (missing or changed key). */
export async function decryptSecret(
  env: SecretsEnv,
  stored: string | null | undefined
): Promise<string | null> {
  if (!stored) return null;
  if (!isEncrypted(stored)) return stored;
  try {
    if (!env.SECRETS_ENCRYPTION_KEY) throw new Error("SECRETS_ENCRYPTION_KEY is not set");
    const [iv, cipher] = stored.slice(PREFIX.length).split(":");
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64(iv!) },
      await getKey(env.SECRETS_ENCRYPTION_KEY),
      fromBase64(cipher!)
    );
    return new TextDecoder().decode(plain);
  } catch (err) {
    console.error(JSON.stringify({ level: "error", event: "secrets.decrypt_failed", error: String(err) }));
    return null;
  }
}
