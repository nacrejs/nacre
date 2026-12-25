---
type: reference
native: "android.content.ClipDescription#EXTRA_IS_REMOTE_DEVICE"
---

# `ClipDescription`：`isRemoteDevice` 属性

**`isRemoteDevice`** 只读属性表示这份内容是不是在别的设备上复制的、由系统同步到这台手机的剪贴板上。

## 值

布尔值。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- `true`：是从别的设备同步过来的。系统同步时在说明里标上它。
- `false`：不是。用 [`new ClipData()`](../clip-data/constructor.md) 建的总是 `false`；这个 App 自己放上剪贴板的，读回也是 `false`。

## 示例

```js
const d = application.clipboardManager.primaryClipDescription;
if (d !== null && d.isRemoteDevice) {
  console.log('这是在别的设备上复制的');
}
```

**效果**：剪贴板上的内容是从别的设备同步过来的时，控制台输出 `这是在别的设备上复制的`。

## 对应的 Android API

`ClipDescription.EXTRA_IS_REMOTE_DEVICE`：Java 在说明的 `getExtras()` 里读这个键，这里直接是一个属性。

## 参见

- [`isSensitive`](issensitive.md)
