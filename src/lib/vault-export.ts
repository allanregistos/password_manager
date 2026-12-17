import type { VaultCredential, VaultFolder } from "./vault-types";

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function buildVaultCsv(
  credentials: VaultCredential[],
  folders: VaultFolder[]
): string {
  const folderNames = new Map(
    folders.map((folder) => [String(folder.id), folder.name])
  );
  const rows = [
    [
      "Title",
      "Website",
      "Username",
      "Password",
      "Category",
      "Folder",
      "Tags",
      "Notes",
      "Favorite",
    ],
    ...credentials.map((credential) => [
      credential.title,
      credential.website,
      credential.username,
      credential.password,
      credential.category,
      credential.folderId === null
        ? ""
        : (folderNames.get(String(credential.folderId)) ?? ""),
      credential.tags.join("; "),
      credential.notes,
      credential.favorite ? "true" : "false",
    ]),
  ];

  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
