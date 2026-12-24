---
type: reference
native: UIPageControl.hidesForSinglePage
---

# `UIPageControl`：`hidesForSinglePage` 属性

**`hidesForSinglePage`** 属性决定只有一页时页码是否不显示。

## 值

布尔值。

| 取值 | 效果 |
| --- | --- |
| `true` | [`numberOfPages`](numberofpages.md) 是 1 时不显示。页数改成 2 以上又出现 |
| `false` | 只有一页时也显示一个点 |

- 可读，可写。
- 默认值是 `false`。
- 写入时按 JS 的真假值转换。
- `true` 时单页不显示已验证（多页正常显示，`false` 在单页时的显示**未在模拟器单独验证**）。

## 示例

```js
const pages = new UIPageControl();
pages.hidesForSinglePage = true;
pages.numberOfPages = 1;
```

**效果**：单页时不显示（已在模拟器验证；改成 2 后重新出现**未在模拟器单独验证**）。

## 对应的 iOS API

`UIPageControl.hidesForSinglePage`。

## 参见

- [`numberOfPages`](numberofpages.md)
