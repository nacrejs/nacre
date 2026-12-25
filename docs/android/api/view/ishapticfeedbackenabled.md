---
type: reference
native: "android.view.View#setHapticFeedbackEnabled"
---

# `View`：`isHapticFeedbackEnabled` 属性

**`isHapticFeedbackEnabled`** 属性表示这个视图上的操作带不带震动反馈（触感反馈），比如长按时系统震一下。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`。
- 是 `false` 时，[`performHapticFeedback()`](performhapticfeedback.md) 不震、返回 `false`，除非调用时带 `{ ignoreViewSetting: true }`。

### 写错时

没有写错的情况：写进去的值按 `Boolean()` 转换。写 `1` 得到 `true`，写 `''`、`null` 得到 `false`，写字符串 `'false'` 得到 `true`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const key = new TextView();
  key.text = '按键';
  key.isHapticFeedbackEnabled = false;
  e.activity.contentView = key;
  console.log(key.performHapticFeedback('confirm'));
});
```

**结果**：控制台输出 `false`：这个视图关了震动反馈。

## 对应的 Android API

`View.setHapticFeedbackEnabled(boolean)`、`View.isHapticFeedbackEnabled()`，合成了一个可读写的属性。

## 参见

- [`performHapticFeedback()`](performhapticfeedback.md)
- [`isSoundEffectsEnabled`](issoundeffectsenabled.md)
