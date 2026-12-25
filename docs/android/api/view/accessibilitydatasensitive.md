---
type: reference
native: "android.view.View#setAccessibilityDataSensitive"
---

# `View`：`accessibilityDataSensitive` 属性

**`accessibilityDataSensitive`** 属性表示这个视图上的内容是否对读屏以外的无障碍服务隐藏。手机上除了读屏（TalkBack），还可能开着别的无障碍服务（比如密码管理器），它们也能读到界面上的内容。密码、银行卡号这类敏感的内容用它挡住这些服务。

> **注意**：从 Android 14 起才有这个属性。Android 11 到 13 上视图没有它，用之前先判断 `'accessibilityDataSensitive' in View.prototype`。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'auto'` | 由系统决定 |
| `'yes'` | 对读屏以外的无障碍服务隐藏 |
| `'no'` | 所有无障碍服务都能读到 |

- 可读：是。
- 可写：是。视图自由时也能写，放进页面时交给系统。
- 默认值：`'auto'`。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] accessibilityDataSensitive has no value "secret"; expected one of: auto / yes / no, ignored
```

## 示例

```js
const cardNumber = new EditText();
if ('accessibilityDataSensitive' in View.prototype) {
  cardNumber.accessibilityDataSensitive = 'yes';
  console.log(cardNumber.accessibilityDataSensitive);
}
```

**结果**：Android 14 起控制台输出 `yes`；更老的系统上什么都不输出。

## 对应的 Android API

`View.setAccessibilityDataSensitive(int)`。`View.ACCESSIBILITY_DATA_SENSITIVE_YES` 写成 `'yes'`，其余同理。Java 只有算好的 `isAccessibilityDataSensitive()`，这里读回的是写进去的三个值之一。

## 参见

- [让读屏念对你的界面](../../guides/accessibility.md)
