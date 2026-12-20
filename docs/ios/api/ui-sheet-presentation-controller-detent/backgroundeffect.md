---
type: reference
native: UISheetPresentationControllerDetent.backgroundEffect
---

# `UISheetPresentationControllerDetent`：`backgroundEffect` 属性

**`backgroundEffect`** 属性设置在卡片停靠到这个档位时，卡片背后或背景上应用的视觉效果，需要 iOS 26.1+。

## 值

[`UIVisualEffect`](../ui-visual-effect.md)（例如 [`UIBlurEffect`](../ui-blur-effect.md) 或 [`UIGlassEffect`](../ui-glass-effect.md)），或者 `null`。

- 可读，可写。
- 在 iOS 26.1 及以上系统，默认值是 `null`（使用系统默认）。
- 在低于 iOS 26.1 的系统上，读取返回 `undefined`，写入抛 `NotSupportedError: backgroundEffect requires iOS 26.1+`。

## 示例

```js
const medium = UISheetPresentationControllerDetent.mediumDetent();
medium.backgroundEffect = UIBlurEffect.effectWithStyle('systemMaterial');
```

**效果**：卡片停靠在半屏档位时，应用系统材质模糊背景效果。**此属性实际渲染效果未在模拟器验证。**

## 对应的 iOS API

`UISheetPresentationControllerDetent.backgroundEffect`（`API_AVAILABLE(ios(26.1))`）。

## 参见

- [`UIVisualEffect`](../ui-visual-effect.md)
- [`UISheetPresentationControllerDetent`](../ui-sheet-presentation-controller-detent.md)
