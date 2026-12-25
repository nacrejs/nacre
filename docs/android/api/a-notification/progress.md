---
type: reference
native: "android.app.Notification.Builder#setProgress"
---

# `ANotification`：`progress` 属性

**`progress`** 只读属性是通知上的进度条：一共多少、做完了多少，或者一个不知道还要多久的、一直在动的进度条。`null` 是没有进度条。

## 值

一个冻结的对象，或者 `null`。对象有三个成员：

| 成员 | 类型 | 意思 |
| --- | --- | --- |
| `max` | 整数，0 到 2147483647 | 一共多少 |
| `progress` | 整数，0 到 `max` | 做完了多少 |
| `indeterminate` | 布尔值 | `true`：不知道进度，进度条一直在动，不看 `max` 和 `progress` |

- 可读：是。读回构造时写的值：数照 `Number()` 转换、向零取整之后的，没给的 `progress` 是 `0`，`indeterminate` 是 `false`。同一个 `ANotification` 每次读到同一个对象。
- 可写：否。给它赋值抛 `TypeError`；对象是冻结的，不能改。
- 默认 `null`：没有进度条。
- `max` 和 `progress` 是比例，没有单位：`{ max: 100, progress: 30 }` 和 `{ max: 10, progress: 3 }` 画出来一样长。

要让进度条往前走，用同一个 `id` 和 `tag` 发一条新的通知替换它，并设 [`onlyAlertOnce`](onlyalertonce.md)，不然每更新一次就提醒一次。

### 写错时

构造时写错，抛异常：

- 不是对象：`TypeError: Failed to construct 'ANotification': options.progress must be an object, got 50`
- 没给 `max`，或者 `max`、`progress` 转不成有限的数：`TypeError: Failed to construct 'ANotification': options.progress.max: expected a finite number, got undefined`
- `max` 是负数或者太大：`RangeError: Failed to construct 'ANotification': options.progress.max must be between 0 and 2147483647, got -1`
- `progress` 不在 0 到 `max` 之间：`RangeError: Failed to construct 'ANotification': options.progress.progress must be between 0 and 100, got 150`（`max` 是 100 时）

## 示例

### 下载进度

```js
const n = new ANotification({
  channelId: 'downloads',
  contentTitle: '正在下载 report.pdf',
  progress: { max: 100, progress: 45 },
  onlyAlertOnce: true,
  ongoing: true,
});
console.log(JSON.stringify(n.progress));
```

**结果**：控制台输出 `{"max":100,"progress":45,"indeterminate":false}`。

### 不知道要多久

```js
const n = new ANotification({
  channelId: 'downloads',
  contentTitle: '正在准备',
  progress: { max: 0, indeterminate: true },
});
console.log(n.progress?.indeterminate);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`Notification.Builder.setProgress(int max, int progress, boolean indeterminate)`。三个参数写成一个对象；Java 用 `setProgress(0, 0, false)` 去掉进度条，这里是 `progress: null`。

## 参见

- [`onlyAlertOnce`](onlyalertonce.md)
- [`ongoing`](ongoing.md)
- [`notify()`](../notification-manager/notify.md)：替换同一个 `id` 和 `tag` 的通知
