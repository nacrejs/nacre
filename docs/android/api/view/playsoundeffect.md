---
type: reference
native: "android.view.View#playSoundEffect"
---

# `View`：`playSoundEffect()` 方法

**`playSoundEffect()`** 方法播放一种系统的提示音，比如点击声。

## 语法

```
playSoundEffect(soundConstant)
```

### 参数

**`soundConstant`**

播哪种声音，下面的字符串之一。每种声音对应一个使用场合，具体是什么声音由系统决定。

| 取值 | 使用场合 |
| --- | --- |
| `'click'` | 点了一下 |
| `'navigationLeft'` | 用键盘或遥控器的方向键把焦点往左移 |
| `'navigationUp'` | 把焦点往上移 |
| `'navigationRight'` | 把焦点往右移 |
| `'navigationDown'` | 把焦点往下移 |
| `'navigationRepeatLeft'` | 按住方向键不放，焦点连续往左移。从 Android 12 起才有 |
| `'navigationRepeatUp'` | 焦点连续往上移。从 Android 12 起才有 |
| `'navigationRepeatRight'` | 焦点连续往右移。从 Android 12 起才有 |
| `'navigationRepeatDown'` | 焦点连续往下移。从 Android 12 起才有 |

Android 11 上，写「从 Android 12 起才有」的那几个抛 `TypeError`。

### 返回值

无（`undefined`）。

### 异常

先查参数，再查视图在不在页面上：参数写错时，视图自由也抛 `TypeError`。

**`TypeError`**

- 没传参数：`Failed to execute 'playSoundEffect' on 'View': 1 argument required, but only 0 present.`
- 名字不认识，比如 `'beep'`。报错列出这台手机上全部可用的名字，在 Android 12 及以上是：

  ```
  playSoundEffect has no value "beep"; expected one of: click / navigationLeft / navigationUp / navigationRight / navigationDown / navigationRepeatLeft / navigationRepeatUp / navigationRepeatRight / navigationRepeatDown
  ```

**`DOMException`**

视图自由时调用，抛 `InvalidStateError`：`Failed to execute 'playSoundEffect': the view is not attached to an activity`。

## 说明

- 视图的 [`isSoundEffectsEnabled`](issoundeffectsenabled.md) 是 `false`，或者用户在系统设置里关了触摸提示音时，不出声，也不报错。
- 用户点了一个有 [`click`](click-event.md) 监听器的视图时，系统自己会播点击声，不用再调它。它用在系统不会自己出声的地方，比如用触摸事件自己判断出来的点击、滑动翻页。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const pager = new FrameLayout();
  e.activity.contentView = pager;
  console.log(pager.playSoundEffect('click'));
});
```

**效果**：控制台输出 `undefined`。系统设置里开着触摸提示音时，手机播一下点击声。

```js
const free = new View();
try {
  free.playSoundEffect('click');
} catch (err) {
  if (err instanceof DOMException) console.log(err.name);
}
```

**结果**：控制台输出 `InvalidStateError`：`free` 没放进页面。

## 对应的 Android API

`View.playSoundEffect(int)`。声音是 `SoundEffectConstants` 的常量，写成首字母小写的驼峰字符串（`NAVIGATION_LEFT` → `'navigationLeft'`）。Java 在视图没放进窗口时什么都不做；这里抛 `InvalidStateError`。

## 参见

- [`isSoundEffectsEnabled`](issoundeffectsenabled.md)：点击时播不播点击声
- [`performHapticFeedback()`](performhapticfeedback.md)：震动一下
- [`click` 事件](click-event.md)
