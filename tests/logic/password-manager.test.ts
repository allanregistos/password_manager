import { webcrypto } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createSalt,
  decryptVaultValue,
  deriveVaultKey,
  encryptVaultValue,
} from "../../src/lib/vault-crypto";
import { generatePassword } from "../../src/lib/password-generator";
import {
  findDuplicateCredential,
  normalizeWebsite,
} from "../../src/lib/vault-validation";
import { buildVaultCsv } from "../../src/lib/vault-export";

afterEach(() => vi.unstubAllGlobals());

describe("password manager cryptography", () => {
  it("encrypts credential data and binds it to its owner and record", async () => {
    vi.stubGlobal("crypto", webcrypto);
    const salt = createSalt();
    const key = await deriveVaultKey("a strong example passphrase", salt, 100_000);
    const secret = {
      title: "Internal admin",
      username: "operator",
      password: "never-plaintext",
    };
    const envelope = await encryptVaultValue(secret, key, {
      salt,
      iterations: 100_000,
      userId: "user-1",
      purpose: "credential",
    });

    expect(JSON.stringify(envelope)).not.toContain(secret.password);
    await expect(
      decryptVaultValue(envelope, key, {
        userId: "user-1",
        purpose: "credential",
      })
    ).resolves.toEqual(secret);
    await expect(
      decryptVaultValue(envelope, key, {
        userId: "user-2",
        purpose: "credential",
      })
    ).rejects.toThrow();
  });
});

describe("secure password generation", () => {
  it("includes each selected character class and omits ambiguous characters", () => {
    vi.stubGlobal("crypto", webcrypto);
    const password = generatePassword({
      length: 32,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: true,
    });

    expect(password).toHaveLength(32);
    expect(password).toMatch(/[A-HJ-NP-Z]/);
    expect(password).toMatch(/[a-km-np-z]/);
    expect(password).toMatch(/[2-9]/);
    expect(password).toMatch(/[!@#$%^&*()\-_=+\[\]{};:,.?/]/);
    expect(password).not.toMatch(/[Il1O0]/);
  });

  it("rejects an empty character policy", () => {
    vi.stubGlobal("crypto", webcrypto);
    expect(() =>
      generatePassword({
        length: 20,
        uppercase: false,
        lowercase: false,
        numbers: false,
        symbols: false,
        excludeAmbiguous: false,
      })
    ).toThrow("Select at least one character type.");
  });
});

describe("credential validation", () => {
  it("normalizes equivalent website identities", () => {
    expect(normalizeWebsite(" https://www.Example.com/ "))
      .toBe("https://example.com");
  });

  it("detects a duplicate website and username pair", () => {
    const duplicate = findDuplicateCredential(
      {
        title: "New title",
        website: "https://example.com/",
        username: "USER@example.com",
        password: "secret",
        category: "",
        notes: "",
        tags: [],
        favorite: false,
      },
      [
        {
          id: "1",
          title: "Existing",
          website: "https://www.example.com",
          username: " user@example.com ",
          password: "existing",
          category: "",
          notes: "",
          tags: [],
          favorite: false,
        },
      ]
    );

    expect(duplicate?.id).toBe("1");
  });

  it("does not treat the current edited record as a duplicate", () => {
    expect(
      findDuplicateCredential(
        {
          title: "Existing",
          website: "https://example.com",
          username: "user",
          password: "secret",
          category: "",
          notes: "",
          tags: [],
          favorite: false,
        },
        [
          {
            id: "1",
            title: "Existing",
            website: "https://example.com",
            username: "user",
            password: "secret",
            category: "",
            notes: "",
            tags: [],
            favorite: false,
          },
        ],
        "1"
      )
    ).toBeUndefined();
  });
});

describe("vault export", () => {
  it("exports decrypted credential fields and escapes CSV content", () => {
    const csv = buildVaultCsv(
      [
        {
          id: "1",
          title: 'Account "primary"',
          website: "https://example.com",
          username: "user@example.com",
          password: "secret",
          category: "",
          folderId: "2",
          notes: "Line 1\nLine 2",
          tags: ["work", "admin"],
          favorite: true,
        },
      ],
      [{ id: "2", name: "Work" }]
    );

    expect(csv).toContain('"Account ""primary"""');
    expect(csv).toContain('"Line 1\nLine 2"');
    expect(csv).toContain("Work");
    expect(csv).toContain("secret");
  });
});
