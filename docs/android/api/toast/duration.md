---
type: reference
native: "android.widget.Toast#setDuration"
---

# `Toast`：`duration` 属性

**`duration`** 属性是提示在屏幕上显示多久。

## 值

字符串，下面两个之一：

| 值 | 效果 |
| --- | --- |
| `'short'` | 显示约 2 秒 |
| `'long'` | 显示约 3.5 秒 |

从 [`show`](show-event.md) 事件到 [`close`](close-event.md) 事件比这长一点，多出来的是出现和收起的动画：在 Pixel 6（Android 17）上实测 `'short'` 约 2.6 秒，`'long'` 约 4.1 秒。

- 可读：是。读回的是写进去的值。
- 可写：是。随时能写。
- 默认值：`'short'`。
- 调 [`show()`](show.md) 时交给系统。提示正在显示时改它，正在显示的那条不变；下一次 `show()` 才用新的时长。
- 时长从提示出现开始算，不包括排队等的时间。
- 打开了读屏这类无障碍服务时，系统可能按用户的设置把提示显示得更久。

### 写错时

不是上面两个名字的值（包括 `null`、`undefined`）不生效，值保持不变，控制台打一条警告：

```
[Nacre] duration has no value "medium"; expected one of: short / long, ignored
```

## 示例

```js
const notice = new Toast({ text: '已切换到离线模式' });
console.log(notice.duration);
notice.duration = 'long';
console.log(notice.duration);
notice.show();
```

**效果**：控制台先输出 `short`，再输出 `long`；屏幕上显示这条提示约 3.5 秒。

## 对应的 Android API

`Toast.setDuration(int)` 和 `getDuration()`。Java 的 `LENGTH_SHORT`、`LENGTH_LONG` 在 JS 里是 `'short'`、`'long'`。Java 收别的整数时按 `LENGTH_SHORT` 显示；JS 里写错的值不生效。

## 参见

- [`text`](text.md)：显示的文字
- [`close`](close-event.md) 事件：提示收起了
