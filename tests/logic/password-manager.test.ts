import { webcrypto } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createSalt,
  decryptVaultValue,
  deriveVaultKey,
  encryptVaultValue,
} from "../../src/lib/vault-crypto";
import { generatePassword } from "../../src/lib/password-generator";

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
