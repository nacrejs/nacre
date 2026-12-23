---
type: reference
native: UIPasteboard.hasColors
---

# `UIPasteboard`：`hasColors` 属性

**`hasColors`** 属性表示剪贴板里有没有颜色。它只查询，不取内容，不会弹出系统提示。

## 值

布尔。

- 只读。给它赋值抛 `TypeError`。
- `true`：至少有一条内容是颜色。用 [`items`](items.md) 在 `'automatic'` 键下放的 `UIColor` 也算。
- `false`：没有。
- 这个 App 自己改了内容时派发 [`change`](change-event.md) 事件。别的 App 改了内容时没有事件，回到前台后重新读。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.color = UIColor.systemBlueColor;
console.log(scratch.hasColors);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `true`。

## 对应的 iOS API

`UIPasteboard.hasColors`。

## 参见

- [`color`](color.md)
