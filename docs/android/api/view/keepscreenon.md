---
type: reference
native: "android.view.View#setKeepScreenOn"
---

# `View`：`keepScreenOn` 属性

**`keepScreenOn`** 属性表示这个视图显示着的时候，屏幕会不会自己熄灭。播视频、看地图导航这类用户不碰屏幕也在看的页面，把它设成 `true`。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写，放进页面之后生效。
- 默认值：`false`。
- 是 `true` 时，只要这个视图在页面上、页面在前台显示着，过了系统设置的自动锁屏时间屏幕也不熄灭。视图从页面上拿下来、页面退到后台之后，屏幕照系统的设置熄灭。
- 只有 JS 自己会改它，所以没有变化事件。

### 写错时

没有写错的情况：写进去的值按 `Boolean()` 转换。写 `1` 得到 `true`，写 `''`、`null` 得到 `false`，写字符串 `'false'` 得到 `true`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const player = new FrameLayout();
  player.keepScreenOn = true;
  e.activity.contentView = player;
  console.log(player.keepScreenOn);
});
```

**效果**

- 控制台输出 `true`。
- 这个页面在前台时，放着不碰屏幕也不熄灭。

## 对应的 Android API

`View.setKeepScreenOn(boolean)`、`View.getKeepScreenOn()`，合成了一个可读写的属性。Java 里另一种写法是给窗口加 `WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON`，这里不单独给：把页面的内容视图的 `keepScreenOn` 设成 `true` 就是同样的效果。

## 参见

- [`View`](../view.md)
- [`screenBrightness`](../activity/screenbrightness.md)：页面在前台时的屏幕亮度
