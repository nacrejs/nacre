---
type: reference
native: UITabBar.translucent
---

# `UITabBar`：`isTranslucent` 属性

**`isTranslucent`** 属性表示标签栏的背景是不是半透明的。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 标签栏背景半透明，能透出下面的内容 |
| `false` | 标签栏背景不透明 |

- 可读，可写。
- 默认值是 `true`。
- 默认值、读写行为和两个取值在画面上的差别**未在模拟器验证**。
- 写别的类型的值时按真假转成布尔：`0` 是 `false`，`'false'` 是 `true`。
- 没有变化事件：改它的只有 App 自己的代码。

## 示例

```js
const tabs = new UITabBarController();
tabs.tabBar.isTranslucent = false;
console.log(tabs.tabBar.isTranslucent);
```

**结果**：输出 `false`。**未在模拟器验证。**

## 对应的 iOS API

`UITabBar.translucent`（getter 是 `isTranslucent`）。

## 参见

- [`barStyle`](barstyle.md)：标签栏的明暗样式
