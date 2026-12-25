---
type: reference
native: UITextField.allowsEditingTextAttributes
---

# `UITextField`：`allowsEditingTextAttributes` 属性

**`allowsEditingTextAttributes`** 属性表示是否允许用户在编辑菜单里改选中文字的样式，比如加粗。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 选中文字后，编辑菜单里有改样式的选项 |
| `false` | 没有这些选项 |

- 可读，可写。
- 写别的类型的值时按真假转成布尔：`0` 是 `false`，`'false'` 是 `true`。
- 没有变化事件：改它的只有 App 自己的代码。

## 示例

```js
const field = new UITextField();
field.allowsEditingTextAttributes = true;
```

**效果**：选中文字后，编辑菜单里出现加粗、斜体、下划线。

## 对应的 iOS API

`UITextField.allowsEditingTextAttributes`。

## 参见

- [`attributedText`](attributedtext.md)
