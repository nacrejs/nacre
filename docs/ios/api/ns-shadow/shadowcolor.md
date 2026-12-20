---
type: reference
native: NSShadow.shadowColor
---

# `NSShadow`：`shadowColor` 属性

**`shadowColor`** 属性是阴影的颜色。

## 值

[`UIColor`](../ui-color.md) | `null`。

- 可读，可写。
- 默认值是三分之一不透明的黑色 `UIColor`（验收用例验证过读回来是 `UIColor` 对象）。
- 写 `null` 之后不画阴影。

### 写错时

传入非 `UIColor` 值（如字符串、数字或其他原生对象）直接抛 `TypeError`（例如 `shadowColor needs a native object or null, got "notacolor"`），颜色保持原值，详见 [`UIColor`](../ui-color.md#类型校验)。

## 示例

```js
const shadow = new NSShadow();
shadow.shadowColor = UIColor.colorWithRed(0, { green: 0, blue: 0, alpha: 0.4 });
console.log(shadow.shadowColor instanceof UIColor);
```

**结果**：控制台输出 `true`。

## 对应的 iOS API

`NSShadow.shadowColor`。ObjC 里和 JS 里都是 `UIColor` 对象（或 `null`）。

## 参见

- [`UIColor`](../ui-color.md)
