---
type: reference
native: UISearchBar.barTintColor
---

# `UISearchBar`：`barTintColor` 属性

**`barTintColor`** 属性是搜索框自己的底色。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象或 `null`。
- 默认值是 `null`，表示用系统的背景。
- 写 `null` 恢复成系统的背景。
- 没有变化事件：改它的只有 App 自己的代码。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const search = new UISearchBar();
search.barTintColor = UIColor.systemGray6Color;
```

**效果**：搜索框的底色变成设定的颜色（已在模拟器上以 `barTintColor` 填充背景验证）。

## 对应的 iOS API

`UISearchBar.barTintColor`。

## 参见

- [`tintColor`](tintcolor.md)
- [`searchBarStyle`](searchbarstyle.md)
