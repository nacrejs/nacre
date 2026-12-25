---
type: reference
native: "android.view.View#performHapticFeedback"
---

# `View`：`performHapticFeedback()` 方法

**`performHapticFeedback()`** 方法让手机按一种系统定义的样式震动一下（触感反馈）。

## 语法

```
performHapticFeedback(feedbackConstant)
performHapticFeedback(feedbackConstant, { ignoreViewSetting, ignoreGlobalSetting })
```

### 参数

**`feedbackConstant`**

震动的样式，下面的字符串之一。每种样式对应一个使用场合，具体怎么震由系统决定。

| 取值 | 使用场合 |
| --- | --- |
| `'longPress'` | 长按了一个东西 |
| `'virtualKey'` | 按下屏幕上的虚拟按键 |
| `'virtualKeyRelease'` | 松开屏幕上的虚拟按键 |
| `'keyboardTap'` | 按下软键盘上的键 |
| `'keyboardPress'` | 和 `'keyboardTap'` 是同一种 |
| `'keyboardRelease'` | 松开软键盘上的键 |
| `'clockTick'` | 在时钟上选小时或分钟时的每一格 |
| `'contextClick'` | 对一个东西做了上下文点击（鼠标右键点，或者按着手写笔的按钮点） |
| `'textHandleMove'` | 拖动文字选区的手柄 |
| `'gestureStart'` | 开始一个手势 |
| `'gestureEnd'` | 结束一个手势 |
| `'confirm'` | 操作成功、确认 |
| `'reject'` | 操作失败、拒绝 |
| `'noHaptics'` | 不震动。从 Android 14 起才有 |
| `'toggleOn'` | 打开一个开关。从 Android 14 起才有 |
| `'toggleOff'` | 关上一个开关。从 Android 14 起才有 |
| `'gestureThresholdActivate'` | 手势越过了生效的位置（比如滑动删除滑过了一半）。从 Android 14 起才有 |
| `'gestureThresholdDeactivate'` | 手势退回到生效的位置以内。从 Android 14 起才有 |
| `'dragStart'` | 开始拖动一个东西。从 Android 14 起才有 |
| `'segmentTick'` | 在分成几档的控件上换了一档。从 Android 14 起才有 |
| `'segmentFrequentTick'` | 在档位很密的控件上换了一档。从 Android 14 起才有 |

Android 13 及更早的系统上，写「从 Android 14 起才有」的那几个抛 `TypeError`。

**`options.ignoreViewSetting`**

可选，布尔值，按 `Boolean()` 转换。是 `true` 时，视图的 [`isHapticFeedbackEnabled`](ishapticfeedbackenabled.md) 是 `false` 也震。默认 `false`。

**`options.ignoreGlobalSetting`**

可选，布尔值，按 `Boolean()` 转换。是 `true` 时，用户在系统设置里关了触感反馈也震。从 Android 13 起，系统对 App 忽略这一项。默认 `false`。

整个 options 传 `null` 或不传，都等于空对象。

### 返回值

布尔值：系统执行了这次震动是 `true`，没执行是 `false`。

视图的 `isHapticFeedbackEnabled` 是 `false`、又没带 `ignoreViewSetting: true` 时，返回 `false`。

### 异常

先查参数，再查视图在不在页面上：参数写错时，视图自由也抛 `TypeError`。

**`TypeError`**

- 没传参数：`Failed to execute 'performHapticFeedback': 1 argument required, but only 0 present.`
- 样式不认识，比如 `'buzz'`。报错列出这台手机上全部可用的名字，在 Android 14 及以上是：

  ```
  performHapticFeedback has no value "buzz"; expected one of: noHaptics / longPress / virtualKey / keyboardTap / keyboardPress / clockTick / contextClick / keyboardRelease / virtualKeyRelease / textHandleMove / gestureStart / gestureEnd / confirm / reject / toggleOn / toggleOff / gestureThresholdActivate / gestureThresholdDeactivate / dragStart / segmentTick / segmentFrequentTick
  ```

- options 不是对象，比如传数：`performHapticFeedback: parameter is not of type 'object', got 5`。

**`DOMException`**

视图自由时调用，抛 `InvalidStateError`：`Failed to execute 'performHapticFeedback': the view is not attached to an activity`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const save = new TextView();
  save.text = '保存';
  save.addEventListener('click', () => {
    const vibrated = save.performHapticFeedback('confirm');
    console.log(vibrated);
  });
  e.activity.contentView = save;
});
```

**效果**：点 `save`，手机按「确认」的样式震一下，控制台输出 `true` 或 `false`。

```js
application.addEventListener('activitycreate', (e) => {
  const key = new TextView();
  key.text = '按键';
  key.isHapticFeedbackEnabled = false;
  e.activity.contentView = key;
  console.log(key.performHapticFeedback('confirm'));
  console.log(typeof key.performHapticFeedback('confirm', { ignoreViewSetting: true }));
});
```

**结果**：控制台输出 `false`、`boolean`：关了视图的震动反馈时不震；带 `ignoreViewSetting: true` 照常调用。

## 对应的 Android API

`View.performHapticFeedback(int, int)`。样式是 `HapticFeedbackConstants` 的常量，写成首字母小写的驼峰字符串（`LONG_PRESS` → `'longPress'`）；两个标志位 `FLAG_IGNORE_VIEW_SETTING`、`FLAG_IGNORE_GLOBAL_SETTING` 换成了 options 的两个布尔值。

## 参见

- [`isHapticFeedbackEnabled`](ishapticfeedbackenabled.md)
- [枚举](../enums.md)
- [响应触摸和手势](../../guides/touch.md#震动一下)
