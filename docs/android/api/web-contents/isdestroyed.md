---
type: reference
---

# `WebContents`：`isDestroyed()` 方法

**`isDestroyed()`** 方法返回这张网页是不是已经销毁。

## 语法

```
isDestroyed()
```

### 参数

无。

### 返回值

布尔值。调过 [`close()`](close.md) 之后是 `true`，调用之后马上就是 `true`，不用等 [`destroyed`](destroyed-event.md) 事件。网页随页面一起销毁之后也是 `true`。其余时候是 `false`，视图自由时也是 `false`。

是 `true` 时除了 `isDestroyed()`、`isCrashed()`、`close()`，网页的方法都当场抛 `InvalidStateError`。

### 异常

无。

## 示例

```js
const contents = new WebView().webContents;
console.log(contents.isDestroyed());
contents.close();
console.log(contents.isDestroyed());
```

**结果**：控制台先输出 `false`，再输出 `true`。

## 对应的 Android API

Java 没有对应的方法。写法照 Electron 的 `contents.isDestroyed()`。

## 参见

- [`close()`](close.md)
- [`destroyed`](destroyed-event.md)
