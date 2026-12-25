---
type: reference
native: "-[UIView updateConstraintsIfNeeded]"
---

# `UIView`：`updateConstraintsIfNeeded()` 方法

**`updateConstraintsIfNeeded()`** 方法在有待处理的约束更新时立刻完成它，包括后代。

## 语法

```
updateConstraintsIfNeeded()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

无。

## 说明

已在模拟器验证调用后 `needsUpdateConstraints()` 恢复为 `false`。

这个方法只触发系统自己的约束更新。

## 示例

```js
const view = new UIView();
view.updateConstraintsIfNeeded();
```

**效果**：没有可见的变化。

## 对应的 iOS API

`-[UIView updateConstraintsIfNeeded]`。

## 参见

- [`setNeedsUpdateConstraints()`](setneedsupdateconstraints.md)、[`needsUpdateConstraints()`](needsupdateconstraints.md)
