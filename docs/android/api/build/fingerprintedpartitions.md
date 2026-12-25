---
type: reference
native: "android.os.Build#getFingerprintedPartitions"
---

# `Build.fingerprintedPartitions` 静态属性

**`Build.fingerprintedPartitions`** 静态属性列出手机上有自己指纹的那些分区。分区是手机存储里分出来的一块，装着系统的一部分：`system` 分区装 Android 本身，`vendor` 分区装厂商的驱动。各个分区可以分开更新，所以各有各的指纹和编出来的时刻。

## 值

一个冻结的数组，每一项是一个冻结的对象：

| 字段 | 类型 | 意思 |
| --- | --- | --- |
| `name` | 字符串 | 分区的名字，比如 `'system'`、`'vendor'`、`'odm'`、`'bootimage'` |
| `fingerprint` | 字符串 | 这个分区的指纹，唯一标识它的那一版构建 |
| `buildTimeMillis` | 整数 | 这个分区编出来的时刻，单位毫秒，从 1970 年 1 月 1 日（UTC）算起 |

- 可读：是。每次读到同一个数组。
- 可写：否。给它赋值抛 `TypeError`；数组和每一项都是冻结的。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 里面有 `system` 分区。

## 示例

```js
for (const p of Build.fingerprintedPartitions) {
  console.log(p.name, new Date(p.buildTimeMillis).toISOString());
}
```

**结果**：每个分区输出一行：名字和编出来的时刻。

## 对应的 Android API

`Build.getFingerprintedPartitions()`，Java 是一个静态方法，得到 `List<Build.Partition>`；这里是一个冻结的数组。`partition.getName()`、`getFingerprint()`、`getBuildTimeMillis()` 写成 `p.name`、`p.fingerprint`、`p.buildTimeMillis`。

## 参见

- [`Build.FINGERPRINT`](fingerprint.md)：整个系统的指纹
- [`Build`](../build.md)
