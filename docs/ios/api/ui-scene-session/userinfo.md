---
type: reference
native: UISceneSession.userInfo
---

# `UISceneSession`：`userInfo` 属性

**`userInfo`** 属性存放 App 自己的数据，系统负责保存。

## 值

普通对象，或者 `null`。

- 可读，可写。
- 写 `null` 或 `undefined` 时清除，之后读到 `null`。
- 值只能是字符串、有限的数、布尔、数组和普通对象，可以嵌套。对象里值是 `undefined` 的属性当作没有，不写进去。
- 写入之后在同一次运行里读，读到写入的内容。
- 变化时不派发事件：只有 App 的代码会改它。

### 写错时

写错时抛错，原来的值不变。

- 不是对象，或者是数组时抛 `TypeError`：`userInfo must be a plain object or null, got string`。`got` 后面是值的类型，数组是 `an array`。
- 里面有存不下的值时抛 [`DOMException`](../dom-exception.md)，`name` 是 `'DataCloneError'`。哪些值存不下、报错的写法和 [`application.storage` 的 `set()`](../storage/set.md#异常) 相同，报错开头是 `userInfo`：比如 `userInfo.when: only plain objects can be stored, got Date`、`userInfo.n: null cannot be stored; only strings, finite numbers, booleans, arrays and plain objects of those`。
- 带 `toJSON` 方法的对象也存不下：这个方法是一个函数成员。

## 示例

```js
application.addEventListener('sceneconnect', (e) => {
  const session = e.scene.session;
  const info = session.userInfo;
  if (info && info.kind === 'mailDetail') {
    console.log('上次在看邮件', info.mailId);
  } else {
    console.log('没有记录，显示首页');
  }
  session.userInfo = { kind: 'mailDetail', mailId: 42 };
});
```

**效果**：第一次运行输出 `没有记录，显示首页`。写入之后在同一次运行里读 `session.userInfo`，读到写入的内容。

## 对应的 iOS API

`UISceneSession.userInfo`。

## 参见

- [建窗口和处理场景](../../guides/scenes-and-windows.md#数据放在哪里)
