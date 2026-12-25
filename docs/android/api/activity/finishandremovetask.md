---
type: reference
native: "android.app.Activity#finishAndRemoveTask"
---

# `Activity`：`finishAndRemoveTask()` 方法

**`finishAndRemoveTask()`** 方法关掉页面，并把它所在的任务从「最近使用的应用」里拿掉。任务是什么，见 [`finish()`](finish.md)。

## 语法

```
finishAndRemoveTask()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

**`DOMException`**

页面已经销毁时调用，抛 `InvalidStateError`：`Failed to execute 'finishAndRemoveTask' on 'Activity': the activity has been destroyed`。

## 说明

- 不当场关。调用返回之后，系统销毁页面，[`application`](../application.md) 上派发 [`activitydestroy`](../application/activitydestroy-event.md)。
- 「最近使用的应用」里不再有这个 App 的卡片。
- 和 [`finish()`](finish.md) 一样，运行时照常运行；用户再打开 App 时派发一次新的 [`activitycreate`](../application/activitycreate-event.md)，`main.js` 不再执行。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const quit = new TextView();
  quit.text = '退出';
  quit.textSize = 24;
  quit.addEventListener('click', () => activity.finishAndRemoveTask());
  activity.contentView = quit;
});
```

**效果**：用户点「退出」，页面关掉，屏幕回到桌面，「最近使用的应用」里也没有这个 App。

## 对应的 Android API

`Activity.finishAndRemoveTask()`。

## 参见

- [`finish()`](finish.md)：关掉页面，任务留着
- [`moveTaskToBack()`](movetasktoback.md)：退到后台，不关页面
- [`activitydestroy`](../application/activitydestroy-event.md)
