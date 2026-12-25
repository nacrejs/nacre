---
type: reference
native: "android.widget.Toast#show"
---

# `Toast`：`show()` 方法

**`show()`** 方法把提示交给系统，排进系统的提示队列；轮到它时，它出现在屏幕上。

## 语法

```
show()
```

### 参数

无。

### 返回值

无（`undefined`）。提示出现时派发 [`show`](show-event.md) 事件。

### 异常

无。

## 说明

- 交给系统的是调用这一刻的 [`text`](text.md) 和 [`duration`](duration.md)。之后再改它们，这一次的显示不变。
- 系统一次只显示一条提示。前面的提示收起之后才轮到它，`duration` 从它出现时开始算。
- 提示正在排队或者正在显示时再调 `show()`，不会再显示一遍，它在队列里的位置也不变。
- 提示收起之后再调 `show()`，再显示一遍。
- 一个 App 在队列里最多有 5 条提示，正在显示的那条也算。第 6 条的 `show()` 不报错，但系统不收它：它不显示，也不派发 `show` 和 `close`。
- 不需要页面，也不需要把提示放进页面。
- App 不在前台时，系统不显示没有通知权限的 App 的提示：Android 13 起是没有得到 `POST_NOTIFICATIONS` 权限，12 及以下是用户在设置里关了这个 App 的通知。App 没有页面在前台时，系统还限制一段时间里显示的条数。这两种情况下提示不显示，也不派发事件。
- 从调 `show()` 到收到 [`close`](close-event.md)，运行时一直拿着这条提示。不用把它存进变量，也收得到 `show` 和 `close`。

## 示例

```js
const copied = new Toast({ text: '已复制' });
copied.addEventListener('show', () => {
  console.log('出现了');
});
copied.show();
copied.show();
```

**效果**：屏幕上出现一次「已复制」，约 2 秒后收起；控制台输出一次 `出现了`。

```js
new Toast({ text: '第一条' }).show();
new Toast({ text: '第二条', duration: 'long' }).show();
```

**效果**：屏幕上先显示「第一条」约 2 秒，收起之后显示「第二条」约 3.5 秒。

## 对应的 Android API

`Toast.show()`。

## 参见

- [`cancel()`](cancel.md)：提前收起，或者拿出队列
- [`show`](show-event.md) 事件：提示出现了
