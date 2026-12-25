---
type: reference
native: UITraitCollection.verticalSizeClass
---

# `UITraitCollection`：`verticalSizeClass` 属性

**`verticalSizeClass`** 属性表示纵向的地方宽不宽裕。

## 值

字符串：

| 取值 | 含义 |
| --- | --- |
| `'compact'` | 这个方向上地方紧凑 |
| `'regular'` | 这个方向上地方宽裕 |
| `'unspecified'` | 没有指定 |

- iPhone 竖屏时横向是 `'compact'`，纵向是 `'regular'`。

- 只读。给它赋值抛 `TypeError`。
- 它是读 `traitCollection` 那一刻的值，之后不会变。环境变了时，视图、页面、场景派发 [`traitchange`](../ui-trait-collection.md#traitchange-事件)，要新的值就重新读 `traitCollection`。

## 示例

```js
const view = new UIView();
console.log(view.traitCollection.verticalSizeClass);
```

**结果**：iPhone 竖屏时输出 `regular`。

## 对应的 iOS API

`UITraitCollection.verticalSizeClass`。

## 参见

- [`UITraitCollection`](../ui-trait-collection.md)
- [`horizontalSizeClass`](horizontalsizeclass.md)
