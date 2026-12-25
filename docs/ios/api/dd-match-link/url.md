---
type: reference
native: DDMatchLink.URL
---

# `DDMatchLink`：`URL` 属性

**`URL`** 属性是链接的完整网址。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 链接的完整网址，比如 `'https://example.com/x'`。
- 不会变，没有变化事件。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Visit https://example.com/x today.';
scratch.detectValuesForPatterns(['link']).then((found) => {
  const match = found.link === undefined ? undefined : found.link[0];
  console.log(match === undefined ? '没认出来' : match.URL);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：输出 `https://example.com/x`。

## 对应的 iOS API

`DDMatchLink.URL`。ObjC 里是 `NSURL`，这里是字符串。

## 参见

- [`DDMatchLink`](../dd-match-link.md)
