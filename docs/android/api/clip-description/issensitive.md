---
type: reference
native: "android.content.ClipDescription#EXTRA_IS_SENSITIVE"
---

# `ClipDescription`：`isSensitive` 属性

**`isSensitive`** 只读属性表示这份内容是不是标成了敏感内容：密码、验证码这类不该显示出来的东西。

## 值

布尔值。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- `true`：标成了敏感内容。从 Android 13 起，放上剪贴板时系统弹出的「已复制」预览里不显示它的内容。
- `false`：没有标。默认是这个。
- 用 [`new ClipData()`](../clip-data/constructor.md) 建的：是构造时给的 `isSensitive`，照 `Boolean()` 转过，没给是 `false`。
- 从剪贴板读到的：这个 App 放上去时标了的，读回 `true`。

## 示例

```js
const cm = application.clipboardManager;
cm.primaryClip = new ClipData({ label: '验证码', items: [{ text: '123456' }], isSensitive: true });
console.log(cm.primaryClipDescription?.isSensitive);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`ClipDescription.EXTRA_IS_SENSITIVE`：Java 在说明的 `getExtras()` 里放这个键、值是 `true`，这里直接是一个属性。

## 参见

- [`ClipData()`](../clip-data/constructor.md)：构造时用 `isSensitive` 标
