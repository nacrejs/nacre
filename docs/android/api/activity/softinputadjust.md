---
type: reference
native: "android.view.WindowManager.LayoutParams#softInputMode"
---

# `Activity`：`softInputAdjust` 属性

**`softInputAdjust`** 属性表示软键盘弹出时，系统要不要把整个页面往上推，好让拿到焦点的输入框露出来。

由 JS 自己让开键盘（比如让输入栏跟着键盘移动）时，设成 `'resize'`，系统就不推了。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'unspecified'` | 由系统选：页面里有看得见的可滚动的视图时当 `'resize'`，没有时当 `'pan'` |
| `'resize'` | 不推。页面也不变矮，只是窗口边衬里的 [`ime`](../window-insets/ime.md) 变了 |
| `'pan'` | 把整个页面往上推，推到光标那一行露出来 |
| `'nothing'` | 不推 |

- 可读：是。读回的是写进去的值。
- 可写：是。
- 默认值：`'unspecified'`。
- 只有 JS 自己会改它，所以没有变化事件。
- 不论设成哪个，键盘弹出、收起时窗口边衬都照样变，[`windowinsetschange`](windowinsetschange-event.md) 和四个 `windowinsetsanimation…` 事件都照样派发。
- 页面销毁之后照样能读能写，读回最后写进去的值，但不再起作用。

在 Pixel 6（Android 17，Gboard）上量的：一个页面最底下放一个输入框，页面里没有可滚动的视图，点输入框弹出键盘：

| 取值 | 整个页面在屏幕上的 y（dp） | 输入框的 y（dp） |
| --- | --- | --- |
| `'unspecified'` | 0 → −287.2 | 826.3 → 539.0 |
| `'pan'` | 0 → −287.2 | 826.3 → 539.0 |
| `'resize'` | 不动 | 不动 |
| `'nothing'` | 不动 | 不动 |

- 推的时候只推到光标露出来：键盘的上沿在 568 dp，输入框的上沿推到 539 dp，输入框的下半截还压在键盘下面。想让整个输入栏露出来，设成 `'resize'`，按窗口边衬自己挪。
- `'resize'` 时整个页面的高还是 914.3 dp，和键盘收起时一样。
- 页面里有可滚动的视图时，`'unspecified'` 按 `'resize'` 处理。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] softInputAdjust has no value "scroll"; expected one of: unspecified / resize / pan / nothing, ignored
```

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.softInputAdjust = 'resize';
  console.log(activity.softInputAdjust);
});
```

**结果**：控制台输出 `resize`。之后这个页面上弹出键盘时，系统不推页面，由 JS 按窗口边衬自己挪。让输入栏跟着键盘一帧一帧移动的完整写法见 [`WindowInsetsAnimation`](../window-insets-animation.md#输入栏跟着键盘移动) 的示例。

## 对应的 Android API

窗口参数 `WindowManager.LayoutParams.softInputMode` 里管调整的那几位，`SOFT_INPUT_ADJUST_*` 去掉前缀：`SOFT_INPUT_ADJUST_RESIZE` 写成 `'resize'`，其余同理。Java 在清单的 `android:windowSoftInputMode` 或者 `Window.setSoftInputMode()` 里设，这里在页面上直接写。`SOFT_INPUT_ADJUST_RESIZE` 在 Java 里标了废弃（铺满全屏的窗口不再变矮），但它仍是「不推」的那个值。

## 参见

- [`windowinsetschange`](windowinsetschange-event.md)：边衬变了
- [`WindowInsetsAnimation`](../window-insets-animation.md)：键盘弹出、收起时逐帧的边衬
- [跟着键盘移动界面](../../guides/keyboard.md)
