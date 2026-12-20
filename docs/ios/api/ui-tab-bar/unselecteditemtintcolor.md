---
type: reference
native: UITabBar.unselectedItemTintColor
---

# `UITabBar`：`unselectedItemTintColor` 属性

**`unselectedItemTintColor`** 属性是没选中的标签的颜色。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象或 `null`。
- 默认值是 `null`：系统默认的灰色。
- 变化时不派发事件：它只会被代码改变。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const tabs = new UITabBarController();
tabs.tabBar.unselectedItemTintColor = UIColor.systemGrayColor;
console.log(tabs.tabBar.unselectedItemTintColor === UIColor.systemGrayColor);
```

**结果**：控制台输出 `true`。没选中的标签变成灰色，**颜色的实际效果未在模拟器验证**。

## 对应的 iOS API

`UITabBar.unselectedItemTintColor`。

## 参见

- [`tintColor`](tintcolor.md)
