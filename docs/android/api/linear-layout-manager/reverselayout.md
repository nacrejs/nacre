---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#setReverseLayout"
---

# `LinearLayoutManager`：`reverseLayout` 属性

**`reverseLayout`** 属性表示是否从末尾往前排：竖着排时第 0 项放在最下面，后面的项往上排。

## 值

布尔值。

- 可读：是。
- 可写：是。随时能写，读回的是写进去的值。写入时按真假值转换，比如 `1` 得到 `true`。
- 默认值：`false`。
- `false`：竖着排时第 0 项在最上面，往下依次排；横着排时第 0 项在起始的一边。
- `true`：竖着排时第 0 项在最下面，往上依次排。横着排时第 0 项在结束的一边。
- 用着它的列表在页面上时，改了马上重新排。

### 写错时

不报错。任何值都按真假值转换。

## 示例

```js
const lm = new LinearLayoutManager();
const list = new RecyclerView();
list.layoutManager = lm;
list.items = ['a', 'b', 'c'];
lm.reverseLayout = true;
```

**效果**：放进页面后，`a` 在列表的最下面，`b` 在它上面，`c` 再往上。

## 对应的 Android API

`LinearLayoutManager.setReverseLayout(boolean)` 和 `getReverseLayout()`。也可以在构造时写进 options：`new LinearLayoutManager({ reverseLayout: true })`。

## 参见

- [`stackFromEnd`](stackfromend.md)：内容不满一屏时贴着末尾放
- [`orientation`](orientation.md)
