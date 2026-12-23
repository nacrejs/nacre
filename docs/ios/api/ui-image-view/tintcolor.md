---
type: reference
native: UIImageView.tintColor
---

# `UIImageView`：`tintColor` 属性

**`tintColor`** 属性是图片视图给模板图上色用的颜色。模板图是只使用形状、不使用自身颜色的图片：图片里不透明的部分全部显示成这个颜色。

## 值

[`UIColor`](../ui-color.md) 对象（可写 `null`）。

- 可读，可写。
- 默认值是系统默认的强调色。默认值读出来的 `UIColor` 对象**未在模拟器验证**。
- 写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象。写 `null` 恢复成默认值。
- 只对模板图起作用。SF Symbols 图标在图片视图里按模板图处理；自己的图片默认显示原来的颜色，要先用 [`imageWithRenderingMode('alwaysTemplate')`](../ui-image/imagewithrenderingmode.md) 转成模板图。图片的 `renderingMode` 是 `'alwaysOriginal'` 时这个颜色不起作用。见[渲染模式和 `tintColor`](../ui-image.md#渲染模式和-tintcolor)。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，颜色保持原值，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const iv = new UIImageView();
iv.image = UIImage.systemImageNamed('star.fill');
iv.tintColor = UIColor.systemRedColor;
console.log(iv.tintColor === UIColor.systemRedColor);
```

**效果**

- 星形显示为红色。**未在模拟器验证。**
- 控制台输出 `true`。

## 对应的 iOS API

`UIView.tintColor`。原生里它是所有视图的属性，这里也在 `UIView` 和 `UIImageView` 上提供。

## 参见

- [`UIColor`](../ui-color.md)：可用颜色与类型校验
- [`renderingMode`](../ui-image/renderingmode.md)
