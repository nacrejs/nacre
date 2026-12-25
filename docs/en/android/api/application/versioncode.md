---
type: reference
native: "android.content.pm.PackageInfo#getLongVersionCode"
---

# `Application`: `versionCode` property

The read-only **`versionCode`** property is the app's version code: a positive integer that increases with every new release. The system and app stores use it to decide which version is newer; users generally don't see it.

## Value

An integer.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It comes from `versionCode` in the project's `nacre.config.json`, in the range 1 to 2100000000. When it isn't set, the project the CLI generates uses `1`.
- It doesn't change while the app runs, so there is no change event.
- It can be read even when there is no activity at all.

## Examples

```js
const seen = application.storage.get('lastVersionCode');
if (typeof seen === 'number' && seen < application.versionCode) {
  console.log('Just upgraded');
}
application.storage.set('lastVersionCode', application.versionCode);
```

**Result**: The first time the app starts after an upgrade, the console prints `Just upgraded`; it doesn't print it afterward.

## Corresponding Android API

`PackageManager.getPackageInfo(packageName, 0).getLongVersionCode()`.

## See also

- [`versionName`](versionname.md): the version name shown to users
- [`storage`](storage.md): local storage
- [Configure the app](../../guides/project-config.md)
