// Acceptance tests for Accessibility (View semantics, AccessibilityDelegate, AccessibilityManager, and TalkBack).

import { TEST_SERVER_ORIGIN } from '../../../acceptance/src/test-server-config.js';

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/** @param {() => unknown} fn */
function warnings(fn) {
  const original = console.warn;
  /** @type {string[]} */
  const seen = [];
  console.warn = (/** @type {unknown} */ first) => { seen.push(String(first)); };
  try {
    fn();
  } finally {
    console.warn = original;
  }
  return seen.join(' | ');
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {() => boolean} fn @param {number} ms */
async function waitFor(fn, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return true;
    await sleep(50);
  }
  return fn();
}

/** @param {string} what */
const request = (what) => { console.log('[acceptance] ' + what); };

/**
 * @param {boolean} [compressed]
 * @returns {Promise<{ text: string, contentDesc: string, className: string, checkable: boolean,
 *   checked: boolean, clickable: boolean, longClickable: boolean, scrollable: boolean, selected: boolean }[] | null>}
 */
async function uiNodes(compressed = false) {
  try {
    const res = await fetch(TEST_SERVER_ORIGIN + '/ui?compressed=' + (compressed ? 1 : 0));
    const body = await res.json();
    if (!res.ok) return null;
    return body.nodes;
  } catch {
    return null;
  }
}

const settle = () => sleep(200);

/** @param {import('../main.js').StepContext} ctx */
export async function stepAccessibility(ctx) {
  const { assert, activity } = ctx;
  console.log('--- 无障碍与 Delegate ---');
  if (!activity) {
    assert('有页面', false, true);
    return;
  }
  const sdk = Build.VERSION.SDK_INT;

  // ===== AccessibilityManager & Settings =====
  const am = application.accessibilityManager;
  assert('accessibilityManager 是 AccessibilityManager', am instanceof AccessibilityManager, true);
  assert('accessibilityManager 单例一致', application.accessibilityManager === am, true);
  assert('AccessibilityManager 不能 new', thrown(() => new /** @type {any} */ (AccessibilityManager)()), 'TypeError');
  assert('isEnabled 是布尔', typeof am.isEnabled, 'boolean');
  assert('isTouchExplorationEnabled 是布尔', typeof am.isTouchExplorationEnabled, 'boolean');
  assert('getRecommendedTimeoutMillis 返回非负整数',
         am.getRecommendedTimeoutMillis(3000, ['icons', 'text']) >= 3000, true);
  assert('getRecommendedTimeoutMillis 负超时抛 RangeError',
         thrown(() => am.getRecommendedTimeoutMillis(-1, [])), 'RangeError');
  assert('getRecommendedTimeoutMillis 非法内容标志抛 TypeError',
         thrown(() => am.getRecommendedTimeoutMillis(1000, [/** @type {any} */ ('video')])), 'TypeError');
  assert('interrupt 未开读屏时不抛', thrown(() => am.interrupt()), '没抛');

  if (sdk >= 31) {
    assert('accessibilityFocusColor 是整数', Number.isInteger(am.accessibilityFocusColor), true);
    assert('accessibilityFocusStrokeWidth 是非负数(px)',
           typeof am.accessibilityFocusStrokeWidth === 'number' && am.accessibilityFocusStrokeWidth >= 0, true);
  }
  if (sdk >= 33) {
    assert('isAudioDescriptionRequested 是布尔', typeof am.isAudioDescriptionRequested, 'boolean');
    let audioEvents = 0;
    const onAudio = () => { audioEvents++; };
    am.addEventListener('audiodescriptionrequestedchange', onAudio);
    request('audiodescription on');
    assert('打开音频描述触发 audiodescriptionrequestedchange', await waitFor(() => audioEvents >= 1, 8000), true);
    assert('isAudioDescriptionRequested === true', am.isAudioDescriptionRequested, true);
    request('audiodescription off');
    assert('关闭音频描述再次触发', await waitFor(() => audioEvents >= 2, 8000), true);
    am.removeEventListener('audiodescriptionrequestedchange', onAudio);
  }
  if (sdk >= 36) {
    assert('isHighContrastTextEnabled 是布尔', typeof am.isHighContrastTextEnabled, 'boolean');
    let hcEvents = 0;
    const onHc = () => { hcEvents++; };
    am.addEventListener('highcontrasttextenabledchange', onHc);
    request('highcontrast on');
    assert('打开高对比度文字触发 highcontrasttextenabledchange', await waitFor(() => hcEvents >= 1, 8000), true);
    assert('isHighContrastTextEnabled === true', am.isHighContrastTextEnabled, true);
    request('highcontrast off');
    assert('关闭高对比度文字再次触发', await waitFor(() => hcEvents >= 2, 8000), true);
    am.removeEventListener('highcontrasttextenabledchange', onHc);
  }

  // ===== View basic accessibility semantics =====
  const root = new FrameLayout(activity);
  root.layoutParams = new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT);

  const behind = new LinearLayout(activity);
  behind.orientation = 'vertical';
  const behindLabel = new TextView(activity);
  behindLabel.text = '后面的内容';
  behind.addView(behindLabel);

  const overlay = new LinearLayout(activity);
  overlay.orientation = 'vertical';
  overlay.accessibilityPaneTitle = '确认弹窗';
  overlay.accessibilityLiveRegion = 'polite';
  const overlayText = new TextView(activity);
  overlayText.text = '浮层里的内容';
  overlayText.stateDescription = '已就绪';
  overlayText.tooltipText = '长按提示';
  overlay.addView(overlayText);

  const icon = new View(activity);
  icon.layoutParams = new LayoutParams(80, 80);
  icon.contentDescription = '刷新余额';
  const heading = new TextView(activity);
  heading.text = '标题';
  heading.isAccessibilityHeading = true;
  heading.isScreenReaderFocusable = true;
  const label = new TextView(activity);
  label.text = '用户名';
  const input = new EditText(activity);
  label.labelFor = input;
  heading.accessibilityTraversalAfter = icon;
  heading.accessibilityTraversalBefore = input;
  assert('labelFor 读回精确 View', label.labelFor, input);
  assert('labelFor 写非 View 抛 TypeError', thrown(() => { label.labelFor = /** @type {any} */ (123); }), 'TypeError');
  assert('importantForAccessibility 写错记警告并保持原值',
         warnings(() => { icon.importantForAccessibility = /** @type {any} */ ('hidden'); }).length > 0 &&
         icon.importantForAccessibility === 'auto', true);

  if (sdk >= 34) {
    input.accessibilityDataSensitive = 'yes';
    assert('accessibilityDataSensitive 读回 yes', input.accessibilityDataSensitive, 'yes');
  }

  root.addView(behind);
  root.addView(overlay);
  root.addView(icon);
  root.addView(heading);
  root.addView(label);
  root.addView(input);

  // ===== AccessibilityDelegate semantics, actions, and collections =====
  const toggleBtn = new View(activity);
  toggleBtn.layoutParams = new LayoutParams(120, 60);
  toggleBtn.contentDescription = 'a11y-switch';
  toggleBtn.accessibilityRole = 'switch';
  toggleBtn.accessibilityChecked = true;
  toggleBtn.accessibilityRoleDescription = '自定义开关';
  assert('accessibilityRole 错名记警告且保持原值',
         warnings(() => { toggleBtn.accessibilityRole = /** @type {any} */ ('dialog'); }).length > 0 &&
         toggleBtn.accessibilityRole === 'switch', true);
  assert('accessibilityRoleDescription 读回', toggleBtn.accessibilityRoleDescription, '自定义开关');

  toggleBtn.accessibilityActions = [
    { action: 'click', label: '切换' },
    { custom: 'pin', label: '置顶' },
  ];
  assert('accessibilityActions 冻结且长度 2',
         Object.isFrozen(toggleBtn.accessibilityActions) && toggleBtn.accessibilityActions.length === 2, true);
  assert('accessibilityActions 重复 custom 抛 TypeError',
         thrown(() => { toggleBtn.accessibilityActions = [{ custom: 'a', label: '1' }, { custom: 'a', label: '2' }]; }),
         'TypeError');

  const slider = new View(activity);
  slider.layoutParams = new LayoutParams(200, 40);
  slider.accessibilityRole = 'slider';
  slider.accessibilityRangeInfo = { type: 'int', min: 0, max: 10, current: 3 };
  assert('accessibilityRangeInfo 冻结读回',
         Object.isFrozen(slider.accessibilityRangeInfo) && slider.accessibilityRangeInfo?.current === 3, true);
  assert('accessibilityRangeInfo current 越界抛 RangeError',
         thrown(() => { slider.accessibilityRangeInfo = { type: 'int', min: 0, max: 10, current: 11 }; }),
         'RangeError');
  if (sdk >= 36) {
    toggleBtn.accessibilityExpanded = 'partial';
    assert('accessibilityExpanded === partial', toggleBtn.accessibilityExpanded, 'partial');
    slider.accessibilityRangeInfo = { type: 'indeterminate' };
    assert('indeterminate range 读回', slider.accessibilityRangeInfo?.type, 'indeterminate');
    slider.accessibilityRangeInfo = { type: 'int', min: 0, max: 10, current: 3 };
  }

  const list = new RecyclerView(activity);
  list.layoutParams = new LayoutParams(LayoutParams.MATCH_PARENT, 120);
  list.layoutManager = new LinearLayoutManager(activity);
  list.accessibilityCollectionInfo = { rowCount: 3, columnCount: 1, isHierarchical: false, selectionMode: 'single' };
  assert('accessibilityCollectionInfo 读回', list.accessibilityCollectionInfo?.rowCount, 3);
  const itemView = new TextView(activity);
  itemView.accessibilityCollectionItemInfo = { rowIndex: 1, rowSpan: 1, columnIndex: 0, columnSpan: 1 };
  assert('accessibilityCollectionItemInfo 读回', itemView.accessibilityCollectionItemInfo?.rowIndex, 1);

  const tab = new LinearLayout(activity);
  const tabLabel = new TextView(activity);
  tabLabel.contentDescription = 'tab-label';
  tab.addView(tabLabel);
  tab.isSelected = true;
  assert('isSelected 父传播到子视图', tabLabel.isSelected, true);

  root.addView(toggleBtn);
  root.addView(slider);
  root.addView(list);
  root.addView(itemView);
  root.addView(tab);
  activity.setContentView(root);
  await settle();

  let nodes = await uiNodes(true);
  if (nodes !== null) {
    assert('读屏树：icon 名字刷新余额', nodes.some((n) => n.contentDesc === '刷新余额'), true);
    const sw = nodes.find((n) => n.contentDesc === 'a11y-switch');
    assert('读屏树：switch role 映射到 android.widget.Switch', sw?.className, 'android.widget.Switch');
    assert('读屏树：switch checked=true', sw?.checkable === true && sw?.checked === true, true);
  }

  behind.importantForAccessibility = 'noHideDescendants';
  await settle();
  nodes = await uiNodes(true);
  if (nodes !== null) {
    assert('读屏树：noHideDescendants 隐藏后面的内容', nodes.some((n) => n.text === '后面的内容'), false);
    assert('读屏树：浮层里的内容仍可见', nodes.some((n) => n.text === '浮层里的内容'), true);
  }
  behind.importantForAccessibility = 'auto';

  // performAccessibilityAction round trips + preventDefault
  const actionTarget = new View(activity);
  actionTarget.layoutParams = new LayoutParams(100, 50);
  root.addView(actionTarget);
  /** @type {AccessibilityActionEvent[]} */
  const seen = [];
  actionTarget.addEventListener('accessibilityaction', (e) => {
    const ev = /** @type {AccessibilityActionEvent} */ (e);
    seen.push(ev);
    ev.preventDefault();
  });
  const roundTrip = (/** @type {any} */ action, /** @type {any} */ args) => {
    seen.length = 0;
    const handled = actionTarget.performAccessibilityAction(action, args);
    assert('performAccessibilityAction(' + action + ') 取消后返回 true', handled, true);
    return seen[0] ? JSON.stringify(seen[0].arguments) : 'none';
  };
  assert('moveWindow px 透传', roundTrip('moveWindow', { x: 120, y: 240 }), JSON.stringify({ x: 120, y: 240 }));
  assert('scrollToPosition 透传', roundTrip('scrollToPosition', { row: 4, column: 2 }), JSON.stringify({ row: 4, column: 2 }));
  assert('nextAtMovementGranularity 透传',
         roundTrip('nextAtMovementGranularity', { granularity: 'word', extendSelection: true }),
         JSON.stringify({ granularity: 'word', extendSelection: true }));
  if (sdk >= 34) {
    assert('scrollInDirection 透传', roundTrip('scrollInDirection', { direction: 'down' }), JSON.stringify({ direction: 'down' }));
  }
  assert('setProgress 透传', roundTrip('setProgress', { value: 6.5 }), JSON.stringify({ value: 6.5 }));
  assert('EditText setText 原生默认修改 text', input.performAccessibilityAction('setText', { text: 'hello' }), true);
  assert('EditText setText 生效', input.text, 'hello');
  assert('EditText setSelection 原生生效', input.performAccessibilityAction('setSelection', { start: 1, end: 4 }), true);

  const madeActionEvt = new AccessibilityActionEvent('accessibilityaction', { action: 'click', arguments: { a: 1 } });
  assert('AccessibilityActionEvent 构造冻结 arguments',
         madeActionEvt.action === 'click' && Object.isFrozen(madeActionEvt.arguments), true);
  assert('AccessibilityActionEvent 同时给 action/custom 抛 TypeError',
         thrown(() => new AccessibilityActionEvent('accessibilityaction', { action: 'click', custom: 'x' })), 'TypeError');

  activity.setContentView(new View(activity));
}

/** @param {import('../main.js').StepContext} ctx */
export async function stepAccessibilityTalkBack(ctx) {
  const { assert, activity } = ctx;
  console.log('--- 无障碍：TalkBack 实机校验 ---');
  if (!activity) return;
  const am = application.accessibilityManager;

  const root = new FrameLayout(activity);
  const target = new TextView(activity);
  target.text = '无障碍焦点目标';
  target.contentDescription = 'tb-target';
  target.layoutParams = new LayoutParams(300, 120);
  root.addView(target);
  activity.setContentView(root);
  await settle();

  let focusEvents = 0;
  let blurEvents = 0;
  target.addEventListener('accessibilityfocus', () => { focusEvents++; });
  target.addEventListener('accessibilityblur', () => { blurEvents++; });

  let expChanges = 0;
  const onExp = () => { expChanges++; };
  am.addEventListener('touchexplorationenabledchange', onExp);

  request('talkback on');
  assert('TalkBack 打开：isTouchExplorationEnabled === true',
         await waitFor(() => am.isTouchExplorationEnabled === true, 12000), true);
  assert('TalkBack 打开触发 touchexplorationenabledchange', await waitFor(() => expChanges >= 1, 3000), true);

  target.performAccessibilityAction('accessibilityFocus');
  assert('accessibilityfocus 触发', await waitFor(() => focusEvents >= 1, 4000), true);
  assert('isAccessibilityFocused === true', target.isAccessibilityFocused, true);
  target.performAccessibilityAction('clearAccessibilityFocus');
  assert('accessibilityblur 触发', await waitFor(() => blurEvents >= 1, 4000), true);
  assert('clearAccessibilityFocus 后 isAccessibilityFocused === false', target.isAccessibilityFocused, false);
  assert('interrupt 开着读屏时不抛', thrown(() => am.interrupt()), '没抛');

  request('talkback off');
  assert('TalkBack 关闭：isTouchExplorationEnabled === false',
         await waitFor(() => am.isTouchExplorationEnabled === false, 12000), true);
  assert('TalkBack 关闭触发 touchexplorationenabledchange', await waitFor(() => expChanges >= 2, 3000), true);
  am.removeEventListener('touchexplorationenabledchange', onExp);
  activity.setContentView(new View(activity));
}
