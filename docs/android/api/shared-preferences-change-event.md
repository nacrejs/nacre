---
type: reference
native: android.content.SharedPreferences.OnSharedPreferenceChangeListener
---

# `SharedPreferencesChangeEvent`

**`SharedPreferencesChangeEvent`** 表示本地存储里的值变了：哪个键被写入或删除，或者整个存储被清空。

[`application.storage`](application.md) 的 [`change`](shared-preferences/change-event.md) 事件是它。

**继承关系**：[`Event`](event.md) → `SharedPreferencesChangeEvent`

## 构造函数

[`SharedPreferencesChangeEvent()`](shared-preferences-change-event/constructor.md)

创建一个 `SharedPreferencesChangeEvent`。存储派发事件时运行时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type` 和 `target`。

| 属性 | 说明 |
| --- | --- |
| [`key`](shared-preferences-change-event/key.md) <small>只读</small> | 变了的那个键；清空时是 `null` |

这个属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它，要直接读 `event.key`。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`SharedPreferences`](shared-preferences.md) | [`change`](shared-preferences/change-event.md) |

不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。

## 示例

```js
application.storage.addEventListener('change', (e) => {
  if (e.key === null) {
    console.log('存储清空了');
  } else {
    console.log(e.key, '变成了', application.storage.get(e.key));
  }
});
application.storage.set('fontSize', 18);
```

**结果**：`fontSize` 原来不是 `18` 时，控制台输出 `fontSize 变成了 18`。

## 对应的 Android API

`SharedPreferences.OnSharedPreferenceChangeListener.onSharedPreferenceChanged(prefs, key)` 的参数 `key`。系统通过回调的参数给出，这里放在事件对象上。

## 参见

- [`SharedPreferences`](shared-preferences.md)：派发它的对象
- [`change`](shared-preferences/change-event.md)：什么时候派发
