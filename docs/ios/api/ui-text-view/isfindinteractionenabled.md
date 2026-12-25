---
type: reference
native: UITextView.findInteractionEnabled
---

# `UITextView`：`isFindInteractionEnabled` 属性

**`isFindInteractionEnabled`** 属性表示是否打开系统的查找和替换。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 用户可以用系统的查找和替换 |
| `false` | 没有查找和替换 |

- 可读，可写。
- 写别的类型的值时按真假转成布尔：`0` 是 `false`，`'false'` 是 `true`。
- 没有变化事件：改它的只有 App 自己的代码。

## 示例

```js
const input = new UITextView();
input.isFindInteractionEnabled = true;
console.log(input.isFindInteractionEnabled);
```

**效果**：控制台输出 `true`。用户可以用系统的查找和替换。

## 对应的 iOS API

`UITextView.findInteractionEnabled`。
