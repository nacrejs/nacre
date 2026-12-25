---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager#setReverseLayout"
---

# `StaggeredGridLayoutManager`：`reverseLayout` 属性

**`reverseLayout`** 属性表示瀑布流是否从末尾往前排：竖着排时第 0 项放在最下面，后面的项往上排。

## 值

布尔值。

- 可读：是。
- 可写：是。随时能写，读回的是写进去的值。写入时按真假值转换。
- 默认值：`false`。
- `false`：竖着排时从上往下排。
- `true`：竖着排时从下往上排。
- 用着它的列表在页面上时，改了马上重新排。

### 写错时

不报错。任何值都按真假值转换。

## 示例

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2, reverseLayout: true });
console.log(lm.reverseLayout);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`StaggeredGridLayoutManager.setReverseLayout(boolean)` 和 `getReverseLayout()`。

## 参见

- [`orientation`](orientation.md)
