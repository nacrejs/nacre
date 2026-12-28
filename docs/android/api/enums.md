---
type: concept
---

# 枚举

**枚举**表示只能从一组固定取值里选一个的值，比如 `LinearLayout` 的方向只能是 `'horizontal'` 或 `'vertical'`，`View` 的可见性只能是 `'visible'`、`'invisible'` 或 `'gone'`。Android Java 中很多 `@IntDef` 或枚举常量在 Nacre 中写成小驼峰字符串，而传统位掩码常量则保留原生静态整数常量。

```js
application.addEventListener('activitycreate', (e) => {
  const column = new LinearLayout(e.activity);
  column.orientation = 'vertical';
  console.log(column.orientation);
});
```

**结果**：控制台输出 `vertical`。

## 字符串枚举

在绑定层定义为字符串联合类型的属性与参数，采用去掉前缀后的小驼峰名称，且区分大小写：

| Java 常量 | JS 取值 |
| --- | --- |
| `LinearLayout.VERTICAL` | `'vertical'` |
| `View.VISIBLE` / `View.INVISIBLE` / `View.GONE` | `'visible'` / `'invisible'` / `'gone'` |
| `View.TEXT_ALIGNMENT_CENTER` | `'center'` |
| `ImageView.ScaleType.CENTER_CROP` | `'centerCrop'` |
| `TextUtils.TruncateAt.END` | `'end'` |
| `WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE` | `'resize'` |

## 原生整数常量与位掩码

需要使用按位或 `|` 组合的标志位，或底层以整数位掩码传输的常量，直接提供静态整数常量或静态方法：

- **`Gravity`**：`Gravity.TOP | Gravity.START`、`Gravity.CENTER_HORIZONTAL` 等。
- **`InputType`**：`InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS` 等。
- **`EditorInfo`**：`EditorInfo.IME_ACTION_SEARCH`、`EditorInfo.IME_ACTION_DONE` 等。
- **`LayoutParams`**：`LayoutParams.MATCH_PARENT`（`-1`）、`LayoutParams.WRAP_CONTENT`（`-2`）。
- **[`WindowInsetsType`](window-insets-type.md)**：`WindowInsetsType.statusBars() | WindowInsetsType.navigationBars()`。

也有少数属性使用字符串数组表示组合选项，例如 [`WindowInsetsController`](window-insets-controller.md) 的 `systemBarsAppearance` 和 `setSystemBarsAppearance()` 使用 `['lightStatusBars', 'lightNavigationBars']`。

## 写错了会怎样

### 1. 写入忽略并打印警告的属性

部分宿主页与视图枚举属性在写入非法值时不抛异常，而是在控制台输出 `[Nacre]` 警告并保持原值：

```js
const column = new LinearLayout(activity);
column.orientation = 'vertical';
// @ts-expect-error 拼错的方向
column.orientation = 'diagonal';
console.log(column.orientation); // 仍为 'vertical'
```

包括 `LinearLayout.orientation`、`Activity.requestedOrientation`、`Activity.volumeControlStream`、`Activity.softInputAdjust`、`ViewGroup.touchIntercept`、`WindowInsetsController.systemBarsBehavior` 等。

### 2. 抛出 `TypeError` 的属性与方法

部分绑定属性与所有枚举参数方法在传入不认识的字符串时会直接抛出 `TypeError`：

- 如 `TextView.textAlignment = 'middle'` 抛 `TypeError`。
- 如 `NetworkCapabilities.hasCapability('quantumLink')`、`View.performHapticFeedback('bogus')` 抛 `TypeError`。

## 在写代码时就发现错误

安装 `@nacrejs/types` 并启用 `@nacrejs/types/android` 后，所有枚举都以 TypeScript 字符串联合类型声明，编辑器会在写错时直接提示合法的取值。

## 与 Android 原生写法的对照

| Java | JS |
| --- | --- |
| `layout.setOrientation(LinearLayout.VERTICAL)` | `layout.orientation = 'vertical'` |
| `tv.setGravity(Gravity.CENTER_HORIZONTAL \| Gravity.BOTTOM)` | `tv.gravity = Gravity.CENTER_HORIZONTAL \| Gravity.BOTTOM` |
| `tv.setEllipsize(TextUtils.TruncateAt.END)` | `tv.ellipsize = 'end'` |
| `insets.getInsets(WindowInsets.Type.systemBars())` | `insets.getInsets(WindowInsetsType.systemBars())` |

## 参见

- [运行时怎么工作](how-it-works.md#写错了会怎样)：错误处理规则
- [原生类](native-classes.md)：类名与成员映射规则
