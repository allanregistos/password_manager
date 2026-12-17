import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { useGetIdentity } from "@refinedev/core";

import {
  createSalt,
  DEFAULT_KDF_ITERATIONS,
  decodeBase64,
  decryptVaultValue,
  deriveVaultKey,
  encryptVaultValue,
  parseKdfIterations,
} from "@/lib/vault-crypto";
import {
  createEncryptedRecord,
  deleteEncryptedRecord,
  listEncryptedRecords,
  updateEncryptedRecord,
} from "@/lib/vault-repository";
import type {
  CredentialPayload,
  EncryptedRecord,
  FolderPayload,
  RecordId,
  VaultCredential,
  VaultFolder,
} from "@/lib/vault-types";

const AUTO_LOCK_MS = 10 * 60 * 1000;

type VaultStatus = "loading" | "setup" | "locked" | "unlocked" | "error";

type VaultContextValue = {
  status: VaultStatus;
  credentials: VaultCredential[];
  folders: VaultFolder[];
  corruptedRecordCount: number;
  error?: "load" | "unlock" | "setup";
  reload(): void;
  unlock(passphrase: string): Promise<void>;
  initialize(passphrase: string): Promise<void>;
  lock(): void;
  saveCredential(
    values: CredentialPayload,
    folderId: RecordId | null,
    id?: RecordId
  ): Promise<void>;
  deleteCredential(id: RecordId): Promise<void>;
  saveFolder(values: FolderPayload, id?: RecordId): Promise<void>;
  deleteFolder(id: RecordId): Promise<void>;
};

const VaultContext = createContext<VaultContextValue | null>(null);

type Identity = { id?: number | string };

function isEnvelope(value: unknown): value is EncryptedRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<EncryptedRecord>;
  return (
    record.id !== undefined &&
    typeof record.record_key === "string" &&
    typeof record.crypto_salt === "string" &&
    typeof record.crypto_nonce === "string" &&
    typeof record.encrypted_payload === "string"
  );
}

function readFolderId(record: EncryptedRecord): RecordId | null {
  return record.folder?.id ?? null;
}

function assertConsistentKdf(records: EncryptedRecord[]) {
  const first = records[0];
  if (!first) throw new Error("Missing encrypted vault metadata.");
  const iterations = parseKdfIterations(first.kdf_iterations);
  const salt = first.crypto_salt;
  if (
    records.some(
      (record) =>
        record.crypto_salt !== salt ||
        Number(record.kdf_iterations) !== iterations
    )
  ) {
    throw new Error("Vault encryption settings are inconsistent.");
  }
  return { iterations, salt: decodeBase64(salt) };
}

export function VaultProvider({ children }: PropsWithChildren) {
  const { data: identity, isLoading: isIdentityLoading } =
    useGetIdentity<Identity>();
  const userId =
    identity?.id === undefined ? undefined : String(identity.id);
  const [status, setStatus] = useState<VaultStatus>("loading");
  const [encryptedFolders, setEncryptedFolders] = useState<EncryptedRecord[]>(
    []
  );
  const [encryptedCredentials, setEncryptedCredentials] = useState<
    EncryptedRecord[]
  >([]);
  const [folders, setFolders] = useState<VaultFolder[]>([]);
  const [credentials, setCredentials] = useState<VaultCredential[]>([]);
  const [key, setKey] = useState<CryptoKey>();
  const [salt, setSalt] = useState<Uint8Array>();
  const [iterations, setIterations] = useState<number>();
  const [unlockedUserId, setUnlockedUserId] = useState<string>();
  const [corruptedRecordCount, setCorruptedRecordCount] = useState(0);
  const [error, setError] = useState<VaultContextValue["error"]>();
  const [reloadKey, setReloadKey] = useState(0);

  const lock = useCallback(() => {
    setKey(undefined);
    setSalt(undefined);
    setIterations(undefined);
    setUnlockedUserId(undefined);
    setFolders([]);
    setCredentials([]);
    setCorruptedRecordCount(0);
    setStatus((current) =>
      current === "setup" || current === "error" ? current : "locked"
    );
  }, []);

  useEffect(() => {
    if (isIdentityLoading) return;
    if (!userId) {
      setEncryptedFolders([]);
      setEncryptedCredentials([]);
      setFolders([]);
      setCredentials([]);
      setKey(undefined);
      setSalt(undefined);
      setIterations(undefined);
      setUnlockedUserId(undefined);
      setStatus("loading");
      return;
    }

    let active = true;
    setStatus("loading");
    setError(undefined);

    void Promise.all([
      listEncryptedRecords("pass_folders"),
      listEncryptedRecords("pass_credentials"),
    ])
      .then(([nextFolders, nextCredentials]) => {
        if (!active) return;
        if (
          !nextFolders.every(isEnvelope) ||
          !nextCredentials.every(isEnvelope)
        ) {
          throw new Error("Unexpected vault record format.");
        }
        setEncryptedFolders(nextFolders);
        setEncryptedCredentials(nextCredentials);
        setStatus(
          nextFolders.length === 0 && nextCredentials.length === 0
            ? "setup"
            : "locked"
        );
      })
      .catch(() => {
        if (!active) return;
        setError("load");
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [isIdentityLoading, reloadKey, userId]);

  useEffect(() => {
    if (unlockedUserId === userId) return;
    setKey(undefined);
    setSalt(undefined);
    setIterations(undefined);
    setUnlockedUserId(undefined);
    setFolders([]);
    setCredentials([]);
    setCorruptedRecordCount(0);
  }, [unlockedUserId, userId]);

  const unlockWithKey = useCallback(
    async (
      nextKey: CryptoKey,
      nextSalt: Uint8Array,
      nextIterations: number,
      foldersToDecrypt: EncryptedRecord[],
      credentialsToDecrypt: EncryptedRecord[]
    ) => {
      if (!userId) throw new Error("The current user is unavailable.");
      const sample = foldersToDecrypt[0] ?? credentialsToDecrypt[0];
      if (!sample) throw new Error("Missing encrypted vault data.");
      await decryptVaultValue(
        sample,
        nextKey,
        {
          userId,
          purpose: foldersToDecrypt[0] ? "folder" : "credential",
        }
      );

      const folderResults = await Promise.allSettled(
        foldersToDecrypt.map(async (record) => ({
          record,
          payload: await decryptVaultValue<FolderPayload>(record, nextKey, {
            userId,
            purpose: "folder",
          }),
        }))
      );
      const credentialResults = await Promise.allSettled(
        credentialsToDecrypt.map(async (record) => ({
          record,
          payload: await decryptVaultValue<CredentialPayload>(record, nextKey, {
            userId,
            purpose: "credential",
          }),
        }))
      );

      const goodFolders = folderResults.flatMap((result) =>
        result.status === "fulfilled" && result.value.payload.name
          ? [
              {
                ...result.value.payload,
                id: result.value.record.id,
                createdAt: result.value.record.createdAt,
                updatedAt: result.value.record.updatedAt,
              },
            ]
          : []
      );
      const goodCredentials = credentialResults.flatMap((result) =>
        result.status === "fulfilled" && result.value.payload.title
          ? [
              {
                ...result.value.payload,
                id: result.value.record.id,
                folderId: readFolderId(result.value.record),
                createdAt: result.value.record.createdAt,
                updatedAt: result.value.record.updatedAt,
              },
            ]
          : []
      );

      setKey(nextKey);
      setSalt(nextSalt);
      setIterations(nextIterations);
      setUnlockedUserId(userId);
      setFolders(goodFolders);
      setCredentials(goodCredentials);
      setCorruptedRecordCount(
        folderResults.filter((result) => result.status === "rejected").length +
          credentialResults.filter((result) => result.status === "rejected")
            .length
      );
      setError(undefined);
      setStatus("unlocked");
    },
    [userId]
  );

  const unlock = useCallback(
    async (passphrase: string) => {
      try {
        const allRecords = [...encryptedFolders, ...encryptedCredentials];
        const metadata = assertConsistentKdf(allRecords);
        const nextKey = await deriveVaultKey(
          passphrase,
          metadata.salt,
          metadata.iterations
        );
        await unlockWithKey(
          nextKey,
          metadata.salt,
          metadata.iterations,
          encryptedFolders,
          encryptedCredentials
        );
      } catch {
        setError("unlock");
        throw new Error("Unable to unlock this vault.");
      }
    },
    [encryptedCredentials, encryptedFolders, unlockWithKey]
  );

  const initialize = useCallback(
    async (passphrase: string) => {
      if (!userId) throw new Error("The current user is unavailable.");
      const nextSalt = createSalt();
      const nextKey = await deriveVaultKey(passphrase, nextSalt);
      const nextIterations = DEFAULT_KDF_ITERATIONS;
      try {
        const envelope = await encryptVaultValue<FolderPayload>(
          { name: "General" },
          nextKey,
          {
            salt: nextSalt,
            iterations: nextIterations,
            userId,
            purpose: "folder",
          }
        );
        const created = await createEncryptedRecord("pass_folders", envelope);
        const folder = {
          id: created.id,
          name: "General",
          createdAt: created.createdAt,
          updatedAt: created.updatedAt,
        };
        setEncryptedFolders([created]);
        setEncryptedCredentials([]);
        setKey(nextKey);
        setSalt(nextSalt);
        setIterations(nextIterations);
        setUnlockedUserId(userId);
        setFolders([folder]);
        setCredentials([]);
        setError(undefined);
        setStatus("unlocked");
      } catch {
        setError("setup");
        throw new Error("Unable to create the encrypted vault.");
      }
    },
    [userId]
  );

  const saveCredential = useCallback(
    async (
      values: CredentialPayload,
      folderId: RecordId | null,
      id?: RecordId
    ) => {
      if (!key || !salt || iterations === undefined || !userId) {
        throw new Error("Unlock the vault before editing credentials.");
      }
      const existing = id
        ? credentials.find((credential) => String(credential.id) === String(id))
        : undefined;
      const originalRow = id
        ? encryptedCredentials.find(
            (record) => String(record.id) === String(id)
          )
        : undefined;
      if (id && (!existing || !originalRow)) {
        throw new Error("Credential is unavailable.");
      }

      const envelope = await encryptVaultValue(values, key, {
        salt,
        iterations,
        userId,
        purpose: "credential",
        recordKey: originalRow?.record_key,
      });
      const saved = id
        ? await updateEncryptedRecord("pass_credentials", id, envelope, folderId)
        : await createEncryptedRecord("pass_credentials", envelope, folderId);
      let resolvedSaved = saved;
      if (saved.id === undefined) {
        const records = await listEncryptedRecords("pass_credentials");
        resolvedSaved =
          records.find((record) => record.record_key === envelope.record_key) ??
          saved;
      }
      if (resolvedSaved.id === undefined) {
        throw new Error("Credential was created but its record identifier was unavailable.");
      }

      const nextRecord: EncryptedRecord = {
        ...resolvedSaved,
        ...envelope,
        folder: folderId === null ? null : { id: folderId },
      };
      setEncryptedCredentials((current) => [
        nextRecord,
        ...current.filter(
          (record) => String(record.id) !== String(resolvedSaved.id)
        ),
      ]);
      setCredentials((current) => [
        {
          ...values,
          id: resolvedSaved.id,
          folderId,
          createdAt: resolvedSaved.createdAt ?? existing?.createdAt,
          updatedAt: resolvedSaved.updatedAt ?? new Date().toISOString(),
        },
        ...current.filter(
          (credential) =>
            String(credential.id) !== String(resolvedSaved.id)
        ),
      ]);
    },
    [
      credentials,
      encryptedCredentials,
      iterations,
      key,
      salt,
      userId,
    ]
  );

  const deleteCredential = useCallback(
    async (id: RecordId) => {
      await deleteEncryptedRecord("pass_credentials", id);
      setEncryptedCredentials((current) =>
        current.filter((record) => String(record.id) !== String(id))
      );
      setCredentials((current) =>
        current.filter((credential) => String(credential.id) !== String(id))
      );
    },
    []
  );

  const saveFolder = useCallback(
    async (values: FolderPayload, id?: RecordId) => {
      if (!key || !salt || iterations === undefined || !userId) {
        throw new Error("Unlock the vault before editing folders.");
      }
      const existing = id
        ? encryptedFolders.find((record) => String(record.id) === String(id))
        : undefined;
      if (id && !existing) throw new Error("Folder is unavailable.");
      const envelope = await encryptVaultValue(values, key, {
        salt,
        iterations,
        userId,
        purpose: "folder",
        recordKey: existing?.record_key,
      });
      const saved = id
        ? await updateEncryptedRecord("pass_folders", id, envelope)
        : await createEncryptedRecord("pass_folders", envelope);
      const nextRecord = { ...saved, ...envelope };
      setEncryptedFolders((current) => [
        nextRecord,
        ...current.filter((record) => String(record.id) !== String(saved.id)),
      ]);
      setFolders((current) => [
        {
          ...values,
          id: saved.id,
          createdAt:
            saved.createdAt ??
            current.find((folder) => String(folder.id) === String(saved.id))
              ?.createdAt,
          updatedAt: saved.updatedAt ?? new Date().toISOString(),
        },
        ...current.filter((folder) => String(folder.id) !== String(saved.id)),
      ]);
    },
    [encryptedFolders, iterations, key, salt, userId]
  );

  const deleteFolder = useCallback(
    async (id: RecordId) => {
      const assigned = credentials.filter(
        (credential) => String(credential.folderId) === String(id)
      );
      for (const credential of assigned) {
        const original = encryptedCredentials.find(
          (record) => String(record.id) === String(credential.id)
        );
        if (!original) {
          throw new Error("Credential is unavailable.");
        }
        const { id: _, createdAt: __, updatedAt: ___, folder: ____, ...values } =
          original;
        await updateEncryptedRecord(
          "pass_credentials",
          credential.id,
          values,
          null
        );
        setCredentials((current) =>
          current.map((item) =>
            String(item.id) === String(credential.id)
              ? { ...item, folderId: null }
              : item
          )
        );
        setEncryptedCredentials((current) =>
          current.map((record) =>
            String(record.id) === String(credential.id)
              ? { ...record, folder: null }
              : record
          )
        );
      }
      await deleteEncryptedRecord("pass_folders", id);
      setEncryptedFolders((current) =>
        current.filter((record) => String(record.id) !== String(id))
      );
      setFolders((current) =>
        current.filter((folder) => String(folder.id) !== String(id))
      );
    },
    [credentials, encryptedCredentials]
  );

  useEffect(() => {
    if (status !== "unlocked") return;
    let timer = window.setTimeout(lock, AUTO_LOCK_MS);
    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(lock, AUTO_LOCK_MS);
    };
    const events = ["pointerdown", "keydown", "touchstart", "mousemove"];
    events.forEach((event) =>
      window.addEventListener(event, resetTimer, { passive: true })
    );
    return () => {
      window.clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, resetTimer));
    };
  }, [lock, status]);

  const reload = useCallback(
    () => setReloadKey((current) => current + 1),
    []
  );

  const value = useMemo<VaultContextValue>(
    () => ({
      status:
        status === "unlocked" && unlockedUserId !== userId
          ? "loading"
          : status,
      credentials: unlockedUserId === userId ? credentials : [],
      folders: unlockedUserId === userId ? folders : [],
      corruptedRecordCount,
      error,
      reload,
      unlock,
      initialize,
      lock,
      saveCredential,
      deleteCredential,
      saveFolder,
      deleteFolder,
    }),
    [
      corruptedRecordCount,
      credentials,
      deleteCredential,
      deleteFolder,
      error,
      folders,
      initialize,
      lock,
      reload,
      saveCredential,
      saveFolder,
      status,
      unlockedUserId,
      userId,
      unlock,
    ]
  );

  return <VaultContext.Provider value={value}>{children}</VaultContext.Provider>;
}

export function useVault() {
  const context = useContext(VaultContext);
  if (!context) throw new Error("useVault must be used within VaultProvider.");
  return context;
}
