---
type: reference
native: UITextView.allowsEditingTextAttributes
---

# `UITextView`：`allowsEditingTextAttributes` 属性

**`allowsEditingTextAttributes`** 属性表示是否允许用户在编辑菜单里改选中文字的样式，比如加粗。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 选中文字后，编辑菜单里有改样式的选项 |
| `false` | 没有这些选项 |

- 可读，可写。
- 默认值与各取值的行为遵循 Apple 文档。
- 写别的类型的值时按真假转成布尔：`0` 是 `false`，`'false'` 是 `true`。
- 没有变化事件：改它的只有 App 自己的代码。

## 示例

```js
const input = new UITextView();
input.allowsEditingTextAttributes = true;
console.log(input.allowsEditingTextAttributes);
```

**效果**：控制台输出 `true`。选中文字后，编辑菜单里有改样式的选项。

## 对应的 iOS API

`UITextView.allowsEditingTextAttributes`。
