---
type: reference
native: UIScrollView.indexDisplayMode
---

# `UIScrollView`：`indexDisplayMode` 属性

**`indexDisplayMode`** 属性决定索引条什么时候显示。按 Apple 的文档，它用于 tvOS 上的列表索引。

## 值

字符串，下面两个之一：

| 取值 | 效果 |
| --- | --- |
| `'automatic'` | 由系统决定 |
| `'alwaysHidden'` | 一直不显示 |

- 可读，可写。
- 默认值是 `'automatic'`，设为 `'alwaysHidden'` 可读回 `'alwaysHidden'`（实测）；索引条视觉隐藏效果**未在模拟器验证**。
- 没有变化事件：改它的只有 App 自己的代码。

## 示例

```js
const scroller = new UIScrollView();
console.log(scroller.indexDisplayMode);
```

**结果**：输出 `automatic` 或 `alwaysHidden`（默认值已验证为 `'automatic'`）。

## 对应的 iOS API

`UIScrollView.indexDisplayMode`。`UIScrollViewIndexDisplayModeAlwaysHidden` 写成 `'alwaysHidden'`。
