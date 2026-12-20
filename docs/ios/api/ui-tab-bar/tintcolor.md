---
type: reference
native: UITabBar.tintColor
---

# `UITabBar`：`tintColor` 属性

**`tintColor`** 属性是选中的标签（图标和文字）的颜色。

## 值

[`UIColor`](../ui-color.md) 对象（可写 `null`）。

- 可读，可写。写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象。
- 默认值是 `UIColor.systemBlueColor`。
- 写 `null` 恢复默认值。
- 变化时不派发事件：它只会被代码改变。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const tabs = new UITabBarController();
tabs.tabBar.tintColor = UIColor.systemPinkColor;
console.log(tabs.tabBar.tintColor === UIColor.systemPinkColor);
```

**结果**：控制台输出 `true`。选中的标签变成粉色，**颜色的实际效果未在模拟器验证**。

## 对应的 iOS API

`UITabBar.tintColor`（继承自 `UIView`，这里只在 `UITabBar` 上提供）。

## 参见

- [`unselectedItemTintColor`](unselecteditemtintcolor.md)
