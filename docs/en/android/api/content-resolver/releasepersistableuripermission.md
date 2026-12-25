---
type: reference
native: "android.content.ContentResolver#releasePersistableUriPermission"
---

# `ContentResolver`: `releasePersistableUriPermission()` method

The **`releasePersistableUriPermission()`** method gives back a grant kept with [`takePersistableUriPermission()`](takepersistableuripermission.md). Once given back, the grant no longer appears in [`persistedUriPermissions`](persisteduripermissions.md).

## Syntax

```
releasePersistableUriPermission(uri)
releasePersistableUriPermission(uri, options)
```

### Parameters

**`uri`**

The address whose grant to give back, a string. It is converted as a string (`String()`) first.

**`options`** <small>optional</small>

An object saying which grants to give back. When it is not passed, or is `null` or `undefined`, its members take their defaults.

**`options.read`** <small>optional</small>

Whether to give back the grant to read, a boolean converted with `Boolean()`. Defaults to `true`.

**`options.write`** <small>optional</small>

Whether to give back the grant to write, a boolean converted with `Boolean()`. Defaults to `false`.

`read` and `write` can't both be `false`.

### Return value

None (`undefined`). It completes on the spot; it doesn't return a `Promise`.

### Exceptions

**`TypeError`**

- No argument passed: `Failed to execute 'releasePersistableUriPermission' on 'ContentResolver': 1 argument required, but only 0 present.`
- `options` is not an object: `Failed to execute 'releasePersistableUriPermission' on 'ContentResolver': options must be an object, got true` (after `got` comes the value passed)
- `read` and `write` are both `false`: `Failed to execute 'releasePersistableUriPermission' on 'ContentResolver': read or write must be true`

**`DOMException`**

- No grant is kept for this address, `NotAllowedError`: `releasePersistableUriPermission: this App may not do this: <address>`. `cause` is an `Error` whose `cause.name` is `'SecurityException'`.
- Another reason, `OperationError`: `releasePersistableUriPermission: the provider refused: <address>`.

## Description

When the user changes their avatar, for example, give back the old address's grant first, then keep the new one.

## Examples

### Give back every kept grant

```js
const resolver = application.contentResolver;
for (const p of resolver.persistedUriPermissions) {
  resolver.releasePersistableUriPermission(p.uri, { read: p.isReadPermission, write: p.isWritePermission });
}
console.log(resolver.persistedUriPermissions.length);
```

**Result**: The console prints `0`.

## Corresponding Android API

`ContentResolver.releasePersistableUriPermission(Uri, int modeFlags)`. Java's `modeFlags` is a combination of `Intent.FLAG_GRANT_READ_URI_PERMISSION` and `Intent.FLAG_GRANT_WRITE_URI_PERMISSION`; here it is `{ read, write }`, and without it only the read grant is given back. The `SecurityException` Java throws corresponds to `NotAllowedError`.

## See also

- [`takePersistableUriPermission()`](takepersistableuripermission.md): keep a grant
- [`persistedUriPermissions`](persisteduripermissions.md): which grants are kept
- [`ContentResolver`](../content-resolver.md)
