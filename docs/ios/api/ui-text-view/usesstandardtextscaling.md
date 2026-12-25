---
type: reference
native: UITextView.usesStandardTextScaling
---

# `UITextView`：`usesStandardTextScaling` 属性

**`usesStandardTextScaling`** 属性表示是否按系统标准的比例缩放文字。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 按标准的比例缩放文字 |
| `false` | 不缩放 |

- 可读，可写。
- 写别的类型的值时按真假转成布尔：`0` 是 `false`，`'false'` 是 `true`。
- 没有变化事件：改它的只有 App 自己的代码。

## 示例

```js
const input = new UITextView();
input.usesStandardTextScaling = true;
console.log(input.usesStandardTextScaling);
```

**效果**：控制台输出 `true`。按标准的比例缩放文字。

## 对应的 iOS API

`UITextView.usesStandardTextScaling`。
