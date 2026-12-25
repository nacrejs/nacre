---
type: reference
native: UITextView.clearsOnInsertion
---

# `UITextView`：`clearsOnInsertion` 属性

**`clearsOnInsertion`** 属性表示插入文字时是否先换掉全部内容。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 插入文字时换掉全部内容 |
| `false` | 插在光标处 |

- 可读，可写。
- 默认值与各取值的行为遵循 Apple 文档。
- 写别的类型的值时按真假转成布尔：`0` 是 `false`，`'false'` 是 `true`。
- 没有变化事件：改它的只有 App 自己的代码。

## 示例

```js
const input = new UITextView();
input.clearsOnInsertion = true;
console.log(input.clearsOnInsertion);
```

**效果**：控制台输出 `true`，插入文字时换掉全部内容。

## 对应的 iOS API

`UITextView.clearsOnInsertion`。
