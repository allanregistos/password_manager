import type { CryptoEnvelope } from "./vault-crypto";

export type RecordId = number | string;

export type EncryptedRecord = CryptoEnvelope & {
  id: RecordId;
  createdAt?: string;
  updatedAt?: string;
  folder?: { id: RecordId } | null;
};

export type FolderPayload = {
  name: string;
};

export type CredentialPayload = {
  title: string;
  website: string;
  username: string;
  password: string;
  category: string;
  notes: string;
  tags: string[];
  favorite: boolean;
};

export type VaultFolder = FolderPayload & {
  id: RecordId;
  createdAt?: string;
  updatedAt?: string;
};

export type VaultCredential = CredentialPayload & {
  id: RecordId;
  folderId: RecordId | null;
  createdAt?: string;
  updatedAt?: string;
};
