---
type: reference
native: "android.os.Build#getBackportedFixStatus"
---

# `Build.getBackportedFixStatus()` static method

The **`Build.getBackportedFixStatus()`** static method returns whether a known issue is fixed in the system on this phone. A maker can backport the fix for an issue to an older system version, so the version number alone doesn't tell you whether it is fixed; ask this method.

It is available from the second quarterly update (QPR2) of Android 16 ([`Build.VERSION.SDK_INT_FULL`](version.md) is 3600001). On older systems `Build` doesn't have this method: `typeof Build.getBackportedFixStatus` is `'undefined'`.

## Syntax

```
Build.getBackportedFixStatus(id)
```

### Parameters

**`id`**

The number of the known issue, an integer. It is converted with `Number()` and then truncated toward zero.

### Return value

A string:

| Value | Meaning |
| --- | --- |
| `'fixed'` | The issue is fixed on this phone |
| `'notApplicable'` | The issue doesn't apply to this phone |
| `'notFixed'` | The issue isn't fixed on this phone |
| `'unknown'` | This phone doesn't know this issue |

### Exceptions

**`TypeError`**

- No argument: `getBackportedFixStatus: 1 argument required, but only 0 present`
- `id` doesn't convert to a finite number: `getBackportedFixStatus: id: expected a finite number, got "x"`

## Examples

```js
const issueId = 12345; // the number of the known issue
const status = Build.getBackportedFixStatus?.(issueId) ?? 'unknown';
console.log(status === 'fixed' || status === 'notApplicable' ? 'No workaround needed' : 'Work around this issue');
```

**Result**: When the system has fixed this issue, or the issue doesn't apply to this phone, it prints `No workaround needed`; when it isn't fixed, isn't known, or the system is too old to have this method, it prints `Work around this issue`.

## Corresponding Android API

`Build.getBackportedFixStatus(long id)`. Java returns the integers `BACKPORTED_FIX_STATUS_FIXED`, `BACKPORTED_FIX_STATUS_NOT_APPLICABLE`, `BACKPORTED_FIX_STATUS_NOT_FIXED` and `BACKPORTED_FIX_STATUS_UNKNOWN`; here they are strings with the prefix removed and the first letter lowercased.

## See also

- [`Build.VERSION`](version.md): the system version
- [`Build`](../build.md)
