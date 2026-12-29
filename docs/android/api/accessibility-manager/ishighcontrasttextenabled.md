---
type: reference
native: "android.view.accessibility.AccessibilityManager#isHighContrastTextEnabled"
---

# `AccessibilityManager`：`isHighContrastTextEnabled` 属性

**`isHighContrastTextEnabled`** 只读属性表示用户有没有在系统的无障碍设置里打开「高对比度文字」。用户打开它，是要文字和背景的对比更强、更容易看清。

App 自己定了文字颜色和背景的地方（比如文字压在图片上），这个属性是 `true` 时可以换成对比更强的配色。

> **注意**：从 Android 16 起才有这个属性。Android 11 到 15 上没有它，用之前先判断 `'isHighContrastTextEnabled' in manager`。

## 值

布尔值。

- 可读：是。每次读都向系统问一次现在的值。
- 可写：否。给它赋值抛 `TypeError`。
- `true`：用户打开了高对比度文字。
- `false`：没有打开。
- 用户改了设置时派发 [`highcontrasttextenabledchange`](highcontrasttextenabledchange-event.md)。
- 在 Pixel 6（Android 17）上验证过：没打开时读到 `false`；在设置里打开之后读到 `true`，关掉之后又是 `false`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const manager = application.accessibilityManager;
  const caption = new TextView(e.activity);
  caption.text = '夜景';

  function applyContrast() {
    const high = 'isHighContrastTextEnabled' in manager && manager.isHighContrastTextEnabled === true;
    caption.setTextColor(high ? Color.WHITE : Color.argb(0xcc, 0xff, 0xff, 0xff));
    caption.background = high ? new ColorDrawable(Color.BLACK) : null;
  }

  applyContrast();
  manager.addEventListener('highcontrasttextenabledchange', applyContrast);
  e.activity.setContentView(caption);
});
```

**效果**：`caption` 放进页面后，用户打开高对比度文字时，文字变成不透明的白色、背后有黑底；关掉时变回半透明的白字、没有底色。Android 11 到 15 上一直是半透明的白字。

## 对应的 Android API

`AccessibilityManager.isHighContrastTextEnabled()`，改成了只读属性。

## 参见

- [`highcontrasttextenabledchange`](highcontrasttextenabledchange-event.md)：它变了
- [`isAudioDescriptionRequested`](isaudiodescriptionrequested.md)：另一项用户的无障碍设置
