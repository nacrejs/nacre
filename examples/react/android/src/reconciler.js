// A minimal React renderer for Android views, built on react-reconciler. React works out what
// changed; this file turns the changes into calls on native objects: `new TextView(activity)`,
// property setters, addView / removeView, addEventListener. There is no DOM and no layout engine.
//
// The host components (the lowercase tags):
// - The tag is the native class with a lowercase first letter: <text-view> is a TextView
// - A prop is the native property of the same name (`textSize`, `background`, `layoutParams`...)
// - `onXxx` listens for the native event `xxx`: `onClick` is `click`, `onInput` is `input`
// - Raw text may only go inside <text-view>, which shows its text children joined together
// - <edit-text text={...}> is a controlled field
import createReconciler from 'react-reconciler';
import { ConcurrentRoot, DefaultEventPriority, DiscreteEventPriority, NoEventPriority } from 'react-reconciler/constants';
import { createContext } from 'react';

/**
 * A raw text child of a <text-view>; not a view. The host context is the parent's tag.
 * @typedef {{ text: string, hidden: boolean, label: View | null }} TextNode
 * @typedef {import('react-reconciler').HostConfig<string, Record<string, unknown>, ViewGroup, View,
 *   TextNode, never, never, never, never, View | TextNode, string, never, number, -1, null, null,
 *   null, never, never, never>} HostConfig
 */

/**
 * The host components: tag -> how to create the view.
 * @type {Record<string, (activity: Activity) => View>}
 */
const HOST = {
  'linear-layout': (activity) => new LinearLayout(activity),
  'text-view': (activity) => new TextView(activity),
  'edit-text': (activity) => new EditText(activity),
};

/**
 * Per view: the listeners the renderer added, a text view's text nodes, and each prop's native
 * value from before it was first set (put back when the prop goes away)
 * @typedef {{ listeners: Map<string, EventListener>, texts: TextNode[], defaults: Map<string, unknown> }} Extra
 * @type {WeakMap<View, Extra>}
 */
const extras = new WeakMap();
/** @param {View} view */
function extra(view) {
  let found = extras.get(view);
  if (!found) extras.set(view, (found = { listeners: new Map(), texts: [], defaults: new Map() }));
  return found;
}

/** @type {WeakMap<ViewGroup, Activity>} */
const rootActivities = new WeakMap();

let currentPriority = NoEventPriority;

/** @param {View} view @param {string} name @param {unknown} handler */
function setListener(view, name, handler) {
  const { listeners } = extra(view);
  const previous = listeners.get(name);
  if (previous) view.removeEventListener(name, previous);
  listeners.delete(name);
  if (typeof handler !== 'function') return;
  const listener = (/** @type {Event} */ event) => {
    const outer = currentPriority;
    currentPriority = DiscreteEventPriority;
    try { handler(event); } finally { currentPriority = outer; }
  };
  listeners.set(name, listener);
  view.addEventListener(name, listener);
}

/** `undefined` means the prop went away. @param {View} view @param {string} key @param {unknown} value */
function setProp(view, key, value) {
  if (key === 'children' || key === 'ref') return;
  if (/^on[A-Z]/.test(key)) {
    setListener(view, key.slice(2).toLowerCase(), value);
  } else if (key === 'text' && view instanceof EditText) {
    // Write only when it differs: the field already shows what the user typed, and writing `text`
    // moves the caret to the start
    const next = value == null ? '' : String(value);
    if (view.text !== next) view.text = next;
  } else if (key === 'padding') {
    const [l, t, r, b] = Array.isArray(value) ? value : [0, 0, 0, 0];
    view.setPadding(l, t, r, b);
  } else if (key === 'singleLine' && view instanceof TextView) {
    view.setSingleLine(Boolean(value));
  } else if (key === 'textColor' && view instanceof TextView) {
    const { defaults } = extra(view);
    if (!defaults.has(key)) defaults.set(key, view.textColor);
    view.setTextColor(typeof value === 'number' ? value : /** @type {number} */ (defaults.get(key)));
  } else {
    const { defaults } = extra(view);
    if (!defaults.has(key)) defaults.set(key, Reflect.get(view, key));
    Reflect.set(view, key, value === undefined ? defaults.get(key) : value);
  }
}

/** A text view shows its text nodes joined. @param {View | null} label */
function showText(label) {
  if (label instanceof TextView) label.text = extra(label).texts.map((n) => (n.hidden ? '' : n.text)).join('');
}

/** @param {ViewGroup} parent @param {View} child */
function indexOfChild(parent, child) {
  for (let i = 0; i < parent.childCount; i++) {
    if (parent.getChildAt(i) === child) return i;
  }
  return -1;
}

/** @param {View} parent @param {View | TextNode} child @param {View | TextNode | null} before */
function attach(parent, child, before) {
  if (!(child instanceof View)) {
    const { texts } = extra(parent);
    if (texts.includes(child)) texts.splice(texts.indexOf(child), 1);
    const at = before === null || before instanceof View ? -1 : texts.indexOf(before);
    texts.splice(at < 0 ? texts.length : at, 0, child);
    child.label = parent;
    showText(parent);
  } else if (parent instanceof ViewGroup) {
    if (indexOfChild(parent, child) >= 0) parent.removeView(child);
    const index = before instanceof View ? indexOfChild(parent, before) : -1;
    if (index >= 0) parent.addView(child, index);
    else parent.addView(child);
  }
}

/** @param {View} parent @param {View | TextNode} child */
function detach(parent, child) {
  if (child instanceof View) {
    if (parent instanceof ViewGroup) parent.removeView(child);
  } else {
    const { texts } = extra(parent);
    texts.splice(texts.indexOf(child), 1);
    child.label = null;
    showText(parent);
  }
}

/** @type {HostConfig} */
const hostConfig = {
  supportsMutation: true, supportsPersistence: false, supportsHydration: false, isPrimaryRenderer: true,
  rendererVersion: '0.0.0', rendererPackageName: 'nacre-example-react-android', extraDevToolsConfig: null,
  getRootHostContext: () => 'root',
  getChildHostContext: (parentContext, type) => type,
  createInstance(type, props, root, parentType) {
    if (parentType === 'text-view') throw new Error(`<${type}> is inside <text-view>, which can only hold text`);
    if (parentType === 'edit-text') throw new Error(`<${type}> is inside <edit-text>, which cannot hold children`);
    const create = Object.hasOwn(HOST, type) ? HOST[type] : undefined;
    if (!create) throw new Error(`Unknown host component <${type}>; known: ${Object.keys(HOST).join(', ')}`);
    const activity = rootActivities.get(root);
    if (!activity) throw new Error('Missing Activity for React root container');
    const view = create(activity);
    for (const key in props) if (props[key] !== undefined) setProp(view, key, props[key]);
    return view;
  },
  createTextInstance(text, root, parentType) {
    if (parentType !== 'text-view') throw new Error(`Text "${text}" is outside <text-view>, the only tag that holds text`);
    return { text, hidden: false, label: null };
  },
  appendInitialChild: (parent, child) => attach(parent, child, null),
  finalizeInitialChildren: () => false,
  shouldSetTextContent: () => false,
  getPublicInstance: (instance) => instance,
  prepareForCommit: () => null,
  resetAfterCommit() {},
  preparePortalMount() {},
  appendChild: (parent, child) => attach(parent, child, null),
  appendChildToContainer: (container, child) => attach(container, child, null),
  insertBefore: (parent, child, before) => attach(parent, child, before),
  insertInContainerBefore: (container, child, before) => attach(container, child, before),
  removeChild: (parent, child) => detach(parent, child),
  removeChildFromContainer: (container, child) => detach(container, child),
  clearContainer(container) { container.removeAllViews(); },
  commitUpdate(view, type, oldProps, newProps) {
    for (const key in oldProps) if (!(key in newProps)) setProp(view, key, undefined);
    for (const key in newProps) if (newProps[key] !== oldProps[key]) setProp(view, key, newProps[key]);
  },
  commitTextUpdate(node, oldText, newText) { node.text = newText; showText(node.label); },
  hideInstance(view) { view.visibility = 'gone'; },
  unhideInstance(view, props) { Reflect.set(view, 'visibility', props.visibility ?? 'visible'); },
  hideTextInstance(node) { node.hidden = true; showText(node.label); },
  unhideTextInstance(node, text) { node.hidden = false; node.text = text; showText(node.label); },
  scheduleTimeout: setTimeout, cancelTimeout: clearTimeout, noTimeout: -1,
  supportsMicrotasks: true, scheduleMicrotask: queueMicrotask,
  setCurrentUpdatePriority(priority) { currentPriority = priority; },
  getCurrentUpdatePriority: () => currentPriority,
  resolveUpdatePriority: () => (currentPriority !== NoEventPriority ? currentPriority : DefaultEventPriority),
  resolveEventType: () => null, resolveEventTimeStamp: () => -1.1, trackSchedulerEvent() {},
  shouldAttemptEagerTransition: () => false,
  requestPostPaintCallback(callback) { setTimeout(() => callback(performance.now())); },
  NotPendingTransition: null, HostTransitionContext: createContext(null), resetFormInstance() {},
  maySuspendCommit: () => false, maySuspendCommitOnUpdate: () => false, maySuspendCommitInSyncRender: () => false,
  preloadInstance: () => true, startSuspendingCommit: () => null, suspendInstance() {},
  suspendOnActiveViewTransition() {}, waitForCommitToBeReady: () => null, getSuspendedCommitReason: () => null,
  getInstanceFromNode: () => null, getInstanceFromScope: () => null, prepareScopeUpdate() {},
  beforeActiveInstanceBlur() {}, afterActiveInstanceBlur() {}, detachDeletedInstance() {},
  bindToConsole: (method, args) => () => Reflect.apply(Reflect.get(console, method), console, args),
};

const reconciler = createReconciler(hostConfig);
/** @type {WeakMap<ViewGroup, ReturnType<typeof reconciler.createContainer>>} */
const roots = new WeakMap();

/**
 * Render into `container` (a LinearLayout or another ViewGroup), or update what is there.
 * @param {import('react').ReactNode} element
 * @param {ViewGroup} container
 * @param {Activity} [activity]
 */
export function render(element, container, activity) {
  if (activity) rootActivities.set(container, activity);
  let root = roots.get(container);
  if (!root) {
    const { defaultOnUncaughtError, defaultOnCaughtError, defaultOnRecoverableError } = reconciler;
    root = reconciler.createContainer(container, ConcurrentRoot, null, false, null, '', defaultOnUncaughtError,
      defaultOnCaughtError, defaultOnRecoverableError, () => {}, null);
    roots.set(container, root);
  }
  reconciler.updateContainerSync(element, root, null, null);
  reconciler.flushSyncWork();
}

/** Unmount what `render` put into `container`. @param {ViewGroup} container */
export function unmount(container) {
  render(null, container);
  roots.delete(container);
  rootActivities.delete(container);
}
