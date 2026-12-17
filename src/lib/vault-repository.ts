import { dataProvider } from "@nocobase/portal-sdk/data";
import { nocobaseClient } from "@nocobase/portal-sdk/client";

import type { EncryptedRecord, RecordId } from "./vault-types";

const PAGE_SIZE = 200;

export async function listEncryptedRecords(
  resource: "pass_folders" | "pass_credentials"
): Promise<EncryptedRecord[]> {
  const records: EncryptedRecord[] = [];
  let page = 1;
  let total = Number.POSITIVE_INFINITY;

  while (records.length < total) {
    const result = await dataProvider.getList<EncryptedRecord>({
      resource,
      pagination: { currentPage: page, pageSize: PAGE_SIZE },
      sorters: [{ field: "updatedAt", order: "desc" }],
      meta:
        resource === "pass_credentials" ? { appends: ["folder"] } : undefined,
    });

    records.push(...result.data);
    total = result.total;
    if (result.data.length === 0) break;
    page += 1;
  }

  return records;
}

export async function createEncryptedRecord(
  resource: "pass_folders" | "pass_credentials",
  values: Omit<EncryptedRecord, "id" | "createdAt" | "updatedAt" | "folder">
): Promise<EncryptedRecord> {
  const result = await dataProvider.create<EncryptedRecord>({
    resource,
    variables: values,
  });
  return result.data;
}

export async function updateEncryptedRecord(
  resource: "pass_folders" | "pass_credentials",
  id: RecordId,
  values: Omit<EncryptedRecord, "id" | "createdAt" | "updatedAt" | "folder">
): Promise<EncryptedRecord> {
  const result = await dataProvider.update<EncryptedRecord>({
    resource,
    id,
    variables: values,
  });
  return result.data;
}

export async function deleteEncryptedRecord(
  resource: "pass_folders" | "pass_credentials",
  id: RecordId
): Promise<void> {
  await dataProvider.deleteOne({ resource, id });
}

export async function setCredentialFolder(
  credentialId: RecordId,
  folderId: RecordId
): Promise<void> {
  await nocobaseClient.request(
    `pass_credentials/${encodeURIComponent(String(credentialId))}/folder:set`,
    { method: "POST", query: { tk: folderId } }
  );
}

export async function removeCredentialFolder(
  credentialId: RecordId
): Promise<void> {
  await nocobaseClient.request(
    `pass_credentials/${encodeURIComponent(String(credentialId))}/folder:remove`,
    { method: "POST" }
  );
}
