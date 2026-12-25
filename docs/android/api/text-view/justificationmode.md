---
type: reference
native: "android.widget.TextView#setJustificationMode"
---

# `TextView`：`justificationMode` 属性

**`justificationMode`** 属性表示多行文字是否两端对齐。两端对齐是拉开字或词之间的距离，让每一行的开头和末尾都贴着视图内容区的两边。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'none'` | 不两端对齐，每行按 [`textAlignment`](../view/textalignment.md) 和 [`gravity`](gravity.md) 靠一边 |
| `'interWord'` | 拉开词与词之间的空格。用于用空格分词的文字，比如英文 |
| `'interCharacter'` | 拉开字与字之间的距离。用于不用空格分词的文字，比如中文、日文。Android 15 起才有 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`'none'`。
- 一段的最后一行太短时不拉开，还是按 `textAlignment` 对齐。
- `'interCharacter'` 在 Android 11 到 14 上没有，写它算写错。
- 只有一行的文字看不出效果。

### 写错时

写入这个系统上没有的名字：不抛异常，控制台输出一条警告，列出全部可用的名字，值不变。Android 15 起是：

```
[Nacre] justificationMode has no value "full"; expected one of: none / interWord / interCharacter, ignored
```

Android 11 到 14 上的警告只列出 `none / interWord`。

## 示例

```js
const notice = new TextView();
notice.text = '本页面的行情数据仅供参考，不构成任何投资建议。数据由交易所提供，可能有延迟。';
notice.justificationMode = Build.VERSION.SDK_INT >= 35 ? 'interCharacter' : 'interWord';
console.log(notice.justificationMode);
```

**结果**：Android 15 起控制台输出 `interCharacter`，更老的系统上输出 `interWord`。放进页面、排成多行后，Android 15 起除了最后一行，每行的两端都对齐。

`'interWord'` 只拉开空格。中文的一行里没有空格时，Android 11 到 14 上这一行不会两端对齐。

## 对应的 Android API

`TextView.setJustificationMode(int)` 和 `getJustificationMode()`。`Layout.JUSTIFICATION_MODE_INTER_WORD` 写成 `'interWord'`，其余同理。

## 参见

- [`textAlignment`](../view/textalignment.md)：不两端对齐时文字靠哪边
- [`breakStrategy`](breakstrategy.md)：在哪里换行
