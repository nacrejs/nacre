---
type: reference
native: "android.content.ContentResolver#releasePersistableUriPermission"
---

# `ContentResolver`：`releasePersistableUriPermission()` 方法

**`releasePersistableUriPermission()`** 方法放掉用 [`takePersistableUriPermission()`](takepersistableuripermission.md) 保留下来的授权。放掉之后，这个授权不再出现在 [`persistedUriPermissions`](persisteduripermissions.md) 里。

## 语法

```
releasePersistableUriPermission(uri)
releasePersistableUriPermission(uri, options)
```

### 参数

**`uri`**

要放掉授权的地址，字符串。先按字符串转换（`String()`）。

**`options`** <small>可选</small>

一个对象，说放掉哪几种授权。不传、传 `null` 或 `undefined` 时，成员都取默认值。

**`options.read`** <small>可选</small>

是否放掉读的授权，布尔值，按 `Boolean()` 转换。默认 `true`。

**`options.write`** <small>可选</small>

是否放掉写的授权，布尔值，按 `Boolean()` 转换。默认 `false`。

`read` 和 `write` 不能都是 `false`。

### 返回值

无（`undefined`）。它当场完成，不返回 `Promise`。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'releasePersistableUriPermission' on 'ContentResolver': 1 argument required, but only 0 present.`
- `options` 不是对象：`Failed to execute 'releasePersistableUriPermission' on 'ContentResolver': options must be an object, got true`（`got` 后面是传进来的值）
- `read` 和 `write` 都是 `false`：`Failed to execute 'releasePersistableUriPermission' on 'ContentResolver': read or write must be true`

**`DOMException`**

- 这个地址上没有保留着的授权，`NotAllowedError`：`releasePersistableUriPermission: this App may not do this: <地址>`。`cause` 是一个 `Error`，`cause.name` 是 `'SecurityException'`。
- 别的原因，`OperationError`：`releasePersistableUriPermission: the provider refused: <地址>`。

## 说明

用户换了头像这类情况，先放掉旧地址的授权，再保留新地址的。

## 示例

### 放掉全部保留的授权

```js
const resolver = application.contentResolver;
for (const p of resolver.persistedUriPermissions) {
  resolver.releasePersistableUriPermission(p.uri, { read: p.isReadPermission, write: p.isWritePermission });
}
console.log(resolver.persistedUriPermissions.length);
```

**结果**：控制台输出 `0`。

## 对应的 Android API

`ContentResolver.releasePersistableUriPermission(Uri, int modeFlags)`。Java 的 `modeFlags` 是 `Intent.FLAG_GRANT_READ_URI_PERMISSION` 和 `Intent.FLAG_GRANT_WRITE_URI_PERMISSION` 的组合，这里是 `{ read, write }`，不传时只放掉读。Java 抛的 `SecurityException` 对应 `NotAllowedError`。

## 参见

- [`takePersistableUriPermission()`](takepersistableuripermission.md)：保留授权
- [`persistedUriPermissions`](persisteduripermissions.md)：保留着哪些授权
- [`ContentResolver`](../content-resolver.md)
