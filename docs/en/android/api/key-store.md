---
type: reference
native: java.security.KeyStore
status: partial
---

# `KeyStore`

**`KeyStore`** exposes Android's hardware-backed `AndroidKeyStore`: generating, querying, and deleting non-exportable AES-GCM symmetric keys protected in secure hardware when the device provides TEE, and using those keys for authenticated encryption and decryption.

An app has one `KeyStore`, available on [`application.keyStore`](application.md). It does not depend on an activity and can be used at the top level of `main.js`; every operation runs on a background thread and returns a `Promise`.

`KeyStore` itself does not store key-value pairs: the encrypted `iv` and ciphertext can be saved in [`application.storage`](shared-preferences.md) or [`application.fileSystem`](file-system.md), while the key stays inside `AndroidKeyStore` and never hits disk.

## Constructor

Cannot be constructed with `new`: `new KeyStore()` throws a `TypeError`. Obtain the singleton from [`application.keyStore`](application.md).

## Instance methods

All argument checks and runtime errors reject the returned `Promise` rather than throwing synchronously. Calling any method on a non-`KeyStore` receiver rejects with a `TypeError`.

### `generateKey(alias, options?)`

Generates a non-exportable AES-GCM key in `AndroidKeyStore` using default hardware support (neither StrongBox nor biometric/screen-lock authentication is required). Returns `Promise<void>`.

- `alias`: non-empty string; missing, non-string, or empty rejects with `TypeError`.
- `options.keySize`: `128`, `192`, or `256` (default `256`). Non-numbers reject with `TypeError`; other numbers reject with `RangeError`.
- `options.overwrite`: whether to replace an existing key with the same alias (default `false`). Non-booleans reject with `TypeError`.
- **Errors**: rejects with a [`DOMException`](dom-exception.md) (`name: 'InvalidModificationError'`) when `alias` already exists and `overwrite` is not `true`.

### `hasKey(alias)`

Returns `Promise<boolean>` indicating whether a secret key exists under `alias`. Invalid `alias` rejects with `TypeError`.

### `deleteKey(alias)`

Deletes the key under `alias` and returns `Promise<void>`. Succeeds even when `alias` does not exist. Invalid `alias` rejects with `TypeError`.

### `aliases()`

Returns `Promise<string[]>` containing all key aliases stored by this app in `AndroidKeyStore`.

### `getKeyInfo(alias)`

Reads the key's read-only metadata from Android's `KeyInfo`, returning a frozen object or `null` when `alias` does not exist.

| Property | Type | Description |
| --- | --- | --- |
| `keySize` | `number` | Key size in bits, such as `256` |
| `isInsideSecureHardware` | `boolean` | Whether the key resides inside secure hardware (such as TEE) |
| `securityLevel` | `'software' \| 'trustedEnvironment' \| 'strongBox' \| 'unknownSecure' \| 'unknown' \| null` | Reported security level on Android 12 and later; `null` on Android 11 |

### `encrypt(alias, data, options?)`

Encrypts `data` with `AES/GCM/NoPadding` using a system-generated 12-byte random IV and returns `Promise<{ iv: Uint8Array; ciphertext: Uint8Array }>` (frozen object; `iv` and `ciphertext` own separate `ArrayBuffer`s, and `ciphertext` ends with the 16-byte GCM authentication tag).

- `data`: an `ArrayBuffer` or `ArrayBufferView` (such as `Uint8Array` or `DataView`; subviews and 0-byte inputs are supported). Anything else rejects with `TypeError`.
- `options.aad`: optional Additional Authenticated Data (`ArrayBuffer` or `ArrayBufferView`); invalid values reject with `TypeError`.
- **Errors**: rejects with `DOMException` (`name: 'NotFoundError'`) if `alias` does not exist, or `'OperationError'` (with the underlying `Error` as `cause`) if system encryption fails.

### `decrypt(alias, ciphertext, options)`

Verifies the GCM authentication tag and decrypts `ciphertext`, returning `Promise<Uint8Array>`.

- `ciphertext`: an `ArrayBuffer` or `ArrayBufferView`.
- `options.iv`: required 12-byte `ArrayBuffer` or `ArrayBufferView`; missing or non-buffer rejects with `TypeError`, any length other than 12 bytes rejects with `RangeError`.
- `options.aad`: optional, must match the AAD passed to `encrypt()`.
- **Errors**: rejects with `DOMException` (`name: 'NotFoundError'`) if `alias` does not exist; rejects with `'OperationError'` if `ciphertext` is shorter than 16 bytes, if the ciphertext, IV, or AAD was tampered with, or if decrypted under the wrong key.

## Lifecycle and backup notes

Keys in `AndroidKeyStore` are tied to the local device and current app installation and are **not** migrated across devices or reinstalls by Android Auto Backup. If system backup restores old ciphertext into [`application.storage`](shared-preferences.md) after a reinstall while the local key is gone, `decrypt()` rejects with `NotFoundError`; catch that case and clear the stale entry to prompt a fresh sign-in.

## Not provided

- StrongBox-only enforcement and biometric or device-credential user authentication bindings (`setUserAuthenticationRequired`).
- Asymmetric key pairs (RSA / EC), signing, or public key export.

## Example: encrypting tokens with `application.storage`

```js
const KEY_ALIAS = 'auth.token.aes';
const STORAGE_KEY = 'encryptedToken';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromBase64(text) {
  const bin = atob(text);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function saveToken(tokenObj) {
  const ks = application.keyStore;
  if (!(await ks.hasKey(KEY_ALIAS))) {
    await ks.generateKey(KEY_ALIAS);
  }
  const { iv, ciphertext } = await ks.encrypt(KEY_ALIAS, encoder.encode(JSON.stringify(tokenObj)));
  application.storage.set(STORAGE_KEY, {
    iv: toBase64(iv),
    ciphertext: toBase64(ciphertext),
  });
}

async function loadToken() {
  const saved = application.storage.get(STORAGE_KEY);
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
  if (typeof saved.iv !== 'string' || typeof saved.ciphertext !== 'string') return null;

  try {
    const plain = await application.keyStore.decrypt(KEY_ALIAS, fromBase64(saved.ciphertext), {
      iv: fromBase64(saved.iv),
    });
    return JSON.parse(decoder.decode(plain));
  } catch (err) {
    // Uninstalled / restored without the hardware key: clear stale ciphertext and ask to sign in again
    application.storage.remove(STORAGE_KEY);
    return null;
  }
}
```
