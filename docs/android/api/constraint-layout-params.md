---
type: reference
native: androidx.constraintlayout.widget.ConstraintLayout.LayoutParams
---

# `ConstraintLayoutParams`

**`ConstraintLayoutParams`** 是 [`ConstraintLayout`](constraint-layout.md) 子视图使用的布局参数，用于在父容器或同级视图 ID（通过 [`View.generateViewId()`](view.md#静态方法) 生成）之间建立边对齐、偏移、链式布局、宽高比、圆形定位及约束尺寸规则。

**继承关系**：[`LayoutParams`](layout-params.md) → [`MarginLayoutParams`](margin-layout-params.md) → `ConstraintLayoutParams`

## 构造函数

```js
new ConstraintLayoutParams(width, height)
new ConstraintLayoutParams(source)
```

- `width`、`height`：`number`，原生物理像素（`px`）、`0`（`MATCH_CONSTRAINT`）或 `LayoutParams.MATCH_PARENT` / `LayoutParams.WRAP_CONTENT`。
- `source`：已有 [`LayoutParams`](layout-params.md) 实例。

## 静态属性

| 属性 | 说明 |
| --- | --- |
| `UNSET` <small>只读</small> | 清除或未设置约束的目标 ID 哨兵值（`-1`） |
| `PARENT_ID` <small>只读</small> | 代表父容器 `ConstraintLayout` 本身的约束目标 ID（`0`） |
| `MATCH_CONSTRAINT` <small>只读</small> | 尺寸值 `0`，表示由约束决定大小 |
| `MATCH_CONSTRAINT_SPREAD` <small>只读</small> | 默认 `MATCH_CONSTRAINT` 模式：尽量撑满约束空间 |
| `MATCH_CONSTRAINT_WRAP` <small>只读</small> | `MATCH_CONSTRAINT` 下按内容包裹，不超过约束边界 |
| `MATCH_CONSTRAINT_PERCENT` <small>只读</small> | `MATCH_CONSTRAINT` 下按父容器百分比决定大小 |
| `CHAIN_SPREAD` <small>只读</small> | 链式布局样式：子视图均匀分散 |
| `CHAIN_SPREAD_INSIDE` <small>只读</small> | 链式布局样式：两端贴边、中间均匀分散 |
| `CHAIN_PACKED` <small>只读</small> | 链式布局样式：子视图紧靠在一起整体居中 |
| `HORIZONTAL` <small>只读</small> | 水平方向常量（`0`） |
| `VERTICAL` <small>只读</small> | 竖直方向常量（`1`） |

## 实例属性

还继承 [`MarginLayoutParams`](margin-layout-params.md) 与 [`LayoutParams`](layout-params.md) 的全部属性与方法。

边对齐与圆形约束（值为目标视图 ID、`ConstraintLayoutParams.PARENT_ID` 或 `ConstraintLayoutParams.UNSET`）：

| 属性 | 说明 |
| --- | --- |
| `leftToLeft` / `leftToRight` | 自身左边对齐目标的左边 / 右边 |
| `rightToLeft` / `rightToRight` | 自身右边对齐目标的左边 / 右边 |
| `topToTop` / `topToBottom` | 自身顶边对齐目标的顶边 / 底边 |
| `bottomToTop` / `bottomToBottom` | 自身底边对齐目标的顶边 / 底边 |
| `startToStart` / `startToEnd` | 自身起始边对齐目标的起始边 / 结束边 |
| `endToStart` / `endToEnd` | 自身结束边对齐目标的起始边 / 结束边 |
| `baselineToBaseline` | 自身基线对齐目标的基线 |
| `circleConstraint` | 圆形约束中心视图 ID |
| `circleRadius` | 圆形约束半径（`px`） |
| `circleAngle` | 圆形约束角度（度，`0` 在正上方，顺时针增加） |

偏移、比例与链：

| 属性 | 说明 |
| --- | --- |
| `horizontalBias` | 水平双向约束偏向比例（`0`–`1`，默认 `0.5`） |
| `verticalBias` | 竖直双向约束偏向比例（`0`–`1`，默认 `0.5`） |
| `dimensionRatio` | 宽高比字符串（如 `'16:9'`、`'H,16:9'`）或 `null` |
| `horizontalWeight` | 水平链权重 |
| `verticalWeight` | 竖直链权重 |
| `horizontalChainStyle` | 水平链样式（`CHAIN_SPREAD`、`CHAIN_SPREAD_INSIDE`、`CHAIN_PACKED`） |
| `verticalChainStyle` | 竖直链样式 |

尺寸约束与 Gone 外边距（单位 `px`）：

| 属性 | 说明 |
| --- | --- |
| `matchConstraintDefaultWidth` / `matchConstraintDefaultHeight` | 宽/高为 `0` 时的匹配模式（`MATCH_CONSTRAINT_SPREAD` / `_WRAP` / `_PERCENT`） |
| `matchConstraintMinWidth` / `matchConstraintMaxWidth` | `MATCH_CONSTRAINT` 最小/最大宽度（`px`） |
| `matchConstraintMinHeight` / `matchConstraintMaxHeight` | `MATCH_CONSTRAINT` 最小/最大高度（`px`） |
| `matchConstraintPercentWidth` / `matchConstraintPercentHeight` | 百分比模式下的宽度/高度占比（`0`–`1`） |
| `constrainedWidth` / `constrainedHeight` | `WRAP_CONTENT` 时是否限制不超过对向约束边界 |
| `goneLeftMargin` / `goneTopMargin` / `goneRightMargin` / `goneBottomMargin` / `goneStartMargin` / `goneEndMargin` | 被约束目标变为 `'gone'` 时改用的外边距（`px`） |

参考线相关属性：

| 属性 | 说明 |
| --- | --- |
| `orientation` | 方向（`HORIZONTAL` 或 `VERTICAL`） |
| `guideBegin` | 距起始边的参考线位置（`px`） |
| `guideEnd` | 距结束边的参考线位置（`px`） |
| `guidePercent` | 参考线百分比位置（`0`–`1`） |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `validate()` | 校验并规整当前约束参数配置 |

## 示例

```js
const idA = View.generateViewId();
viewA.id = idA;

const lpA = new ConstraintLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
lpA.topToTop = ConstraintLayoutParams.PARENT_ID;
lpA.startToStart = ConstraintLayoutParams.PARENT_ID;
cl.addView(viewA, lpA);

const lpB = new ConstraintLayoutParams(0, LayoutParams.WRAP_CONTENT);
lpB.topToBottom = idA;
lpB.startToStart = idA;
lpB.endToEnd = ConstraintLayoutParams.PARENT_ID;
lpB.horizontalBias = 0.25;
lpB.dimensionRatio = '16:9';
lpB.validate();
cl.addView(viewB, lpB);
```

## 对应的 Android API

`androidx.constraintlayout.widget.ConstraintLayout.LayoutParams`。

## 参见

- [`ConstraintLayout`](constraint-layout.md)
- [`MarginLayoutParams`](margin-layout-params.md)
- [`LayoutParams`](layout-params.md)
- [`View`](view.md)
