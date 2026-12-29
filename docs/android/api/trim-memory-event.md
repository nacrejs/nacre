---
type: reference
native: android.content.ComponentCallbacks2
status: partial
---

# `TrimMemoryEvent`

**`TrimMemoryEvent`** 是 [`application`](application.md) 上 `trimmemory` 事件的事件对象：系统通知 App 释放内存时派发，携带内存紧张级别 [`level`](#实例属性)。

**继承关系**：[`Event`](event.md) → `TrimMemoryEvent`

## 构造函数

```js
new TrimMemoryEvent(type, init)
```

- `type`：`string`。
- `init`：`{ level: TrimMemoryLevel, cancelable?: boolean }`。`level` 必须为合法枚举值之一，空值或未知字符串抛 `TypeError`。

## 实例属性

还继承 [`Event`](event.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| `level` <small>只读</small> | 内存紧张级别：`'runningModerate'`、`'runningLow'`、`'runningCritical'`、`'uiHidden'`、`'background'`、`'moderate'` 或 `'complete'` |

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`Application`](application.md) | `trimmemory` |

## 示例

```js
application.addEventListener('trimmemory', (e) => {
  console.log(e instanceof TrimMemoryEvent, e.level);
});
```

## 对应的 Android API

`ComponentCallbacks2.onTrimMemory(int level)`，整数常量映射到小写驼峰字符串（例如 `TRIM_MEMORY_RUNNING_LOW` → `'runningLow'`）。

## 参见

- [`Application`](application.md)
- [处理页面和它的生命周期](../guides/activities.md)
