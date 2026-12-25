---
type: reference
native: window rejectionhandled event
---

# `Application`：`rejectionhandled` 事件

**`rejectionhandled`** 事件在一个已经派发过 [`unhandledrejection`](unhandledrejection-event.md) 的 Promise 后来挂上了处理函数时派发。它由运行时自己派发，用来更正之前那次上报。

## 语法

```
application.addEventListener('rejectionhandled', (event) => { })
```

## 事件对象

[`PromiseRejectionEvent`](../promise-rejection-event.md)：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`reason`](../promise-rejection-event/reason.md) | `unknown` | 拒绝的原因 |
| [`promise`](../promise-rejection-event/promise.md) | `Promise` | 后来被处理的那个 Promise |

`target` 是 `application`。`cancelable` 是 `false`：调 `preventDefault()` 没有效果，也不报错。

## 什么时候派发

- 先派发过 `unhandledrejection` 的 Promise，之后用 `then()`、`catch()` 挂上处理拒绝的函数，或者被 `await`，就派发。
- 不是在挂处理函数的那一刻派发的。运行时把它排到任务队列的末尾：挂处理函数的那段代码、它后面的微任务都执行完之后，监听器才执行。
- 一个 Promise 只派发一次。后来再挂更多处理函数，不再派发。
- `unhandledrejection` 的监听器调没调 `preventDefault()`，都会派发。
- 在派发 `unhandledrejection` 之前就挂上了处理函数的，两个事件都不派发。在 `unhandledrejection` 的监听器里挂处理函数的，也不派发 `rejectionhandled`。
- 一直没有处理的 Promise，运行时不替它留着：不再被代码引用时会被回收，不会因为上报过而一直占着内存。

## 示例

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

**结果**

- 先派发 `unhandledrejection`，`reported` 里记下这个 Promise。
- 1 秒后挂上处理函数，随后控制台输出 `后来处理了 Error: 稍后再处理`，`reported` 里删掉它。

## 对应的 Android API

没有对应的系统 API。对应浏览器的 `window` 上的 `rejectionhandled` 事件。

## 参见

- [`unhandledrejection`](unhandledrejection-event.md)：没处理的拒绝
- [`PromiseRejectionEvent`](../promise-rejection-event.md)
- [统一处理错误](../../guides/handle-errors.md)
