---
type: reference
native: UIPageControl.currentPageIndicatorTintColor
---

# `UIPageControl`：`currentPageIndicatorTintColor` 属性

**`currentPageIndicatorTintColor`** 属性是当前页那个点的颜色。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。
- 默认值是 `null`：系统默认的颜色。
- 写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象或 `null`。
- 写 `null` 回到系统默认的颜色。
- 颜色在屏幕上的效果已验证（已在模拟器上以自定义颜色渲染确认）。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，颜色保持原值，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const pages = new UIPageControl();
pages.numberOfPages = 3;
pages.currentPageIndicatorTintColor = UIColor.systemBlueColor;
```

**效果**：当前页的点变成设定的颜色（已在模拟器上验证）。

## 对应的 iOS API

`UIPageControl.currentPageIndicatorTintColor`。

## 参见

- [颜色](../ui-color.md)
- [`pageIndicatorTintColor`](pageindicatortintcolor.md)、[`currentPageIndicatorTintColor`](currentpageindicatortintcolor.md)
