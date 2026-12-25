---
type: reference
native: "androidx.recyclerview.widget.SnapHelper#attachToRecyclerView"
---

# `RecyclerView`：`snap` 属性

**`snap`** 属性表示手指松开或者甩一下之后，列表停在哪里。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'none'` | 滚到哪里停在哪里 |
| `'center'` | 停下时，离列表中线最近的那一项的中线对着列表的中线 |
| `'page'` | 一次只翻一项。格子和列表一样大时，就是一页一页地翻，停下时那一页正好铺满列表 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`'none'`。
- 列表的中线从内边距里面算起。
- 停在了第几项，在 [`scrollstatechange`](scrollstatechange-event.md) 报告 `scrollState` 变成 `'idle'` 时读 [`snapPosition`](snapposition.md)。
- 用代码滚（`smoothScrollBy()`）停下时也一样对齐。

在 Pixel 6（Android 17）上量到的：

- `'page'`，横着的列表、每格和屏幕一样宽：手指往左快速甩一小段，翻到下一页并对齐；带动画滚三成页松开，弹回这一页；滚七成页松开，停到下一页。快速甩一次只翻一页。
- `'center'`，竖着的列表、格子 64 dp 高：滚 340 dp 停下时，有一格的中线和列表的中线差不到 1 dp。
- 改回 `'none'` 之后，滚了多远就停在哪里。

### 写错时

写入表里没有的名字：不抛异常，控制台输出一条警告，列出全部可用的名字，值保持不变。比如：

```
[Nacre] snap has no value "pager"; expected one of: none / center / page, ignored
```

## 示例

```js
const pager = new RecyclerView();
pager.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
pager.snap = 'page';
pager.items = ['p1', 'p2', 'p3'];
pager.addEventListener('createview', (e) => {
  const page = new TextView();
  page.layout = { width: 'matchParent', height: 'matchParent' };
  e.view = page;
});
pager.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = String(e.id);
});
pager.addEventListener('scrollstatechange', () => {
  if (pager.scrollState === 'idle') console.log('第', pager.snapPosition, '页');
});
```

**效果**：放进页面后，三页横着排，每页和列表一样大。左右甩一下翻一页，停下时控制台输出现在是第几页，比如 `第 1 页`。

## 对应的 Android API

`new LinearSnapHelper().attachToRecyclerView(rv)` 对应 `'center'`，`new PagerSnapHelper().attachToRecyclerView(rv)` 对应 `'page'`，`attachToRecyclerView(null)` 对应 `'none'`。停的方式是列表上的一个状态，不另外建 `SnapHelper` 对象。

## 参见

- [`snapPosition`](snapposition.md)：停在了第几项
- [做一个列表](../../guides/lists.md#横着翻页)
