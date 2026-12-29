---
type: reference
native: java.security.KeyStore
status: partial
---

# `KeyStore`

**`KeyStore`** 暴露 Android 系统的 `AndroidKeyStore` 硬件密钥库：在设备安全区（支持 TEE 时自动由硬件保护）里生成、查询和删除不可导出的 AES-GCM 对称密钥，并使用这些密钥对字节数据做认证加解密。

App 里只有一个 `KeyStore`，从 [`application.keyStore`](application.md) 拿到。它不依赖页面，`main.js` 顶层即可调用；所有操作都在后台线程执行并返回 `Promise`。

`KeyStore` 本身不提供键值存储：加密后的 `iv` 与密文可以放进 [`application.storage`](shared-preferences.md) 或 [`application.fileSystem`](file-system.md)，密钥始终留在系统密钥库里不落盘。

## 构造函数

不能用 `new` 创建：`new KeyStore()` 抛 `TypeError`。唯一的实例从 [`application.keyStore`](application.md) 拿到。

## 实例方法

以下方法参数错误或拒绝情况统一通过被拒绝的 `Promise` 返回（不同步抛出）。在非 `KeyStore` 实例上调用返回拒绝为 `TypeError` 的 `Promise`。

### `generateKey(alias, options?)`

在 `AndroidKeyStore` 里生成一把不可导出的 AES-GCM 对称密钥，默认启用系统硬件支持（不要求 StrongBox，也不绑定生物识别或锁屏认证）。返回 `Promise<void>`。

- `alias`：非空字符串；缺失、不是字符串或为空串时拒绝为 `TypeError`。
- `options.keySize`：`128`、`192` 或 `256`，默认 `256`。非数字拒绝为 `TypeError`，其余数字拒绝为 `RangeError`。
- `options.overwrite`：是否允许覆盖同名旧密钥，默认 `false`。非布尔值拒绝为 `TypeError`。
- **异常**：别名已存在且未传 `overwrite: true` 时，拒绝为 [`DOMException`](dom-exception.md)（`name: 'InvalidModificationError'`）。

### `hasKey(alias)`

查询指定别名下是否存在可用的对称密钥。`alias` 校验失败拒绝为 `TypeError`，兑现为 `boolean`。

### `deleteKey(alias)`

删除指定别名的密钥，返回 `Promise<void>`。别名不存在时同样正常兑现（幂等）。`alias` 校验失败拒绝为 `TypeError`。

### `aliases()`

返回当前 App 在 `AndroidKeyStore` 中的全部密钥别名数组（`Promise<string[]>`）。

### `getKeyInfo(alias)`

读取指定密钥在系统 `KeyInfo` 中的只读信息，返回冻结对象或 `null`（别名不存在时）。

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| `keySize` | `number` | 密钥长度（位），如 `256` |
| `isInsideSecureHardware` | `boolean` | 密钥是否驻留在安全硬件（如 TEE）内 |
| `securityLevel` | `'software' \| 'trustedEnvironment' \| 'strongBox' \| 'unknownSecure' \| 'unknown' \| null` | 系统报告的安全级别；Android 12 起提供，Android 11 上为 `null` |

### `encrypt(alias, data, options?)`

使用 `AES/GCM/NoPadding` 加密 `data` 并自动生成 12 字节随机 IV，返回冻结对象 `Promise<{ iv: Uint8Array; ciphertext: Uint8Array }>`（`iv` 与 `ciphertext` 拥有独立的 `ArrayBuffer`，`ciphertext` 末尾附带 16 字节 GCM 认证标签）。

- `data`：`ArrayBuffer` 或 `ArrayBufferView`（如 `Uint8Array`、`DataView`，支持子视图与 0 字节）；传别的类型拒绝为 `TypeError`。
- `options.aad`：可选的附加认证数据（`ArrayBuffer` 或 `ArrayBufferView`）；传别的类型拒绝为 `TypeError`。
- **异常**：别名不存在拒绝为 `DOMException`（`name: 'NotFoundError'`）；系统加密失败拒绝为 `DOMException`（`name: 'OperationError'`，并在 `cause` 附上底层 `Error`）。

### `decrypt(alias, ciphertext, options)`

校验 GCM 认证标签并解密 `ciphertext`，返回 `Promise<Uint8Array>`。

- `ciphertext`：`ArrayBuffer` 或 `ArrayBufferView`。
- `options.iv`：必填，`12` 字节的 `ArrayBuffer` 或 `ArrayBufferView`；缺失或非字节缓冲拒绝为 `TypeError`，长度不是 12 字节拒绝为 `RangeError`。
- `options.aad`：可选，须与加密时传入的附加认证数据完全一致。
- **异常**：别名不存在拒绝为 `DOMException`（`name: 'NotFoundError'`）；`ciphertext` 长度不足 16 字节、密文/IV/AAD 被篡改、或用错密钥解密时拒绝为 `DOMException`（`name: 'OperationError'`）。

## 生命周期与备份注意

`AndroidKeyStore` 中的密钥绑定当前本机与当前应用安装，**不会**随系统自动云备份（Auto Backup）迁移到新设备或卸载重装后保留。若项目开启了系统备份、导致重装后从 [`application.storage`](shared-preferences.md) 恢复出旧密文而本地密钥已消失，调用 `decrypt()` 会以 `NotFoundError` 拒绝；业务层捕到此错误时按「需要重新生成密钥并重新登录」处理即可。

## 暂不提供

- 不提供强制 StrongBox、不提供生物识别或锁屏认证绑定（`setUserAuthenticationRequired`）。
- 不提供非对称密钥（RSA / EC）生成、签名或公钥导出。

## 示例：配合 `application.storage` 加密保存登录令牌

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
