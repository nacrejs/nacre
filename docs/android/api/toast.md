---
type: reference
native: android.widget.Toast
status: partial
---

# `Toast`

**`Toast`** 表示一条系统显示的文字提示：一行短文字，系统把它显示几秒，然后自己收起。它由系统画在所有页面的上面，不属于任何页面。

`Toast` 用 options 创建，不需要页面：建出来就能显示。显示的文字和时长是可以读写的属性，调 [`show()`](toast/show.md) 时交给系统。系统一次只显示一条提示，别的排队等着。

[`show`](toast/show-event.md) 和 [`close`](toast/close-event.md) 两个事件告诉 JS 提示什么时候出现在屏幕上、什么时候收起。从调 `show()` 到收到 `close`，运行时一直拿着这条提示，所以没有存进变量的提示也收得到这两个事件。

**继承关系**：[`EventTarget`](event-target.md) → `Toast`

## 构造函数

[`Toast()`](toast/constructor.md)

用一个 options 对象创建，`text` 必须给。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`text`](toast/text.md) | 显示的文字 |
| [`duration`](toast/duration.md) | 显示多久：`'short'` 或 `'long'` |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`show()`](toast/show.md) | 交给系统，排到队里显示 |
| [`cancel()`](toast/cancel.md) | 收起正在显示的提示，或者把还在排队的拿出队列 |

## 事件

| 事件 | 什么时候派发 |
| --- | --- |
| [`show`](toast/show-event.md) | 提示出现在屏幕上 |
| [`close`](toast/close-event.md) | 提示收起：时间到了，或者调了 `cancel()` |

## 排队

系统一次只显示一条提示。`show()` 把提示放进系统的队列，前面的提示收起之后才轮到它。

- 一个 App 在队列里最多有 5 条提示，正在显示的那条也算。第 6 条的 `show()` 不报错，但系统不收它：它不显示，也不派发 `show` 和 `close`。
- 同一条提示正在排队或者正在显示时再调 `show()`，不会再显示一遍，它在队列里的位置也不变。
- 一条提示收起之后，可以再调 `show()` 显示一遍，用的是那时的 `text` 和 `duration`。

## 示例

### 点一下按钮，提示一句

从空白 App 开始：

```js
application.addEventListener('activitycreate', (e) => {
  const save = new TextView(e.activity);
  save.text = '保存';
  save.setTextSize(0, 48);
  save.addEventListener('click', () => {
    new Toast({ text: '已保存' }).show();
  });
  e.activity.setContentView(save);
});
```

**效果**：点「保存」，屏幕上出现一行「已保存」，约 2 秒后收起。快速连点几下，提示一条接一条地显示。

### 提示收起之后再做下一步

```js
const done = new Toast({ text: '上传完成', duration: 'long' });
done.addEventListener('close', () => {
  console.log('提示收起了');
});
done.show();
```

**效果**：屏幕上显示「上传完成」约 3.5 秒；收起之后控制台输出 `提示收起了`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `Toast.makeText(context, "已保存", Toast.LENGTH_SHORT)` | `new Toast({ text: '已保存' })`，不传 context |
| `Toast.LENGTH_SHORT`、`Toast.LENGTH_LONG` | `'short'`、`'long'` |
| `toast.setText("…")` | `toast.text = '…'` |
| `toast.setDuration(Toast.LENGTH_LONG)`、`getDuration()` | `toast.duration` |
| `toast.show()`、`toast.cancel()` | `toast.show()`、`toast.cancel()` |
| `toast.addCallback()` 的 `onToastShown()`、`onToastHidden()` | `show`、`close` 事件 |
| `setView()`、`getView()` | 没有：自定义视图的提示从 Android 11 起废弃，App 在后台时系统不显示它 |
| `setGravity()`、`setMargin()` 和对应的 getter | 没有：从 Android 11 起，它们对文字提示不起作用 |

## 参见

- [`EventTarget`](event-target.md)：加、移除监听器
- [`NotificationManager`](notification-manager.md)：要留在通知栏里、要用户点开的消息，发通知
