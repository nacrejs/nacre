---
type: reference
native: "android.view.WindowManager.LayoutParams#FLAG_SECURE"
---

# `Activity`：`isSecure` 属性

**`isSecure`** 属性表示页面的窗口是不是安全窗口。安全窗口的内容不出现在截屏和录屏里，也不显示在系统认为不安全的外接显示器上。显示密码、验证码、银行卡号的页面用它。

## 值

布尔值。

- 可读：是。
- 可写：是。
- 默认值：`false`。
- `true`：截屏里这个窗口是黑的。录屏里也是黑的，「最近使用的应用」里这个页面的缩略图也不显示内容。
- `false`：截屏、录屏照常显示窗口的内容。
- 只有 JS 自己会改它，所以没有变化事件。
- 页面销毁之后照样能读能写，读回最后写进去的值，但不再起作用。

### 写错时

没有写错的情况：写进去的值按 `Boolean()` 转换。写 `1` 得到 `true`，写 `0`、`''`、`null` 得到 `false`，写字符串 `'false'` 得到 `true`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.isSecure = true;
  console.log(activity.isSecure);
});
```

**效果**

- 控制台输出 `true`。
- 在这个页面上截屏，截出来的图是黑的。

## 对应的 Android API

窗口参数的 `WindowManager.LayoutParams.FLAG_SECURE`。Java 用 `getWindow().addFlags(FLAG_SECURE)` 打开、`clearFlags(FLAG_SECURE)` 关掉，读的时候查 `getWindow().getAttributes().flags`；这里是页面上一个可读写的布尔属性。

## 参见

- [`screenBrightness`](screenbrightness.md)：页面在前台时的屏幕亮度
- [`Activity`](../activity.md)
