---
type: reference
native: UISearchBar.translucent
---

# `UISearchBar`：`isTranslucent` 属性

**`isTranslucent`** 属性表示搜索框的背景是不是半透明的。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 背景半透明 |
| `false` | 背景不透明 |

- 可读，可写。
- 默认值是 `true`。
- `isTranslucent = false` 时呈实心不透明背景（已以 `'black'` 样式在模拟器验证）；与 `true` 半透明在内容叠加上的对比**未在模拟器单独验证**。
- 写别的类型的值时按真假转成布尔：`0` 是 `false`，`'false'` 是 `true`。
- 没有变化事件：改它的只有 App 自己的代码。

## 示例

```js
const search = new UISearchBar();
search.isTranslucent = false;
console.log(search.isTranslucent);
```

**结果**：输出 `false`。

## 对应的 iOS API

`UISearchBar.translucent`（getter 是 `isTranslucent`）。

## 参见

- [`barTintColor`](bartintcolor.md)
