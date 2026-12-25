---
type: reference
native: "android.view.View#getAccessibilityClassName"
---

# `View`：`accessibilityRole` 属性

**`accessibilityRole`** 属性告诉读屏（TalkBack）这个视图是什么：按钮、开关、复选框还是别的。读屏在名字后面念出它的类型，用户才知道能对它做什么。用视图拼出来的按钮、开关没有这个属性时，读屏只念名字，不念「按钮」。

名字照网页 WAI-ARIA 的 `role`（`<div role="button">` 里的那个词）。

## 值

`null`，或者下面的字符串之一：

| 取值 | 读屏当它是 |
| --- | --- |
| `'none'` | 没有类型，只念名字 |
| `'button'` | 按钮 |
| `'togglebutton'` | 切换按钮：按下、弹起两种状态 |
| `'checkbox'` | 复选框 |
| `'radio'` | 单选按钮 |
| `'switch'` | 开关 |
| `'img'` | 图片 |
| `'textbox'` | 输入框 |
| `'slider'` | 拖动调值的滑块 |
| `'progressbar'` | 进度条 |
| `'combobox'` | 下拉选择 |
| `'spinbutton'` | 上下调数字的选择器 |
| `'list'` | 列表 |
| `'grid'` | 网格 |
| `'tablist'` | 一组标签页 |
| `'pager'` | 左右翻页的一组页面 |
| `'scrollview'` | 能竖着滚的区域 |
| `'horizontalscrollview'` | 能横着滚的区域 |

最后四个 WAI-ARIA 里没有，名字是这里起的，也是全小写。

- 可读：是。读回的永远是写进去的值。
- 可写：是。视图自由时也能写，放进页面时交给系统。在页面上时改了，读屏下次读这个视图时用新的。
- 默认值：`null`。读屏按视图自己是什么来判断，比如 [`EditText`](../edit-text.md) 是输入框，[`View`](../view.md) 和 [`TextView`](../text-view.md) 不念类型。
- `'none'` 把视图自己的类型也去掉：`EditText` 写了 `'none'`，读屏不再念「输入框」。
- 能勾选的几种（`'checkbox'`、`'radio'`、`'switch'`、`'togglebutton'`）配合 [`accessibilityChecked`](accessibilitychecked.md) 一起用，读屏才念出勾没勾上。
- `'switch'` 配上 `accessibilityChecked` 的 `true` / `false`，读屏念系统开关自己用的「开启」「关闭」（跟着系统语言），和系统自带的开关一样。写了 [`stateDescription`](statedescription.md) 就念你写的；`stateDescription` 读回的还是你写的值，没写时是 `null`。
- 只改读屏怎么念，不改视图的样子和行为：写了 `'button'` 的视图不会因此能点，要点还是加 [`click`](click-event.md) 监听器。
- 写了它（`null` 以外的值）的视图一定是读屏的停留点，[`importantForAccessibility`](importantforaccessibility.md) 是 `'auto'` 时也一样，之后一直是；写 `'no'` 才不停。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] accessibilityRole has no value "buton"; expected one of: none / button / togglebutton / checkbox / radio / switch / img / textbox / slider / progressbar / combobox / spinbutton / list / grid / tablist / pager / scrollview / horizontalscrollview, ignored
```

名字区分大小写：`'checkBox'` 也打这条警告。写 `undefined` 和写 `null` 一样。

## 示例

```js
const play = new ImageView();
play.contentDescription = '播放';
play.accessibilityRole = 'button';
play.addEventListener('click', () => {
  console.log('开始播放');
});
console.log(play.accessibilityRole);
```

**效果**：控制台输出 `button`。放进页面后，读屏停在这个图标上时念「播放，按钮」，用户点两下，控制台输出「开始播放」。

## 对应的 Android API

Java 的 `View` 没有设类型的方法，读屏的类型来自 `getAccessibilityClassName()` 返回的类名：要改，得写子类覆写它，或者装一个 `View.AccessibilityDelegate`，在 `onInitializeAccessibilityNodeInfo()` 里调 `info.setClassName(…)`。这里写一个名字，运行时替你交出对应的类名：`'button'` 是 `android.widget.Button`，`'switch'` 是 `android.widget.Switch`，`'pager'` 是 `androidx.viewpager.widget.ViewPager`，其余同理。

## 参见

- [`accessibilityChecked`](accessibilitychecked.md)：勾没勾上
- [`contentDescription`](contentdescription.md)：读屏念的名字
- [让读屏念对你的界面](../../guides/accessibility.md#说明它是什么)
