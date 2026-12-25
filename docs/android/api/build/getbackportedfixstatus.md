---
type: reference
native: "android.os.Build#getBackportedFixStatus"
---

# `Build.getBackportedFixStatus()` 静态方法

**`Build.getBackportedFixStatus()`** 静态方法返回一个已知问题在这台手机的系统上修了没有。厂商可以把一个问题的修复补到较老的系统版本上，所以只看版本号不知道它修了没有，要问这个方法。

Android 16 的第二次季度更新（QPR2，[`Build.VERSION.SDK_INT_FULL`](version.md) 是 3600001）起才有。更老的系统上 `Build` 没有这个方法：`typeof Build.getBackportedFixStatus` 是 `'undefined'`。

## 语法

```
Build.getBackportedFixStatus(id)
```

### 参数

**`id`**

已知问题的编号，一个整数。照 `Number()` 转换后向零取整。

### 返回值

一个字符串：

| 值 | 意思 |
| --- | --- |
| `'fixed'` | 这个问题在这台手机上修好了 |
| `'notApplicable'` | 这个问题和这台手机无关 |
| `'notFixed'` | 这个问题在这台手机上没修 |
| `'unknown'` | 这台手机不知道这个问题 |

### 异常

**`TypeError`**

- 没传参数：`getBackportedFixStatus: 1 argument required, but only 0 present`
- `id` 转出来不是有限数：`getBackportedFixStatus: id: expected a finite number, got "x"`

## 示例

```js
const issueId = 12345; // 已知问题的编号
const status = Build.getBackportedFixStatus?.(issueId) ?? 'unknown';
console.log(status === 'fixed' || status === 'notApplicable' ? '不用绕开' : '要绕开这个问题');
```

**结果**：系统里修好了这个问题、或者问题和这台手机无关时输出 `不用绕开`；没修、不知道、系统太老没有这个方法时输出 `要绕开这个问题`。

## 对应的 Android API

`Build.getBackportedFixStatus(long id)`。Java 返回 `BACKPORTED_FIX_STATUS_FIXED`、`BACKPORTED_FIX_STATUS_NOT_APPLICABLE`、`BACKPORTED_FIX_STATUS_NOT_FIXED`、`BACKPORTED_FIX_STATUS_UNKNOWN` 这几个整数，这里是去掉前缀、首字母小写的字符串。

## 参见

- [`Build.VERSION`](version.md)：系统版本
- [`Build`](../build.md)
