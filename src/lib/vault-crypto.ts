const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export const CRYPTO_VERSION = "1";
export const DEFAULT_KDF_ITERATIONS = 600_000;
const MIN_KDF_ITERATIONS = 100_000;
const MAX_KDF_ITERATIONS = 2_000_000;
const SALT_LENGTH = 16;
const NONCE_LENGTH = 12;

export type CryptoEnvelope = {
  record_key: string;
  crypto_version: string;
  crypto_salt: string;
  kdf_iterations: number;
  crypto_nonce: string;
  encrypted_payload: string;
};

export function createSalt(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
}

export function createRecordKey(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();

  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex
    .slice(6, 8)
    .join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}

export function encodeBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(
      ...bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length))
    );
  }
  return btoa(binary);
}

export function decodeBase64(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

export async function deriveVaultKey(
  passphrase: string,
  salt: Uint8Array,
  iterations = DEFAULT_KDF_ITERATIONS
): Promise<CryptoKey> {
  if (!Number.isSafeInteger(iterations) || iterations < MIN_KDF_ITERATIONS || iterations > MAX_KDF_ITERATIONS) {
    throw new Error("Unsupported key derivation settings.");
  }

  const material = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: toArrayBuffer(salt), iterations },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptVaultValue<T>(
  value: T,
  key: CryptoKey,
  metadata: {
    salt: Uint8Array;
    iterations: number;
    userId: string;
    purpose: "credential" | "folder";
    recordKey?: string;
  }
): Promise<CryptoEnvelope> {
  const recordKey = metadata.recordKey ?? createRecordKey();
  const nonce = crypto.getRandomValues(new Uint8Array(NONCE_LENGTH));
  const additionalData = getAdditionalData(
    metadata.userId,
    metadata.purpose,
    recordKey
  );
  const ciphertext = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: toArrayBuffer(nonce),
      additionalData: toArrayBuffer(additionalData),
      tagLength: 128,
    },
    key,
    textEncoder.encode(JSON.stringify(value))
  );

  return {
    record_key: recordKey,
    crypto_version: CRYPTO_VERSION,
    crypto_salt: encodeBase64(metadata.salt),
    kdf_iterations: metadata.iterations,
    crypto_nonce: encodeBase64(nonce),
    encrypted_payload: encodeBase64(new Uint8Array(ciphertext)),
  };
}

export async function decryptVaultValue<T>(
  envelope: CryptoEnvelope,
  key: CryptoKey,
  context: {
    userId: string;
    purpose: "credential" | "folder";
  }
): Promise<T> {
  if (envelope.crypto_version !== CRYPTO_VERSION) {
    throw new Error("Unsupported encrypted record version.");
  }

  const plaintext = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: toArrayBuffer(decodeBase64(envelope.crypto_nonce)),
      additionalData: toArrayBuffer(
        getAdditionalData(
          context.userId,
          context.purpose,
          envelope.record_key
        )
      ),
      tagLength: 128,
    },
    key,
    toArrayBuffer(decodeBase64(envelope.encrypted_payload))
  );

  return JSON.parse(textDecoder.decode(plaintext)) as T;
}

export function parseKdfIterations(value: unknown): number {
  const iterations = Number(value);
  if (
    !Number.isSafeInteger(iterations) ||
    iterations < MIN_KDF_ITERATIONS ||
    iterations > MAX_KDF_ITERATIONS
  ) {
    throw new Error("Unsupported key derivation settings.");
  }
  return iterations;
}

function getAdditionalData(
  userId: string,
  purpose: "credential" | "folder",
  recordKey: string
): Uint8Array {
  return textEncoder.encode(
    `${CRYPTO_VERSION}:${userId}:${purpose}:${recordKey}`
  );
}
