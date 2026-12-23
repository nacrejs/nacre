// Rich text spans: SpannableStringBuilder and the 9 span classes (ForegroundColorSpan,
// BackgroundColorSpan, AbsoluteSizeSpan, RelativeSizeSpan, StyleSpan, UnderlineSpan,
// StrikethroughSpan, TypefaceSpan, ClickableSpan), plus TextView.text compatibility and live
// ClickableSpan tapping on device.

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Wait until fn() returns true, polling every step ms up to ms total.
 * @param {() => boolean} fn @param {number} ms @param {number} [step]
 */
async function waitFor(fn, ms, step = 50) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if (fn()) return true;
    await sleep(step);
  }
  return fn();
}

/**
 * What was thrown: "没抛" if nothing was thrown, otherwise the error's name
 * @param {() => unknown} fn
 */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepSpannable(ctx) {
  const { assert } = ctx;
  const g = /** @type {any} */ (globalThis);

  console.log('  --- 富文本：类 ---');
  for (const name of [
    'SpannableStringBuilder', 'ForegroundColorSpan', 'BackgroundColorSpan',
    'AbsoluteSizeSpan', 'RelativeSizeSpan', 'StyleSpan',
    'UnderlineSpan', 'StrikethroughSpan', 'TypefaceSpan', 'ClickableSpan',
  ]) {
    assert(name + ' 在全局', typeof g[name], 'function');
  }

  // ===== Span constructors & validation =====
  console.log('  --- 富文本：Span 构造与校验 ---');
  const fg = new ForegroundColorSpan('#ff0000');
  assert('ForegroundColorSpan.color', fg.color, '#ff0000');
  assert('ForegroundColorSpan 无参数抛 TypeError', thrown(() => new /** @type {any} */ (ForegroundColorSpan)()), 'TypeError');
  assert('ForegroundColorSpan 错颜色抛 TypeError', thrown(() => new ForegroundColorSpan('not-a-color')), 'TypeError');

  const bg = new BackgroundColorSpan('rgba(0, 255, 0, 0.5)');
  assert('BackgroundColorSpan.color', bg.color, 'rgba(0, 255, 0, 0.5)');
  assert('BackgroundColorSpan 错颜色抛 TypeError', thrown(() => new BackgroundColorSpan('bad')), 'TypeError');

  const absDefault = new AbsoluteSizeSpan(24);
  assert('AbsoluteSizeSpan 默认 size 和 fontScaling=true', absDefault.size === 24 && absDefault.fontScaling === true, true);
  const absDp = new AbsoluteSizeSpan(18, { fontScaling: false });
  assert('AbsoluteSizeSpan fontScaling=false', absDp.size === 18 && absDp.fontScaling === false, true);
  assert('AbsoluteSizeSpan size <= 0 抛 RangeError', thrown(() => new AbsoluteSizeSpan(0)), 'RangeError');
  assert('AbsoluteSizeSpan 非数抛 TypeError', thrown(() => new AbsoluteSizeSpan(/** @type {any} */ ('big'))), 'TypeError');

  const rel = new RelativeSizeSpan(1.5);
  assert('RelativeSizeSpan.proportion', rel.proportion, 1.5);
  assert('RelativeSizeSpan <= 0 抛 RangeError', thrown(() => new RelativeSizeSpan(-0.5)), 'RangeError');

  for (const st of /** @type {const} */ (['normal', 'bold', 'italic', 'boldItalic'])) {
    assert('StyleSpan ' + st, new StyleSpan(st).style, st);
  }
  assert('StyleSpan 无效值抛 TypeError', thrown(() => new StyleSpan(/** @type {any} */ ('heavy'))), 'TypeError');

  const ul = new UnderlineSpan();
  const strike = new StrikethroughSpan();
  assert('UnderlineSpan & StrikethroughSpan', ul instanceof UnderlineSpan && strike instanceof StrikethroughSpan, true);

  const tfSpan = new TypefaceSpan(Typeface.MONOSPACE);
  assert('TypefaceSpan.typeface', tfSpan.typeface === Typeface.MONOSPACE, true);
  assert('TypefaceSpan 非 Typeface 抛 TypeError', thrown(() => new TypefaceSpan(/** @type {any} */ ('mono'))), 'TypeError');

  const linkDefault = new ClickableSpan();
  assert('ClickableSpan instanceof EventTarget', linkDefault instanceof EventTarget, true);
  assert('ClickableSpan 默认 color=null, isUnderlineText=true',
         linkDefault.color === null && linkDefault.isUnderlineText === true, true);
  const linkCustom = new ClickableSpan({ color: '#1976d2', isUnderlineText: false });
  assert('ClickableSpan 自定义选项', linkCustom.color === '#1976d2' && linkCustom.isUnderlineText === false, true);
  assert('ClickableSpan 错颜色抛 TypeError', thrown(() => new ClickableSpan({ color: 'bad-color' })), 'TypeError');

  // ===== SpannableStringBuilder API =====
  console.log('  --- 富文本：SpannableStringBuilder ---');
  const empty = new SpannableStringBuilder();
  assert('空 builder length=0, toString=""', empty.length === 0 && empty.toString() === '', true);

  const ssb = new SpannableStringBuilder('Hello');
  assert('初始文本 length=5', ssb.length === 5 && ssb.toString() === 'Hello', true);

  // append with single span / array of spans + chaining
  assert('append 返回 this', ssb.append(' World', fg) === ssb, true);
  assert('append 后文本和 span 区间正确',
         ssb.toString() === 'Hello World' && ssb.getSpanStart(fg) === 5 && ssb.getSpanEnd(fg) === 11 &&
           ssb.getSpanFlags(fg) === 'exclusiveExclusive', true);

  ssb.append('!', [ul, strike], 'inclusiveExclusive');
  assert('append 多 span 数组与 flags 生效',
         ssb.toString() === 'Hello World!' && ssb.getSpanStart(ul) === 11 && ssb.getSpanEnd(ul) === 12 &&
           ssb.getSpanFlags(ul) === 'inclusiveExclusive' && ssb.getSpanStart(strike) === 11, true);

  // setSpan moves existing span rather than duplicating
  ssb.setSpan(fg, 0, 5, 'inclusiveInclusive');
  assert('同 span 实例重复 setSpan 移动到新区间',
         ssb.getSpanStart(fg) === 0 && ssb.getSpanEnd(fg) === 5 && ssb.getSpanFlags(fg) === 'inclusiveInclusive', true);
  assert('getSpans 默认返回全部且已冻结', Object.isFrozen(ssb.getSpans()) && ssb.getSpans().length === 3, true);
  assert('getSpans({ start, end }) 按范围过滤', ssb.getSpans({ start: 0, end: 5 }).length, 1);

  // insert & flag propagation
  ssb.insert(5, ' Beautiful');
  assert('insert 按 inclusiveInclusive 扩展 span',
         ssb.toString() === 'Hello Beautiful World!' && ssb.getSpanStart(fg) === 0 && ssb.getSpanEnd(fg) === 15, true);
  assert('insert 向后顺移后续 span', ssb.getSpanStart(ul), 21);

  // delete & replace
  ssb.delete(5, 15);
  assert('delete 删掉插入内容并缩回 span', ssb.toString() === 'Hello World!' && ssb.getSpanStart(ul) === 11, true);
  ssb.replace(6, 11, 'Nacre');
  assert('replace 替换指定区间', ssb.toString(), 'Hello Nacre!');

  // replace / delete boundary flags matching android.text.SpannableStringBuilder
  for (const [flag, expStart, expEnd, expLongEnd] of /** @type {const} */ ([
    ['inclusiveInclusive', 1, 3, 4],
    ['exclusiveInclusive', 1, 3, 4],
    ['inclusiveExclusive', 1, 3, 4],
    ['exclusiveExclusive', 1, 3, 4],
  ])) {
    const b1 = new SpannableStringBuilder('abcd');
    const sp1 = new StyleSpan('bold');
    b1.setSpan(sp1, 1, 3, flag);
    b1.replace(1, 3, 'XY');
    assert('replace(1,3,"XY") 等长整段替换 [' + flag + ']',
           b1.getSpanStart(sp1) === expStart && b1.getSpanEnd(sp1) === expEnd, true);

    const b2 = new SpannableStringBuilder('abcd');
    const sp2 = new StyleSpan('bold');
    b2.setSpan(sp2, 1, 3, flag);
    b2.replace(1, 3, 'XYZ');
    assert('replace(1,3,"XYZ") 不等长整段替换 [' + flag + ']',
           b2.getSpanStart(sp2) === expStart && b2.getSpanEnd(sp2) === expLongEnd, true);
  }
  for (const [flag, expStart, expEnd] of /** @type {const} */ ([
    ['inclusiveInclusive', 1, 1],
    ['exclusiveInclusive', 1, 1],
    ['inclusiveExclusive', 1, 1],
    ['exclusiveExclusive', -1, -1],
  ])) {
    const bDelFlag = new SpannableStringBuilder('abcd');
    const spDelFlag = new UnderlineSpan();
    bDelFlag.setSpan(spDelFlag, 1, 3, flag);
    bDelFlag.delete(1, 3);
    assert('delete(1,3) 纯删除 [' + flag + ']',
           bDelFlag.getSpanStart(spDelFlag) === expStart && bDelFlag.getSpanEnd(spDelFlag) === expEnd, true);
  }
  {
    const bOverlap = new SpannableStringBuilder('abcd');
    const insideExcl = new StyleSpan('bold');
    const insideIncl = new ForegroundColorSpan('#112233');
    const left = new StyleSpan('italic');
    const right = new UnderlineSpan();
    const wrap = new StrikethroughSpan();
    bOverlap.setSpan(insideExcl, 1, 2, 'exclusiveExclusive');
    bOverlap.setSpan(insideIncl, 1, 2, 'inclusiveInclusive');
    bOverlap.setSpan(left, 0, 2, 'exclusiveExclusive');
    bOverlap.setSpan(right, 2, 4, 'exclusiveExclusive');
    bOverlap.setSpan(wrap, 0, 4, 'exclusiveExclusive');
    bOverlap.replace(1, 3, 'XYZ');
    assert('replace 吞并内部 exclusiveExclusive span 后移除',
           bOverlap.getSpanStart(insideExcl) === -1 && bOverlap.getSpanEnd(insideExcl) === -1, true);
    assert('replace 保留内部 inclusiveInclusive span 并扩展到新区间',
           bOverlap.getSpanStart(insideIncl) === 1 && bOverlap.getSpanEnd(insideIncl) === 4, true);
    assert('replace 左跨区间缩回到 repStart',
           bOverlap.getSpanStart(left) === 0 && bOverlap.getSpanEnd(left) === 1, true);
    assert('replace 右跨区间退让到 repStart + repLen',
           bOverlap.getSpanStart(right) === 4 && bOverlap.getSpanEnd(right) === 5, true);
    assert('replace 包裹外部区间跟随扩容',
           bOverlap.getSpanStart(wrap) === 0 && bOverlap.getSpanEnd(wrap) === 5, true);
  }

  // removeSpan / clearSpans / clear
  ssb.removeSpan(strike);
  assert('removeSpan 后 getSpanStart=-1, flags=null',
         ssb.getSpanStart(strike) === -1 && ssb.getSpanEnd(strike) === -1 && ssb.getSpanFlags(strike) === null, true);
  ssb.clearSpans();
  assert('clearSpans 清空所有 span 但保留文本', ssb.getSpans().length === 0 && ssb.toString() === 'Hello Nacre!', true);
  ssb.clear();
  assert('clear 清空文本与长度', ssb.length === 0 && ssb.toString() === '', true);

  // Error checks on SpannableStringBuilder
  assert('setSpan 越界抛 RangeError', thrown(() => ssb.setSpan(fg, 0, 1)), 'RangeError');
  assert('setSpan start > end 抛 RangeError', thrown(() => {
    const tmp = new SpannableStringBuilder('abc');
    tmp.setSpan(fg, 2, 1);
  }), 'RangeError');
  assert('setSpan 无效 span 抛 TypeError', thrown(() => ssb.setSpan(/** @type {any} */ ({}), 0, 0)), 'TypeError');
  assert('setSpan 无效 flags 抛 TypeError', thrown(() => {
    const tmp = new SpannableStringBuilder('abc');
    tmp.setSpan(fg, 0, 1, /** @type {any} */ ('badFlag'));
  }), 'TypeError');
  assert('insert 越界抛 RangeError', thrown(() => ssb.insert(1, 'x')), 'RangeError');
  assert('delete 越界抛 RangeError', thrown(() => ssb.delete(-1, 0)), 'RangeError');
  {
    const atomic = new SpannableStringBuilder('keep');
    const keepSpan = new StyleSpan('bold');
    atomic.setSpan(keepSpan, 0, 4, 'exclusiveExclusive');
    assert('append 无效 span 抛 TypeError',
           thrown(() => atomic.append('bad', [keepSpan, /** @type {any} */ ({})])), 'TypeError');
    assert('append 失败不改变原文本', atomic.toString(), 'keep');
    assert('append 失败不改变已有 span 区间',
           atomic.getSpanStart(keepSpan) === 0 && atomic.getSpanEnd(keepSpan) === 4, true);
  }

  // ===== TextView & EditText compatibility =====
  console.log('  --- 富文本：TextView 与真机验证 ---');
  const label = new TextView();
  const rich = new SpannableStringBuilder();
  const boldSpan = new StyleSpan('bold');
  const bigSpan = new AbsoluteSizeSpan(28);
  const redSpan = new ForegroundColorSpan('#e53935');
  const linkSpan = new ClickableSpan({ color: '#1e88e5', isUnderlineText: true });

  rich.append('普通 ', [redSpan, bg]);
  rich.append('大粗体 ', [boldSpan, bigSpan, tfSpan, rel]);
  rich.append('点这里查看协议', [linkSpan, ul, strike]);

  label.text = rich;
  assert('TextView.text 读回写入的 SpannableStringBuilder 引用', label.text === rich, true);
  label.text = '纯文本';
  assert('TextView.text 可切回纯字符串', label.text, '纯文本');
  label.text = rich;

  // EditText remains plain string
  const input = new EditText();
  input.text = /** @type {any} */ (rich);
  assert('EditText.text 转为纯文本字符串不带 Span 对象', input.text, rich.toString());

  // Attach to activity and verify layout metrics + ClickableSpan tap on real device
  const activity = ctx.activity;
  if (activity !== undefined) {
    const plain = new TextView();
    plain.text = rich.toString();
    const richView = new TextView();
    richView.text = rich;
    richView.paddingTop = 24;
    richView.paddingBottom = 24;

    let linkClicks = 0;
    linkSpan.addEventListener('click', (e) => {
      if (e.target === linkSpan) linkClicks++;
    });

    const box = new LinearLayout();
    box.orientation = 'vertical';
    box.paddingTop = 48;
    box.addView(richView);
    box.addView(plain);

    const prev = activity.contentView;
    activity.contentView = box;
    await sleep(500);

    assert('附着后富文本 TextView 正常排版（lineCount >= 1）',
           richView.lineCount !== null && richView.lineCount >= 1, true);
    assert('含放大字号 Span 的 TextView 比同文本普通 TextView 更高',
           /** @type {any} */ (richView).frame.height > /** @type {any} */ (plain).frame.height, true);

    // Tap the clickable text (it spans across the full view width / center when we put only link text in a short view)
    const linkOnly = new TextView();
    const tapSpan = new ClickableSpan({ color: '#1976d2' });
    let tapHits = 0;
    tapSpan.addEventListener('click', (e) => {
      if (e.target === tapSpan) tapHits++;
    });
    const tapRich = new SpannableStringBuilder().append('点击触发富文本链接', tapSpan);
    linkOnly.layout = { width: 'wrapContent' };
    linkOnly.text = tapRich;
    linkOnly.paddingTop = 32;
    linkOnly.paddingBottom = 32;
    linkOnly.textSize = 24;
    box.addView(linkOnly, { index: 0 });
    await sleep(400);

    console.log('[acceptance] tap 点击触发富文本链接');
    assert('真机点击 ClickableSpan 收到 click 事件', await waitFor(() => tapHits > 0, 10000), true);

    // Switching back to plain string clears rich text cleanly
    linkOnly.text = '已恢复普通文本';
    await sleep(200);
    assert('切回纯文本后读取为字符串', linkOnly.text, '已恢复普通文本');

    // ClickableSpan must keep working when isTextSelectable is true (attach order & live toggle)
    const selectableLink = new TextView();
    const selSpan1 = new ClickableSpan({ color: '#1976d2' });
    let selHits1 = 0;
    selSpan1.addEventListener('click', (e) => {
      if (e.target === selSpan1) selHits1++;
    });
    selectableLink.layout = { width: 'wrapContent' };
    selectableLink.text = new SpannableStringBuilder().append('可选可点链接', selSpan1);
    selectableLink.isTextSelectable = true;
    selectableLink.paddingTop = 32;
    selectableLink.paddingBottom = 32;
    selectableLink.textSize = 24;
    box.addView(selectableLink, { index: 0 });
    await sleep(400);

    console.log('[acceptance] tap 可选可点链接');
    assert('isTextSelectable=true 后附着：ClickableSpan 点击生效', await waitFor(() => selHits1 > 0, 10000), true);

    // Clear link while still selectable, then set a link again and toggle isTextSelectable live
    selectableLink.text = '暂存纯文本';
    await sleep(200);
    const selSpan2 = new ClickableSpan({ color: '#1976d2' });
    let selHits2 = 0;
    selSpan2.addEventListener('click', (e) => {
      if (e.target === selSpan2) selHits2++;
    });
    selectableLink.text = new SpannableStringBuilder().append('动态切回可点链接', selSpan2);
    selectableLink.isTextSelectable = false;
    selectableLink.isTextSelectable = true;
    await sleep(300);

    console.log('[acceptance] tap 动态切回可点链接');
    assert('已附着 TextView 动态切换 isTextSelectable：ClickableSpan 点击仍生效',
           await waitFor(() => selHits2 > 0, 10000), true);

    // Detach with a clickable span, replace with plain text while detached, then re-attach cleanly
    box.removeView(selectableLink);
    selectableLink.text = '脱离后切纯文本';
    box.addView(selectableLink, { index: 0 });
    await sleep(200);
    assert('带 ClickableSpan 脱离后切纯文本再挂载：显示纯文本无异常',
           selectableLink.text, '脱离后切纯文本');

    // Changing TextView.fontScaling while attached must recompute AbsoluteSizeSpan pixel sizes
    const scaledRich = new TextView();
    scaledRich.layout = { width: 'wrapContent' };
    scaledRich.text = new SpannableStringBuilder().append('富文本缩放测试', new AbsoluteSizeSpan(28));
    scaledRich.fontScaling = true;

    const fixedRich = new TextView();
    fixedRich.layout = { width: 'wrapContent' };
    fixedRich.text = new SpannableStringBuilder().append('富文本缩放测试', new AbsoluteSizeSpan(28));
    fixedRich.fontScaling = false;

    box.addView(scaledRich, { index: 0 });
    box.addView(fixedRich, { index: 1 });
    await sleep(300);

    console.log('[acceptance] fontscale 2.0');
    const richScaledUp = await waitFor(() => (
      (activity.configuration?.fontScale ?? 1) > 1.5 &&
      /** @type {any} */ (scaledRich).frame.height > /** @type {any} */ (fixedRich).frame.height + 4
    ), 10000);
    assert('系统 fontScale=2 时含 AbsoluteSizeSpan 富文本放大', richScaledUp, true);

    const grownHeight = /** @type {number} */ (/** @type {any} */ (scaledRich).frame.height);
    const fixedHeight = /** @type {number} */ (/** @type {any} */ (fixedRich).frame.height);

    scaledRich.fontScaling = false;
    const shrank = await waitFor(
      () => Math.abs(/** @type {number} */ (/** @type {any} */ (scaledRich).frame.height) - fixedHeight) <= 2,
      3000,
    );
    assert('运行时设 fontScaling=false 后 AbsoluteSizeSpan 回退 dp 大小', shrank, true);

    scaledRich.fontScaling = true;
    const regrew = await waitFor(
      () => Math.abs(/** @type {number} */ (/** @type {any} */ (scaledRich).frame.height) - grownHeight) <= 2,
      3000,
    );
    assert('运行时设回 fontScaling=true 后 AbsoluteSizeSpan 重新按 fontScale 放大', regrew, true);

    console.log('[acceptance] fontscale restore');
    const restoredScale = await waitFor(() => (activity.configuration?.fontScale ?? 2) < 1.2, 10000);
    assert('系统字号恢复正常', restoredScale, true);

    activity.contentView = prev;
  }
}
