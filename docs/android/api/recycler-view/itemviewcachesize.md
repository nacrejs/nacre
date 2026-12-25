---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#setItemViewCacheSize"
---

# `RecyclerView`：`itemViewCacheSize` 属性

**`itemViewCacheSize`** 属性是刚滚出屏幕的格子原样留着几个。用户往回滚时，这几个格子直接显示，不重新派发 `bindview`。

## 值

整数，0 或更大，个数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`2`。
- 超出这个数的格子交给系统复用：拿来显示同一种的别的项时，会重新派发 [`bindview`](bindview-event.md)。
- 改大了，来回滚动时派发的 `bindview` 少一些，列表拿着的格子多一些。

### 写错时

- 不是有限的数（`'x'`、`NaN`）：抛 `TypeError`，比如 `itemViewCacheSize: expected a finite number, got "x"`。
- 负数：抛 `RangeError`，比如 `itemViewCacheSize: expected an integer not less than 0, got -1`。
- 抛了之后值不变。小数向零取整：`3.9` 得到 `3`；字符串里的数照常转换：`'5'` 得到 `5`。

## 示例

```js
const list = new RecyclerView();
list.itemViewCacheSize = 6;
console.log(list.itemViewCacheSize);
```

**结果**：控制台输出 `6`。

## 对应的 Android API

`RecyclerView.setItemViewCacheSize(int)`。Java 没有对应的 getter，JS 里读得到写进去的值。

## 参见

- [`bindview`](bindview-event.md)：格子什么时候重新填
- [`RecyclerView`](../recycler-view.md#格子建填复用)：格子怎么复用
