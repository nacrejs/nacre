---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager#setOrientation"
---

# `StaggeredGridLayoutManager`：`orientation` 属性

**`orientation`** 属性表示瀑布流竖着排还是横着排。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'vertical'` | 分成 `spanCount` 列，各列往下排，列表上下滚 |
| `'horizontal'` | 分成 `spanCount` 行，各行往结束的一边排，列表左右滚 |

- 可读：是。
- 可写：是。随时能写，读回的是写进去的值。
- 默认值：`'vertical'`。
- 用着它的列表在页面上时，改了马上重新排。

### 写错时

写入表里没有的名字：不抛异常，控制台输出一条警告，`orientation` 保持原来的值：

```
[Nacre] orientation has no value "diagonal"; expected one of: horizontal / vertical, ignored
```

## 示例

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 3 });
lm.orientation = 'horizontal';
console.log(lm.orientation);
```

**结果**：控制台输出 `horizontal`。

## 对应的 Android API

`StaggeredGridLayoutManager.setOrientation(int)` 和 `getOrientation()`。`StaggeredGridLayoutManager.VERTICAL` 写成 `'vertical'`，`HORIZONTAL` 写成 `'horizontal'`。

## 参见

- [`spanCount`](spancount.md)
- [枚举](../enums.md)：写错名字时为什么是警告
