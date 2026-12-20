---
type: reference
native: UIPageControl.pageIndicatorTintColor
---

# `UIPageControl`：`pageIndicatorTintColor` 属性

**`pageIndicatorTintColor`** 属性是不是当前页的那些点的颜色。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。
- 默认值是 `null`：系统默认的颜色。
- 写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象或 `null`。
- 写 `null` 回到系统默认的颜色。
- 颜色在屏幕上的效果**未在模拟器验证**。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，颜色保持原值，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const pages = new UIPageControl();
pages.numberOfPages = 3;
pages.pageIndicatorTintColor = UIColor.systemGray4Color;
console.log(pages.pageIndicatorTintColor === UIColor.systemGray4Color);
```

**效果**：输出 `true`。不是当前页的点是浅灰色。**颜色的样子未在模拟器验证。**

## 对应的 iOS API

`UIPageControl.pageIndicatorTintColor`。

## 参见

- [颜色](../ui-color.md)
- [`pageIndicatorTintColor`](pageindicatortintcolor.md)、[`currentPageIndicatorTintColor`](currentpageindicatortintcolor.md)
