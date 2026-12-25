---
type: reference
native: "-[UIView updatePropertiesIfNeeded]"
---

# `UIView`：`updatePropertiesIfNeeded()` 方法

**`updatePropertiesIfNeeded()`** 方法在有待处理的属性更新时立刻完成它（iOS 26 起；低于 iOS 26 时属性为 `undefined`，调用前先判空或使用 `?.()`）。

## 语法

```
updatePropertiesIfNeeded()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

无。

## 说明

已在模拟器验收中确认调用不抛异常。

属性更新的那一步在 ObjC 里是覆写 `updateProperties`，这里不能覆写，所以这个方法目前只是触发系统自己的更新。

## 示例

```js
const view = new UIView();
view.updatePropertiesIfNeeded?.();
```

**效果**：没有可见的变化。

## 对应的 iOS API

`-[UIView updatePropertiesIfNeeded]`（iOS 26 起）。

## 参见

- [`setNeedsUpdateProperties()`](setneedsupdateproperties.md)
