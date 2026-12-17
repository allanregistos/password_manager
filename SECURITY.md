# Password Manager security model

## Encryption and key management

- Credential fields, folder names, categories, tags, favorites, and notes are
  serialized in the browser and encrypted with AES-256-GCM (128-bit
  authentication tag).
- A non-extractable AES-256 key is derived in the browser from the user's
  master passphrase using PBKDF2-HMAC-SHA-256 with 600,000 iterations and a
  random 16-byte vault salt.
- Every record uses a fresh random 12-byte GCM nonce. Authenticated additional
  data binds ciphertext to the NocoBase user ID, record purpose, and random
  record key, preventing ciphertext from being moved between users or record
  types without detection.
- The server stores ciphertext and the non-secret metadata required for
  decryption: record key, crypto version, salt, KDF iteration count, nonce,
  and ciphertext. It does not receive the master passphrase or derived key.
- The key and decrypted records are held in application memory only. Locking
  the vault clears the app's key and decrypted state; the vault also locks
  after 10 minutes without user activity.
- Password generation uses `crypto.getRandomValues` and rejection sampling to
  avoid modulo bias.

## Access controls and trust boundary

- NocoBase authentication is required. The `member` role is configured for
  owner-only create, view, update, and delete access to both vault collections.
- Server-side NocoBase ACL is authoritative; hiding a UI control is not treated
  as data security.
- This is a personal vault model: entries are not shared between employees.
  Administrators can manage NocoBase access and see stored ciphertext and
  metadata, but cannot decrypt the vault without its master passphrase.
- Browser-based encryption does not protect against a compromised browser,
  malicious extension, cross-site scripting, or trusted application code
  altered by an administrator. Use HTTPS in deployment and protect the
  NocoBase instance, Portal source, and user endpoints accordingly.
- Revealed values exist in browser memory and copied values remain subject to
  the operating system clipboard's behavior.

## Recovery and operational limitations

- The master passphrase is never stored, backed up, or recoverable by an
  administrator. Losing it makes the corresponding encrypted vault
  unrecoverable. Users must keep their passphrase in a separate, approved
  secure location.
- There is no shared-vault workflow, server-side key escrow, passphrase
  rotation, or recovery mechanism in this initial version.
- Backups of the NocoBase database contain encrypted vault contents but do not
  contain the key required to decrypt them.
- Do not insert plaintext credentials directly into NocoBase or seed example
  credentials. The app starts empty so each user can initialize their own
  vault.
- The running NocoBase instance is an alpha release. Complete operational,
  backup/restore, browser-security, and access-control validation before
  relying on it for company-wide production secrets.
