---
type: reference
native: "androidx.activity.ComponentActivity#addOnConfigurationChangedListener"
---

# `Activity`：`configurationchange` 事件

**`configurationchange`** 事件在页面的配置变了时派发：转屏、分屏、切深色模式、改字号、换语言这些。监听器里重新读 [`activity.configuration`](configuration.md) 拿新的值。

## 语法

```
activity.addEventListener('configurationchange', (event) => { })
```

## 事件对象

普通的 [`Event`](../event.md)，不带新的配置。`target` 是页面。`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

系统改了页面的配置之后派发，回调在事情发生之后稍晚一点执行。

- **页面不重建。** 页面、它的内容、JS 里的状态都还在，只多这一个事件。
- 不管哪一项变了，都是这一个事件。要知道变的是哪一项，和之前读到的 [`Configuration`](../configuration.md) 比。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  let last = activity.configuration;

  activity.addEventListener('configurationchange', () => {
    const now = activity.configuration;
    if (now.orientation !== last.orientation) console.log('转屏了', now.orientation);
    if (now.isNightModeActive !== last.isNightModeActive) console.log('深色模式', now.isNightModeActive);
    if (now.fontScale !== last.fontScale) console.log('字号缩放', now.fontScale);
    last = now;
  });
});
```

**效果**：在系统设置里打开深色模式时输出 `深色模式 true`。

## 对应的 Android API

页面的 `onConfigurationChanged(newConfig)`，AndroidX 的 `addOnConfigurationChangedListener`。Java 的回调带着新的 `Configuration`；这里不带，在回调里读 `activity.configuration`。生成的工程在清单的 `configChanges` 里声明了全部的配置变化，所以系统不重建页面，只调这个回调。

## 参见

- [`configuration`](configuration.md)
- [`Configuration`](../configuration.md)
- [处理页面和它的生命周期](../../guides/activities.md)
