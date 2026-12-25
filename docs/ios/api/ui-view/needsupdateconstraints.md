---
type: reference
native: "-[UIView needsUpdateConstraints]"
---

# `UIView`：`needsUpdateConstraints()` 方法

**`needsUpdateConstraints()`** 方法返回这个视图是否有待处理的约束更新。

## 语法

```
needsUpdateConstraints()
```

### 参数

无。

### 返回值

布尔。`true`：已经被标记，还没有更新。`false`：没有待处理的更新。

### 异常

无。

## 说明

已在模拟器验收中验证：新建视图为 `true`，调 `updateConstraintsIfNeeded()` 后变为 `false`，调 `setNeedsUpdateConstraints()` 后变为 `true`。

## 示例

```js
const view = new UIView();
view.setNeedsUpdateConstraints();
console.log(view.needsUpdateConstraints());
```

**结果**：输出 `true`。

## 对应的 iOS API

`-[UIView needsUpdateConstraints]`。

## 参见

- [`setNeedsUpdateConstraints()`](setneedsupdateconstraints.md)
