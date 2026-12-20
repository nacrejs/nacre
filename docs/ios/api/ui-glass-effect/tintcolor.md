---
type: reference
native: UIGlassEffect.tintColor
---

# `UIGlassEffect`：`tintColor` 属性

**`tintColor`** 属性是给玻璃染的颜色。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象或 `null`。
- 默认值是 `null`：不染色。
- 改它不影响已经用了这个效果的视图。效果视图保存的是赋值那一刻的副本，改完要重新赋给 [`effect`](../ui-visual-effect-view/effect.md)。
- 染色在屏幕上的样子**未在模拟器验证**。

### 怎么得知它变了

它变了不派发事件。只有 App 的代码会改它，不需要通知。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，`tintColor` 保留原值，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const glass = UIGlassEffect.effectWithStyle('clear');
glass.tintColor = UIColor.colorWithRed(1, { green: 0.18, blue: 0.33, alpha: 0.35 });
const chip = new UIVisualEffectView(glass);
```

**效果**：玻璃带一层粉色。**未在模拟器验证。**

## 对应的 iOS API

`UIGlassEffect.tintColor`。

## 参见

- [`isInteractive`](isinteractive.md)
- [颜色](../ui-color.md)：可用颜色与类型校验
