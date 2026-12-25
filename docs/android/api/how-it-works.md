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

**界面建在页面上，页面由系统创建。** 页面（Activity）是系统为 App 创建的一个窗口，App 的界面显示在页面上。JS 不能自己创建页面。系统创建一个页面之后，在 [`application`](application.md) 上派发 `activitycreate` 事件，建界面的代码写在这个事件的回调里：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const root = new LinearLayout();
  root.orientation = 'vertical';
  const hello = new TextView();
  hello.text = 'Hello';
  hello.textSize = 24;
  root.addView(hello);
  activity.contentView = root;

  // 内容默认铺满整个屏幕，包括状态栏底下。按系统栏的高度往里缩
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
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
- **页面销毁前派发 `activitydestroy`。** 回调里页面和它的内容都还能用。回调结束后，页面上的视图变回[自由](native-classes.md#视图建出来是自由的)的，可以放进下一个页面。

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

JS 代码、界面的排版和绘制、触摸的处理，在同一个线程上依次执行。一段 JS 从开始到结束不会被别的代码打断。

这样安排有两个直接的结果。

**改界面立刻生效。** 给属性赋值之后马上读，得到的就是新值。同一段代码里对界面的所有修改，在这段代码结束之后一起显示，屏幕上不会出现只改了一半的画面。

**不需要处理并发。** 回调一个接一个执行，两个回调不会同时读写同一份数据。

**排版的结果在系统排完版之后才有。** 视图的位置和大小（[`frame`](view/frame.md)）由系统在下一次排版时算出，改完视图马上读，读到的还是上一次排版的结果，第一次排版之前是 `null`。要在排完之后做事，监听视图的 [`layoutchange`](view/layoutchange-event.md) 事件。要马上知道一个视图需要多大，用 [`measure()`](view/measure.md)：它当场量一次，返回量出的宽和高。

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
| 发起一次，得到一个结果 | `Promise` | `fetch()`、读文件、解码一张图、一次 [`animate()`](view/animate.md) |
| 会反复发生的通知 | 事件 | 点击、滚动、页面进入后台 |

没有回调参数，也没有 `onSuccess`、`onError` 这类属性。

## 事件

所有能发事件的对象都用同一套写法：`addEventListener(type, callback)` 注册监听器，`removeEventListener(type, callback)` 移除。同一个事件名下，同一个函数重复注册只算一次。

```js
const label = new TextView();
label.text = '点我';
label.addEventListener('click', (e) => {
  console.log(e.type, e.target === label);
});
```

**效果**：`label` 放进页面、被用户点击时，控制台输出 `click true`。

事件的行为有下面几条：

- **事件只派发给发生事件的那个对象。** 事件不会传给父视图，也没有捕获阶段。要知道一个视图被点了，就在这个视图上注册。
- **视图自由时就能加监听器。** 视图放进页面之后，监听器开始收到事件；拿下来再放回去，监听器还在。
- **大多数系统事件在事情发生之后执行回调，不能取消。** 点击、滚动、页面进入后台这类由系统引起的事件，运行时等当前正在进行的系统操作结束，再执行回调。`preventDefault()` 对它们没有效果，也不报错，事件对象的 `cancelable` 是 `false`。
- **少数事件当场派发。** 系统当场要 JS 给答案的（比如[输入框](edit-text.md)里改文字之前的 `beforeinput`，可以取消），以及 JS 必须跟着系统同一刻做事的（比如 `activitycreate`、跟着键盘动画的那几个事件），在系统做这件事的那一刻派发。这些事件在各自的页面上写明。
- **监听器里抛出的异常不影响别的监听器，也不会让 App 退出。** 同一个事件的其余监听器照常执行。异常在 [`application`](application.md) 上派发 `error`；没有监听器取消时，控制台输出以 `Uncaught` 开头的日志。
- **事件名是开放的。** 在任何对象上都可以监听任意名字。系统会派发的名字见各个类的文档；别的名字是自定义事件，只有自己用 `dispatchEvent()` 派发时才触发。事件名拼错时没有提示，监听器只是不被调用。

用 `dispatchEvent()` 自己派发的事件是同步的：`dispatchEvent()` 返回之前，所有监听器已经执行完。

## 原生对象

`View`、`TextView` 这些类的实例表示 Android 的原生对象。

- **视图建出来是自由的。** `new TextView()` 不收参数，这时还没有原生的视图。放进页面之后才在那个页面上建出来，拿下来又变回自由的。自由时也能读写属性。详见[原生类](native-classes.md#视图建出来是自由的)。
- **不用手动释放。** 没有任何引用之后，对象会被自动回收。
- **放进界面的对象不会被回收。** 加进父视图、写成页面的 `contentView` 之后，不需要另外保存引用。
- **加监听器不会让对象留下来。** 从界面上拿下来、又没有别处引用的对象会被回收，它的监听器一起消失。所以离开一个页面时，不需要逐个调 `removeEventListener()`。
- **同一个原生对象永远对应同一个 JS 对象。** 所以可以用 `===` 比较，比如 `view.parent === root`。
- **JS 的类可以继承原生类，但只在 JS 这一层。** `class Card extends TextView {}` 可以 `new`，放进页面时系统那边建的是一个普通的 `TextView`。子类覆写的方法系统不会来调。详见[原生类](native-classes.md#继承)。

## 写错了会怎样

写错的代码会得到明确的报错，不会静默地什么都不发生。

- 参数类型不对、少传必填的参数、给只读属性赋值，抛 `TypeError`。
- 数值超出允许的范围，抛 `RangeError`，比如 `addView(child, { index: -1 })`。
- 视图的树不对，抛 [`DOMException`](dom-exception.md)：把视图加成自己或自己祖先的子视图是 `HierarchyRequestError`，移除不是子视图的视图是 `NotFoundError`。
- 视图自由时调用要靠页面才能做的方法，抛 `DOMException` 的 `InvalidStateError`，比如自由的输入框调 `focus()`，报错是 `Failed to execute 'focus': the view is not attached to an activity`，引号里是方法名。
- 方法参数里的[枚举](enums.md)写了不认识的名字，抛 `TypeError`，报错里列出全部可用的名字。
- 参数通过了检查、系统还是不接受的，抛一个 `Error`：`name` 是系统给的异常名，`message` 是系统给的原因。比如 `AImageDecoder.decodeHeader()` 读一个不存在的文件，`Promise` 被拒绝，错误的 `name` 是 `'FileNotFoundException'`。
- 没被捕获的异常和没被处理的 `Promise` 拒绝不会让 App 退出。运行时把它们输出到控制台，App 继续运行。要统一处理，在 [`application`](application.md) 上监听 `error` 和 `unhandledrejection`。

有三处不抛：

- [颜色](colors.md)写错只输出警告，属性保持原来的颜色。
- 给枚举属性写了不认识的名字只输出警告，属性保持原来的值，警告里列出全部可用的名字。比如 `layout.orientation = 'diagonal'` 输出 `[Nacre] orientation has no value "diagonal"; expected one of: horizontal / vertical, ignored`。见[枚举](enums.md)。
- 属性名拼错不报错。`label.txet = 'Hi'` 只是在这个 JS 对象上多加了一个普通属性，界面不变。这类错误由类型检查发现：装上 `@nacrejs/types` 之后，编辑器会在这一行报错并提示正确的名字。

## 传进来的值怎么转换

给属性赋值、给方法传参数时，值的类型不必完全对。运行时按期望的类型转换，转换的结果就是 `Number()`、`Boolean()`、`String()` 的结果：

| 期望的类型 | 怎么转 | 例子 |
| --- | --- | --- |
| 数 | `Number(v)` | `view.paddingStart = '8'` 得到 8；`view.paddingEnd = null` 得到 0 |
| 整数（下标、个数） | `Number(v)` 后去掉小数部分 | `root.addView(child, { index: 1.9 })` 插到第 1 位 |
| 布尔 | 按真假值，和 `if (v)` 的判断相同 | `1` 得到 `true`；`'false'` 也得到 `true`，因为非空字符串为真 |
| 字符串 | `String(v)` | `label.text = 5` 得到 `'5'` |
| options 对象的成员 | 值是 `undefined` 等于没写这个成员；整个 options 传 `null` 等于传了空对象 | `{ index: undefined }` 等于 `{}` |

转不出合法的值时抛 `TypeError`：

```js
const view = new View();
view.paddingTop = 12.5;
try {
  // @ts-expect-error 类型检查不允许 undefined
  view.paddingTop = undefined;
} catch (err) {
  console.log(err instanceof TypeError);
}
console.log(view.paddingTop);
```

**结果**：控制台先输出 `true`，再输出 `12.5`。`paddingTop` 保持原来的值。`NaN`、`Infinity`、转不成数的字符串也是这样。

四点要注意：

- **`null` 赋给数字属性得到 0，不报错。** 因为 `Number(null)` 是 0。要表达「没有值」时，用文档里写明可以为 `null` 的属性。
- **`null` 和 `undefined` 赋给不可以为空的字符串属性，得到空字符串。** 比如 `label.text = null` 之后读回 `''`。
- **枚举不转换。** 给属性写了不认识的名字，属性保持原来的值，控制台输出一条警告；方法参数里写了不认识的名字，抛 `TypeError`。见[枚举](enums.md)。
- **原生对象不转换。** 要求传视图的地方传了别的东西，抛 `TypeError`。

类型定义（`@nacrejs/types`）比运行时严格：`view.paddingStart = '8'` 能运行，但类型检查会报错。推荐按类型定义写，传类型正确的值；转换规则的用处是让从输入框、存储里读出来的字符串和数字不经处理也能直接用。

## 长度的单位

屏幕上的长度都用 dp，不是像素。1 dp 在屏幕上占几个像素由设备决定。时间是毫秒，角度是度。见[单位](units.md)。

## 参见

- [`application`](application.md)：表示正在运行的这个 App，页面来和走的事件在它上面
- [`Activity`](activity.md)：页面，界面放在它上面
- [原生类](native-classes.md)：类名、自由和挂上、继承、四类成员
- [单位](units.md)
- [处理页面和它的生命周期](../guides/activities.md)
