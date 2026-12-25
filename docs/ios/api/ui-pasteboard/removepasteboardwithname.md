---
type: reference
native: "+[UIPasteboard removePasteboardWithName:]"
---

# `UIPasteboard.removePasteboardWithName()` 静态方法

**`UIPasteboard.removePasteboardWithName()`** 静态方法删掉 App 自己的一个剪贴板，连同它的内容。

## 语法

```
UIPasteboard.removePasteboardWithName(name)
```

### 参数

**`name`**

剪贴板的名字，字符串。不是字符串时按 `String()` 转换。

### 返回值

无（`undefined`）。

### 异常

无。没有这个名字的剪贴板时什么都不做。

## 说明

- 删掉之后，[`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md) 按这个名字取到 `null`（除非带 `{ create: true }` 再建一个）。
- 删掉之后，手里还拿着的那个 `UIPasteboard` 对象已经不是按名字能找到的那个剪贴板了，不要再用它。
- 系统剪贴板删不掉。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = '临时';
UIPasteboard.removePasteboardWithName(scratch.name);
console.log(UIPasteboard.pasteboardWithName(scratch.name));
```

**结果**：输出 `null`。

## 对应的 iOS API

`+[UIPasteboard removePasteboardWithName:]`。

## 参见

- [`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md)
- [`UIPasteboard.pasteboardWithUniqueName()`](pasteboardwithuniquename.md)
