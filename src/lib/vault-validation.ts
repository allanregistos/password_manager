import type { CredentialPayload, VaultCredential } from "./vault-types";

export function normalizeWebsite(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";

  try {
    const url = new URL(trimmed);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    const pathname = url.pathname.replace(/\/+$/, "");
    return `${url.protocol.toLowerCase()}//${hostname}${pathname}${url.search}`;
  } catch {
    return trimmed.toLowerCase().replace(/\/+$/, "");
  }
}

export function findDuplicateCredential(
  candidate: CredentialPayload,
  credentials: VaultCredential[],
  excludingId?: string | number
): VaultCredential | undefined {
  const website = normalizeWebsite(candidate.website);
  const username = candidate.username.trim().toLowerCase();
  if (!website && !username) return undefined;

  return credentials.find(
    (credential) =>
      String(credential.id) !== String(excludingId ?? "") &&
      normalizeWebsite(credential.website) === website &&
      credential.username.trim().toLowerCase() === username
  );
}
