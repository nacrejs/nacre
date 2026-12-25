---
type: reference
native: "android.view.View#setSoundEffectsEnabled"
---

# `View`：`isSoundEffectsEnabled` 属性

**`isSoundEffectsEnabled`** 属性表示点这个视图时播不播放系统的点击声。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`。

### 写错时

没有写错的情况：写进去的值按 `Boolean()` 转换。写 `1` 得到 `true`，写 `''`、`null` 得到 `false`，写字符串 `'false'` 得到 `true`。

## 示例

```js
const pad = new TextView();
pad.text = '静音按钮';
pad.addEventListener('click', () => console.log('点了'));
pad.isSoundEffectsEnabled = false;
console.log(pad.isSoundEffectsEnabled);
```

**效果**：控制台输出 `false`。`pad` 放进页面后，点它照样派发 `click`，不播放点击声。

## 对应的 Android API

`View.setSoundEffectsEnabled(boolean)`、`View.isSoundEffectsEnabled()`，合成了一个可读写的属性。

## 参见

- [`isHapticFeedbackEnabled`](ishapticfeedbackenabled.md)
- [`click` 事件](click-event.md)
