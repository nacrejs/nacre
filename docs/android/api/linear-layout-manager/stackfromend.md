---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#setStackFromEnd"
---

# `LinearLayoutManager`：`stackFromEnd` 属性

**`stackFromEnd`** 属性表示是否从列表的末尾开始填：项的顺序不变，但内容不满一屏时，项贴着列表的末尾放，空出来的地方在前面。

## 值

布尔值。

- 可读：是。
- 可写：是。随时能写，读回的是写进去的值。写入时按真假值转换。
- 默认值：`false`。
- `false`：项从列表的开头开始放，内容不满一屏时空出来的地方在后面。
- `true`：项贴着列表的末尾放，内容不满一屏时空出来的地方在前面。聊天界面这种新消息在最下面的列表用它。
- 用着它的列表在页面上时，改了马上重新排。

### 写错时

`LinearLayoutManager` 上不报错，任何值都按真假值转换。在子类 [`GridLayoutManager`](../grid-layout-manager.md) 上不支持打开 `stackFromEnd`：构造时传 `stackFromEnd: true` 抛 `TypeError`，写属性 `stackFromEnd = true` 打警告、值保持 `false`（改用 [`reverseLayout`](reverselayout.md)）。

## 示例

```js
const lm = new LinearLayoutManager({ stackFromEnd: true });
console.log(lm.stackFromEnd);
```

**结果**：控制台输出 `true`。用它的列表放进页面后，只有两三条消息时，它们贴在列表的底部。

## 对应的 Android API

`LinearLayoutManager.setStackFromEnd(boolean)` 和 `getStackFromEnd()`。

## 参见

- [`reverseLayout`](reverselayout.md)：从末尾往前排，顺序也反过来
