# 统一处理错误

这一篇讲怎么在一个地方接住 App 里所有没被捕获的异常和没被处理的 `Promise` 拒绝。用到 [`application`](../api/application.md) 上的两个事件：[`error`](../api/application/error-event.md) 和 [`unhandledrejection`](../api/application/unhandledrejection-event.md)，事件对象分别是 [`ErrorEvent`](../api/error-event.md) 和 [`PromiseRejectionEvent`](../api/promise-rejection-event.md)。

没被捕获的异常不会让 App 退出：抛出异常的那一段代码停止执行，其余部分照常运行，监听器还在，定时器照常触发，界面可以继续操作。见[运行时怎么工作](../api/how-it-works.md#写错了会怎样)。

## 推荐的做法

- **两个事件的监听器写在 `main.js` 的最前面，交给同一个函数处理。** 排在它们前面的顶层代码抛出的异常，它们收不到。
- **不用把回调包起来。** 事件监听器里抛出的异常也派发 `error`，所以 `activitycreate` 的回调、点击的回调里出的错，同样进这个函数。
- **顶层代码尽量少，界面放在 `activitycreate` 里建。** `main.js` 在进程启动时只执行一次。顶层抛出异常时，这一行之后的顶层代码不再执行；如果 `activitycreate` 的监听器排在后面、没注册上，之后来的每个页面都是空白的，直到进程被系统结束。
- **要不要 `preventDefault()`，看你自己的处理有没有替代默认日志。** `preventDefault()` 取消的只是运行时输出的那条默认日志。异常已经发生，被中断的代码不会恢复执行。

## 第一个错误处理

从空白 App 开始：

```js
/** @param {unknown} reason */
function report(reason) {
  console.error('出错了', String(reason));
}

application.addEventListener('error', (e) => {
  report(e.error);
  e.preventDefault();
});
application.addEventListener('unhandledrejection', (e) => {
  report(e.reason);
  e.preventDefault();
});

application.addEventListener('activitycreate', (e) => {
  const label = new TextView();
  label.text = '界面建好了';
  label.paddingTop = 80;
  e.activity.contentView = label;
  throw new Error('建界面时出错');
});
```

**效果**

- 页面上显示「界面建好了」。`throw` 之前的代码已经执行完，内容照常显示。
- 控制台输出 `出错了 Error: 建界面时出错`。调了 `preventDefault()`，所以没有以 `Uncaught` 开头的那条默认日志。
- App 继续运行。

监听器抛出异常时，`application` 上当场派发 `error`，同一个事件的其余监听器照常执行，调 `dispatchEvent()` 的地方不会收到这个异常。

> **注意**：`error` 的监听器自己抛出异常时，运行时不会为它再派发一次 `error`，只向控制台输出默认日志。

## 看出错的位置

```js
application.addEventListener('error', (e) => {
  console.log('出错位置', e.filename, e.lineno);
  console.log('是 Error 对象吗', e.error instanceof Error);
  e.preventDefault();
});

setTimeout(() => {
  throw new Error('定时器里没人接的异常');
}, 0);
```

**效果**

- 控制台输出 `出错位置 main.js` 加上 `throw` 那一行的行号。
- 控制台输出 `是 Error 对象吗 true`。
- 因为调了 `preventDefault()`，运行时不再输出默认的错误日志。不调时，运行时输出一条错误级别的日志，第一行是 `Uncaught Error: 定时器里没人接的异常`，下面是出错的位置和调用栈。

[`filename`](../api/error-event/filename.md) 和 [`lineno`](../api/error-event/lineno.md) 指向打包后的 `main.js`，不是打包前的源文件。要找到出错的代码，打开打包产物看这一行。[`message`](../api/error-event/message.md) 是一行摘要，包含异常的说明。

`error` 的事件对象可以取消：`cancelable` 是 `true`，调了 `preventDefault()` 之后 `defaultPrevented` 是 `true`。

## 接住没处理的 Promise 拒绝

```js
application.addEventListener('unhandledrejection', (e) => {
  console.log('没处理的拒绝', String(e.reason));
  e.preventDefault();
});

Promise.reject(new Error('没人接的拒绝'));
```

**效果**

- 控制台输出 `没处理的拒绝 Error: 没人接的拒绝`。
- 因为调了 `preventDefault()`，运行时不再输出默认日志。不调时，运行时输出一条错误级别的日志，开头是 `Uncaught (in promise)`，后面是拒绝的原因。

事件对象的 [`promise`](../api/promise-rejection-event/promise.md) 就是被拒绝的那个 `Promise`，[`reason`](../api/promise-rejection-event/reason.md) 是拒绝的原因。

`async` 函数里抛出、没人 `await` 的异常也走这里。同一轮里就挂上了处理函数的拒绝不会被上报。运行时把上报排到任务队列的末尾，拒绝之后用 `setTimeout(fn, 0)` 补挂处理函数也来得及。

## 上报之后又处理了

一个 Promise 先被当成没处理的拒绝上报了，后来又挂上了处理函数，运行时在 `application` 上再派发一次 [`rejectionhandled`](../api/application/rejectionhandled-event.md)。上报到自己服务器的错误，可以用它撤回。

```js
const reported = new Map();
application.addEventListener('unhandledrejection', (e) => {
  reported.set(e.promise, String(e.reason));
  e.preventDefault();
});
application.addEventListener('rejectionhandled', (e) => {
  console.log('后来处理了', reported.get(e.promise));
  reported.delete(e.promise);
});

const p = Promise.reject(new Error('稍后再处理'));
setTimeout(() => p.catch(() => {}), 1000);
```

**效果**

- 先派发 `unhandledrejection`。
- 1 秒后挂上处理函数，随后控制台输出 `后来处理了 Error: 稍后再处理`。

`rejectionhandled` 不能取消，一个 Promise 只派发一次。

## 把错误发到自己的服务器

```js
/** @param {string} kind @param {unknown} reason */
function send(kind, reason) {
  const body = JSON.stringify({
    kind,
    message: String(reason),
    stack: reason instanceof Error ? reason.stack : null,
    version: application.versionName,
  });
  fetch('https://example.com/errors', { method: 'POST', body }).catch(() => {});
}

application.addEventListener('error', (e) => send('error', e.error));
application.addEventListener('unhandledrejection', (e) => send('rejection', e.reason));
```

**效果**：每个没被捕获的异常和没被处理的拒绝，都以一个 POST 请求发到 `https://example.com/errors`，带上 App 的版本名。没调 `preventDefault()`，控制台照样有默认日志。

`fetch()` 后面接了 `.catch()`：发送失败时不会再产生一个没被处理的拒绝，也就不会再进 `unhandledrejection`、形成循环。

## 参见

- [`error`](../api/application/error-event.md)、[`ErrorEvent`](../api/error-event.md)
- [`unhandledrejection`](../api/application/unhandledrejection-event.md)、[`rejectionhandled`](../api/application/rejectionhandled-event.md)、[`PromiseRejectionEvent`](../api/promise-rejection-event.md)
- [运行时怎么工作](../api/how-it-works.md#写错了会怎样)：哪些写错会抛、抛什么
- [`DOMException`](../api/dom-exception.md)：运行时抛的带名字的错误
- [定时器](../api/timers.md)：`unhandledrejection` 的上报时机和它有关
