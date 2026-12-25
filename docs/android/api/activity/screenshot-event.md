---
type: reference
native: "android.app.Activity#registerScreenCaptureCallback"
---

# `Activity`：`screenshot` 事件

**`screenshot`** 事件在用户截屏时派发：页面显示着的时候，用户用系统的方式截了屏。Android 14 起才有。

## 语法

```
activity.addEventListener('screenshot', (event) => { })
```

## 事件对象

普通的 [`Event`](../event.md)，不带别的字段，也不带截下来的图。`target` 是页面。`cancelable` 是 `false`，`preventDefault()` 没有效果：截屏已经截了，挡不住。

不想让页面的内容出现在截屏里，用 [`isSecure`](issecure.md)。

## 什么时候派发

- 用户截屏之后派发，回调在截屏发生之后稍晚一点执行。
- 只认系统的截屏：用户按手机的截屏按键，或者点系统界面上的截屏按钮。在 Pixel 6（Android 17）上用系统的截屏键验过。用电脑上的调试命令截的屏不派发。
- 只在这个页面显示着的时候派发。App 在后台时截屏不派发。
- 有 `screenshot` 监听器时，用户每次截屏，系统都会显示一条提示，告诉用户这个 App 发现了截屏。所以只在需要知道截屏的界面上加监听器，离开那个界面时拿掉。拿掉最后一个监听器之后，系统不再为这个页面发现截屏；再加一个，又能收到。
- 页面销毁之后不再派发。

### Android 13 及以下

Android 13 及以下没有这个事件。加监听器不报错、不打警告，事件不会来。要知道收不收得到，先判断 `Build.VERSION.SDK_INT >= 34`（见 [`Build.VERSION`](../build/version.md)）。

### 要声明的权限

要在 `nacre.config.json` 的 `permissions` 里声明 `android.permission.DETECT_SCREEN_CAPTURE`。它是装上 App 就有的权限：不弹对话框，不用 [`requestPermissions()`](requestpermissions.md) 申请。

```json
{
  "permissions": ["android.permission.DETECT_SCREEN_CAPTURE"]
}
```

没有声明时，在 Android 14 起的手机上给页面加第一个 `screenshot` 监听器，控制台输出一条警告，事件不会来：

```
[Nacre] screenshot: the App does not declare android.permission.DETECT_SCREEN_CAPTURE (add it to nacre.config.json's permissions); the event will not be sent
```

## 示例

两段代码都要先在 `nacre.config.json` 里声明上面的权限。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  if (Build.VERSION.SDK_INT < 34) return;
  activity.addEventListener('screenshot', () => {
    console.log('用户截屏了');
  });
});
```

**效果**：页面显示着时用户截屏，控制台输出 `用户截屏了`。Android 13 及以下什么都不输出。

只在显示付款码的时候关心截屏：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const code = new TextView();
  code.text = '付款码 1234 5678';
  const warn = () => {
    console.log('付款码被截屏了，提醒用户不要发给别人');
  };

  activity.contentView = code;
  activity.addEventListener('screenshot', warn);
  setTimeout(() => {
    activity.removeEventListener('screenshot', warn);
    activity.contentView = null;
  }, 60000);
});
```

**效果**：付款码显示的 60 秒里截屏，控制台输出 `付款码被截屏了，提醒用户不要发给别人`；60 秒后付款码拿掉，再截屏不输出。

## 对应的 Android API

`Activity.registerScreenCaptureCallback(executor, callback)` 和 `unregisterScreenCaptureCallback(callback)`，回调是 `Activity.ScreenCaptureCallback.onScreenCaptured()`。Java 要自己在 `onStart()` 里登记、`onStop()` 里取消；这里加监听器就是登记，拿掉最后一个监听器就是取消。

## 参见

- [`isSecure`](issecure.md)：不让页面出现在截屏里
- [`Build.VERSION`](../build/version.md)：系统的 API 级别
- [配置 App](../../guides/project-config.md#声明权限)：在 `nacre.config.json` 里声明权限
