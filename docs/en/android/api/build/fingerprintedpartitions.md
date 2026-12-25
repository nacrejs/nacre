---
type: reference
native: "android.os.Build#getFingerprintedPartitions"
---

# `Build.fingerprintedPartitions` static property

The **`Build.fingerprintedPartitions`** static property lists the partitions on the phone that have their own fingerprint. A partition is a section of the phone's storage that holds a part of the system: the `system` partition holds Android itself, and the `vendor` partition holds the maker's drivers. Partitions can be updated separately, so each has its own fingerprint and build time.

## Value

A frozen array; each item is a frozen object:

| Field | Type | Meaning |
| --- | --- | --- |
| `name` | String | The name of the partition, such as `'system'`, `'vendor'`, `'odm'` or `'bootimage'` |
| `fingerprint` | String | The fingerprint of this partition, which uniquely identifies its build |
| `buildTimeMillis` | Integer | When this partition was built, in milliseconds since January 1, 1970 (UTC) |

- Readable: yes. Each read returns the same array.
- Writable: no. Assigning to it throws `TypeError`; the array and each item are frozen.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It includes the `system` partition.

## Examples

```js
for (const p of Build.fingerprintedPartitions) {
  console.log(p.name, new Date(p.buildTimeMillis).toISOString());
}
```

**Result**: One line per partition: its name and when it was built.

## Corresponding Android API

`Build.getFingerprintedPartitions()`, a static method in Java that gives a `List<Build.Partition>`; here it is a frozen array. `partition.getName()`, `getFingerprint()` and `getBuildTimeMillis()` are written as `p.name`, `p.fingerprint` and `p.buildTimeMillis`.

## See also

- [`Build.FINGERPRINT`](fingerprint.md): the fingerprint of the whole system
- [`Build`](../build.md)
