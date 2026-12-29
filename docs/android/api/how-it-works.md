---
type: concept
---

# 运行时怎么工作

Nacre 是 Android 上的 JavaScript 运行时。App 的全部逻辑和界面由一份 JS 代码决定，运行时负责执行它，并把 Android 的视图和系统能力作为全局的类和对象提供给它。

下面的内容对所有 API 都成立，各页不再重复。

## 你的代码怎么被执行

**整个 App 的 JS 是一个文件。** 它在构建时打包进 App。运行时不会在执行过程中加载别的文件，源码里的 `import` 要先用打包工具（比如 esbuild）合成一个文件。

**App 的进程启动时执行一次。** 进程是系统为 App 开的一个运行环境。进程一启动，运行时就从头执行这个文件，这时还没有任何界面。进程一直活着，这个文件就不会再执行第二次。

**文件执行完，App 不会结束。** 顶层代码执行完之后，App 继续运行，等待事件、定时器和 `Promise` 的结果。顶层注册的监听器和变量在进程活着的期间一直有效。

**始终是严格模式。** 给只读属性赋值、使用没声明的变量，都会抛异常，不会静默失败。源码里不需要自己写 `'use strict'`。

**界面建在页面上，页面由系统创建。** 页面（[`Activity`](activity.md)）是系统为 App 创建的一个窗口，App 的界面显示在页面上。JS 不能自己创建页面。系统创建一个页面之后，在 [`application`](application.md) 上派发 `activitycreate` 事件，建界面的代码写在这个事件的回调里：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const root = new LinearLayout(activity);
  root.orientation = 'vertical';
  const hello = new TextView(activity);
  hello.text = 'Hello';
  hello.setTextSize(0, 64); // 64 px
  root.addView(hello);
  activity.setContentView(root);

  // 内容默认铺满整个屏幕，包括状态栏底下。按系统栏的 px 边衬设内边距
  root.addEventListener('insetschange', (ev) => {
    const insets = ev.insets.getInsets(WindowInsetsType.systemBars());
    root.setPadding(insets.left, insets.top, insets.right, insets.bottom);
  });
});
```

**效果**

- App 启动后，屏幕左上角、状态栏下面显示 `Hello`。
- 每个 App 都从这几行开始。

顶层适合做不涉及界面的事：读 App 的信息、读本地存储、发网络请求、注册监听器。回调里那几行各自的含义见 [`Activity`](activity.md)、[`LinearLayout`](linear-layout.md)、[`TextView`](text-view.md) 和[避开系统栏和刘海](../guides/window-insets.md)。

## 页面会来，也会走

页面的生命和 App 的进程不一样长：

- **进程先于页面。** 文件顶层执行时，一个页面都没有。系统在文件执行完之后才创建第一个页面，所以顶层注册的 `activitycreate` 监听器一定收得到。
- **页面关了，运行时照常运行。** 用户按返回关掉最后一个页面之后，定时器、网络请求照常进行，直到系统结束这个进程。
- **再打开是新的页面，文件不再执行。** 进程还在时，用户从桌面再点开 App，系统创建一个新的页面，派发一次新的 `activitycreate`。所以界面要在 `activitycreate` 里建，不能只在顶层建一次。
- **页面销毁前派发 `activitydestroy`。** 回调里页面和它的内容都还能用。

页面的生命周期、返回键、配置变化的写法见指南[处理页面和它的生命周期](../guides/activities.md)。

## 有什么

- 完整的 JS 标准库：`Promise`、`Map`、`JSON`、类型化数组、迭代器等
- `console`、[定时器](timers.md)（`setTimeout` 等）、[`performance`](performance.md)、[`crypto`](crypto.md)、[`Intl.NumberFormat`](intl.md)、[`Intl.DateTimeFormat`](intl-date.md)、[`Intl.PluralRules`](intl-plural.md)、[`requestAnimationFrame()`](request-animation-frame.md)
- 网络：[`fetch`](fetch.md)、[`URL`](url.md)、[`WebSocket`](websocket.md)
- [文字、字节和深拷贝](web-globals.md)：`TextEncoder`、`TextDecoder`、`btoa`、`atob`、`structuredClone`
- 事件：[`EventTarget`](event-target.md)、`addEventListener()`
- 错误：[`DOMException`](dom-exception.md)
- Android 的原生类：`View`、`TextView`、`LinearLayout` 等，直接用 Java 的类名

能用的原生类只有 [API 总览](README.md)里列出的那些。没列出的 Java 类在 JS 里不存在，读它的名字会抛 `ReferenceError`。

## JS 和界面在同一个线程上

JS 代码、界面的排版和绘制、触摸的处理，在同一个线程（Android 主线程 Looper）上依次执行。一段 JS 从开始到结束不会被别的代码打断。

这样安排有两个直接的结果。

**改界面立刻生效。** 给属性赋值之后马上读，得到的就是新值。同一段代码里对界面的所有修改，在这段代码结束之后一起显示，屏幕上不会出现只改了一半的画面。

**不需要处理并发。** 回调一个接一个执行，两个回调不会同时读写同一份数据。

**排版的结果在系统排完版之后才有。** 视图的位置和大小（`left`、`top`、`width`、`height`）由系统在布局时算出，改完视图马上读，读到的还是上一次布局的结果。要在布局完成时做事，监听视图的 `layout` 事件。

### 和界面无关的大量计算

一段 JS 从开始到结束是连续执行的，这期间屏幕不刷新，触摸在它结束之后才被处理。受影响的是和界面无关、一次执行很久的计算，比如解析一份很大的数据、对上万条记录排序。

这类计算拆成小块，用定时器分几次做，每一块之间屏幕照常刷新：

```js
/** @type {number[]} */
const items = [];
for (let i = 0; i < 100000; i++) items.push(i);

let sum = 0;
let index = 0;

function step() {
  // 每次只处理 2000 条
  const end = Math.min(index + 2000, items.length);
  for (; index < end; index++) sum += items[index];

  if (index < items.length) {
    setTimeout(step, 0);
  } else {
    console.log('算完了', sum);
  }
}
step();
```

**结果**：十万条数据分 50 次处理完，控制台输出 `算完了 4999950000`。

同时到期的定时器很多时，运行时连续执行最多 8 毫秒就先让屏幕刷新、处理触摸，剩下的在下一轮继续。定时器的一次回调执行超过 50 毫秒时，运行时在控制台输出一条警告，报出实际的毫秒数：

```
Timer callback blocked the main thread for 83 ms; this frame will drop
```

看到这条警告，就把那个回调里的工作再拆小。

## 耗时的操作在后台执行

网络请求、读写文件、图片解码这类操作由运行时在后台执行，做完再把结果交回 JS。等待期间 JS 可以继续做别的事，界面照常响应。

这些 API 都返回 `Promise`：

```js
const res = await fetch('https://httpbin.org/get');
const data = await res.json();
console.log(typeof data);
```

**结果**：请求完成后控制台输出 `object`。从发出请求到拿到结果的这段时间，界面可以正常操作。

## 两种异步：Promise 和事件

| 情况 | 形式 | 例子 |
| --- | --- | --- |
| 发起一次，得到一个结果 | `Promise` | `fetch()`、读文件、解码一张图、一次 `view.animate()` |
| 会反复发生的通知 | 事件 | 点击、滚动、页面进入后台 |

## 事件

所有能发事件的对象都继承自 [`EventTarget`](event-target.md)，用同一套写法：`addEventListener(type, callback)` 注册监听器，`removeEventListener(type, callback)` 移除。同一个事件名下，同一个函数重复注册只算一次。

```js
application.addEventListener('activitycreate', (e) => {
  const label = new TextView(e.activity);
  label.text = '点我';
  label.isClickable = true;
  label.addEventListener('click', (ev) => {
    console.log(ev.type, ev.target === label);
  });
  e.activity.setContentView(label);
});
```

**效果**：`label` 放进页面、被用户点击时，控制台输出 `click true`。

事件的行为有下面几条：

- **事件只派发给发生事件的那个对象。** 事件不会向父视图冒泡，也没有捕获阶段。
- **异步事件与同步事件。** 多数通知事件（如 `click`、`start`、`resume`、`back`、`available`）投递到主线程下一轮执行，不可取消（`cancelable === false`）；少数需要即时响应或与系统同一帧协作的事件（如 `layout`、`scroll`、`input`、`editoraction`、`touchstart`/`touchmove`/`touchend`/`touchcancel`、`touchintercept`、`longclick`、`insetschange`、`activitycreate`、`activitydestroy`、窗口边衬动画的四个事件）同步派发，其中部分（如 `touchstart`、`touchintercept`、`longclick`、`editoraction`）支持 `preventDefault()`。
- **监听器里抛出的异常不影响别的监听器，也不会让 App 退出。** 同一个事件的其余监听器照常执行。异常在 [`application`](application.md) 上派发 `error`；没有监听器取消时，控制台输出以 `Uncaught` 开头的日志。
- **事件名是开放的。** 自己用 `dispatchEvent()` 派发的事件是同步的：`dispatchEvent()` 返回之前，所有监听器已经执行完。

## 原生对象

`View`、`TextView` 这些类的实例在构造时就包装了 Android 的原生对象：

- **构造需要 `Activity`。** 所有视图类的构造函数都要传 `activity`，省略或传错类型抛 `TypeError`。
- **不用手动释放。** 没有任何 JS 引用且已从视图树摘除后，对象会被自动回收。
- **同一个原生对象永远对应同一个 JS 对象。** 可以用 `===` 比较，比如 `root.getChildAt(0) === label`。
- **JS 的类可以继承具体原生类，但只在 JS 这一层。** 系统不回调子类覆写的原生方法，详见[原生类](native-classes.md#继承与自定义数据)。

## 写错了会怎样

- 参数类型不对、少传必填参数、给只读属性赋值或调用私有/抽象构造函数，抛 `TypeError`。
- 数值超出允许范围，抛 `RangeError`（例如 `activity.screenBrightness = 1.5`）。
- 操作状态不合法或树关系错误，抛 [`DOMException`](dom-exception.md)（如销毁后的 `Activity` 调 `finish()` 抛 `InvalidStateError`）。
- 枚举属性写入不认识的名字时，部分属性（如 `LinearLayout.orientation`、`Activity.requestedOrientation`、`Activity.softInputAdjust`、`ViewGroup.touchIntercept`）会在控制台输出 `[Nacre]` 警告并保持原值，方法参数或部分属性写错枚举值则抛 `TypeError`，见[枚举](enums.md)。
- 没被捕获的异常和没被处理的 `Promise` 拒绝不会让 App 退出，可在 [`application`](application.md) 上监听 `error` 和 `unhandledrejection`。

## 长度的单位

屏幕上的长度都使用**原生物理像素（`px`）**，不做隐式 `dp` 缩放。需要按 `dp` 换算时乘以 `activity.density`。时间通常是毫秒（`Choreographer` 为纳秒），角度是度。见[单位](units.md)。

## 参见

- [`application`](application.md)：表示正在运行的这个 App，页面来和走的事件在它上面
- [`Activity`](activity.md)：页面，界面放在它上面
- [原生类](native-classes.md)：类名、构造函数、布局参数、继承
- [单位](units.md)
- [处理页面和它的生命周期](../guides/activities.md)
