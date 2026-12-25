---
type: reference
status: partial
---

# `Intl.PluralRules`

**`Intl.PluralRules`** 根据地区和语法数类规则（基数 `cardinal` 或序数 `ordinal`），判断一个数字应该用哪种复数词形类别（`'zero'`、`'one'`、`'two'`、`'few'`、`'many'`、`'other'`）。例如英语基数 `1` 是 `'one'`、`2` 是 `'other'`；英语序数 `1`、`2`、`3`、`4` 依次是 `'one'`（1st）、`'two'`（2nd）、`'few'`（3rd）、`'other'`（4th）；中文总是 `'other'`。

写法和浏览器里相同，按标准（ECMA-402）实现。地区标签的规则、不指定地区时用哪个地区，见 [`Intl.NumberFormat`](intl.md)。

**继承关系**：`Intl.PluralRules`

## 构造函数

[`Intl.PluralRules()`](intl-plural/constructor.md)

按给的地区和选项建一个复数规则对象。建好之后不能改。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| [`Intl.PluralRules.supportedLocalesOf()`](intl-plural/supportedlocalesof.md) | 从给的地区里挑出系统有数据的 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`select()`](intl-plural/select.md) | 判断一个数对应的复数词形类别 |
| [`resolvedOptions()`](intl-plural/resolvedoptions.md) | 实际用的地区、类型、位数设置和该地区用到的 `pluralCategories` |
| [`selectRange()`](intl-plural/selectrange.md) | 调用时抛 `TypeError` |

## 结果和浏览器一致吗

**指定了地区时，与同设备的 Safari 逐条相同。** 多语言、基数与序数、小数位数、有效数字与边界输入的结果全部一致。

**不指定地区时可能和 Safari 不同**：用哪个地区，两边的取法不一样，见 [`Intl.NumberFormat`](intl.md#不指定地区时用哪个地区)。

选项怎么解析、默认值是什么、什么情况报错，与浏览器一致。

## 示例

```js
const enCard = new Intl.PluralRules('en-US');
console.log(enCard.select(0), enCard.select(1), enCard.select(2));

const enOrd = new Intl.PluralRules('en-US', { type: 'ordinal' });
console.log([1, 2, 3, 4].map((n) => enOrd.select(n)).join(', '));
```

**结果**：控制台先输出 `other one other`，再输出 `one, two, few, other`。

## 参见

- [`Intl.NumberFormat`](intl.md)：按地区格式化数字、金额和百分比
- [`Intl.DateTimeFormat`](intl-date.md)：按地区格式化日期和时间
