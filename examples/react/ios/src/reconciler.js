// A minimal React renderer for UIKit, built on react-reconciler. React works out what changed; this
// file turns the changes into calls on native objects: `new UILabel()`, property setters,
// addArrangedSubview / addSubview, addEventListener. There is no DOM and no layout engine: a
// UIStackView lays out its arranged subviews, anything else is up to Auto Layout.
//
// The host components (the lowercase tags):
// - The tag is the native class in kebab-case (like Web Components): <ui-label> is a UILabel
// - A prop is the native property of the same name (`numberOfLines`, `backgroundColor`...)
// - `onXxx` listens for the native event `xxx`: `onClick` is `click`, `onInput` is `input`
// - Raw text may only go inside <ui-label>, which shows its text children joined together
// - <ui-button title="..."> sets the button's title; <ui-text-field text={...}> is a controlled field
import createReconciler from 'react-reconciler';
import { ConcurrentRoot, DefaultEventPriority, DiscreteEventPriority, NoEventPriority } from 'react-reconciler/constants';
import { createContext } from 'react';

/**
 * A raw text child of a <ui-label>; not a view. The host context is the parent's tag.
 * @typedef {{ text: string, hidden: boolean, label: UIView | null }} TextNode
 * @typedef {import('react-reconciler').HostConfig<string, Record<string, unknown>, UIView, UIView,
 *   TextNode, never, never, never, never, UIView | TextNode, string, never, number, -1, null, null,
 *   null, never, never, never>} HostConfig
 */

/** The host components: tag -> how to create the native view @type {Record<string, () => UIView>} */
const HOST = {
  'ui-view': () => new UIView(),
  'ui-stack-view': () => new UIStackView(),
  'ui-label': () => new UILabel(),
  'ui-button': () => UIButton.buttonWithType('system'),
  'ui-text-field': () => new UITextField(),
};

/**
 * Per view: the listeners the renderer added, a label's text nodes, and each prop's native value
 * from before it was first set (put back when the prop goes away)
 * @typedef {{ listeners: Map<string, EventListener>, texts: TextNode[], defaults: Map<string, unknown> }} Extra
 * @type {WeakMap<UIView, Extra>}
 */
const extras = new WeakMap();
/** @param {UIView} view */
function extra(view) {
  let found = extras.get(view);
  if (!found) extras.set(view, (found = { listeners: new Map(), texts: [], defaults: new Map() }));
  return found;
}

// Handlers run at discrete priority, like a click in React DOM: the state updates they make are
// committed in a microtask, before the next native event, so a controlled field is never stale
let currentPriority = NoEventPriority;

/** @param {UIView} view @param {string} name @param {unknown} handler */
function setListener(view, name, handler) {
  const { listeners } = extra(view);
  // Remove the previous listener first: never registered twice, never a stale closure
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

/** `undefined` means the prop went away. @param {UIView} view @param {string} key @param {unknown} value */
function setProp(view, key, value) {
  if (key === 'children' || key === 'ref') return;
  if (/^on[A-Z]/.test(key)) {
    setListener(view, key.slice(2).toLowerCase(), value);
  } else if (key === 'title' && view instanceof UIButton) {
    view.setTitle(value == null ? null : String(value), { forState: ['normal'] });
  } else if (key === 'text' && view instanceof UITextField) {
    // Write only when it differs: the field already shows what the user typed
    if (view.text !== value) view.text = value == null ? '' : String(value);
  } else {
    const { defaults } = extra(view);
    if (!defaults.has(key)) defaults.set(key, Reflect.get(view, key));
    Reflect.set(view, key, value === undefined ? defaults.get(key) : value);
  }
}

/** A label shows its text nodes joined. @param {UIView | null} label */
function showText(label) {
  if (label instanceof UILabel) label.text = extra(label).texts.map((n) => (n.hidden ? '' : n.text)).join('');
}

/** @param {UIView} parent @param {UIView | TextNode} child @param {UIView | TextNode | null} before */
function attach(parent, child, before) {
  if (!(child instanceof UIView)) {
    const { texts } = extra(parent);
    if (texts.includes(child)) texts.splice(texts.indexOf(child), 1);
    const at = before === null || before instanceof UIView ? -1 : texts.indexOf(before);
    texts.splice(at < 0 ? texts.length : at, 0, child);
    child.label = parent;
    showText(parent);
  } else if (parent instanceof UIStackView) {
    // A moved view is taken out of the arrangement first, so the index is worked out without it
    if (parent.arrangedSubviews.includes(child)) parent.removeArrangedSubview(child);
    const atIndex = before instanceof UIView ? parent.arrangedSubviews.indexOf(before) : -1;
    if (atIndex >= 0) parent.insertArrangedSubview(child, { atIndex });
    else parent.addArrangedSubview(child);
  } else if (before instanceof UIView) {
    parent.insertSubview(child, { belowSubview: before });
  } else {
    parent.addSubview(child);
  }
}

/** @param {UIView} parent @param {UIView | TextNode} child */
function detach(parent, child) {
  if (child instanceof UIView) {
    // removeArrangedSubview alone leaves it on screen as a plain subview
    if (parent instanceof UIStackView) parent.removeArrangedSubview(child);
    child.removeFromSuperview();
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
  rendererVersion: '0.0.0', rendererPackageName: 'nacre-example-react-ios', extraDevToolsConfig: null,
  getRootHostContext: () => 'root',
  getChildHostContext: (parentContext, type) => type,
  createInstance(type, props, root, parentType) {
    if (parentType === 'ui-label') throw new Error(`<${type}> is inside <ui-label>, which can only hold text`);
    const create = Object.hasOwn(HOST, type) ? HOST[type] : undefined;
    if (!create) throw new Error(`Unknown host component <${type}>; known: ${Object.keys(HOST).join(', ')}`);
    const view = create();
    for (const key in props) if (props[key] !== undefined) setProp(view, key, props[key]);
    return view;
  },
  createTextInstance(text, root, parentType) {
    if (parentType !== 'ui-label') throw new Error(`Text "${text}" is outside <ui-label>, the only tag that holds text`);
    return { text, hidden: false, label: null };
  },
  appendInitialChild: (parent, child) => attach(parent, child, null),
  finalizeInitialChildren: () => false,
  shouldSetTextContent: () => false,
  getPublicInstance: (instance) => instance,
  prepareForCommit: () => null,
  resetAfterCommit() {},
  preparePortalMount() {},
  // Mutation: the changes React worked out, applied to the native views
  appendChild: (parent, child) => attach(parent, child, null),
  appendChildToContainer: (container, child) => attach(container, child, null),
  insertBefore: (parent, child, before) => attach(parent, child, before),
  insertInContainerBefore: (container, child, before) => attach(container, child, before),
  removeChild: (parent, child) => detach(parent, child),
  removeChildFromContainer: (container, child) => detach(container, child),
  clearContainer(container) { for (const view of container.subviews) view.removeFromSuperview(); },
  commitUpdate(view, type, oldProps, newProps) {
    for (const key in oldProps) if (!(key in newProps)) setProp(view, key, undefined);
    for (const key in newProps) if (newProps[key] !== oldProps[key]) setProp(view, key, newProps[key]);
  },
  commitTextUpdate(node, oldText, newText) { node.text = newText; showText(node.label); },
  // <Suspense> and <Activity> hide content while keeping it
  hideInstance(view) { view.isHidden = true; },
  unhideInstance(view, props) { view.isHidden = props.isHidden === true; },
  hideTextInstance(node) { node.hidden = true; showText(node.label); },
  unhideTextInstance(node, text) { node.hidden = false; node.text = text; showText(node.label); },
  // Scheduling. Nacre has setTimeout and queueMicrotask but no MessageChannel: the scheduler
  // package falls back to setTimeout on its own
  scheduleTimeout: setTimeout, cancelTimeout: clearTimeout, noTimeout: -1,
  supportsMicrotasks: true, scheduleMicrotask: queueMicrotask,
  setCurrentUpdatePriority(priority) { currentPriority = priority; },
  getCurrentUpdatePriority: () => currentPriority,
  resolveUpdatePriority: () => (currentPriority !== NoEventPriority ? currentPriority : DefaultEventPriority),
  resolveEventType: () => null, resolveEventTimeStamp: () => -1.1, trackSchedulerEvent() {},
  shouldAttemptEagerTransition: () => false,
  requestPostPaintCallback(callback) { setTimeout(() => callback(performance.now())); },
  // Not used here: forms, commits that wait for resources, scopes, DevTools hooks
  NotPendingTransition: null, HostTransitionContext: createContext(null), resetFormInstance() {},
  maySuspendCommit: () => false, maySuspendCommitOnUpdate: () => false, maySuspendCommitInSyncRender: () => false,
  preloadInstance: () => true, startSuspendingCommit: () => null, suspendInstance() {},
  suspendOnActiveViewTransition() {}, waitForCommitToBeReady: () => null, getSuspendedCommitReason: () => null,
  getInstanceFromNode: () => null, getInstanceFromScope: () => null, prepareScopeUpdate() {},
  beforeActiveInstanceBlur() {}, afterActiveInstanceBlur() {}, detachDeletedInstance() {},
  bindToConsole: (method, args) => () => Reflect.apply(Reflect.get(console, method), console, args),
};

const reconciler = createReconciler(hostConfig);
/** @type {WeakMap<UIView, ReturnType<typeof reconciler.createContainer>>} */
const roots = new WeakMap();

/**
 * Render into `container` (a UIStackView or another UIView), or update what is there. Synchronous:
 * the views are in place when it returns. @param {import('react').ReactNode} element @param {UIView} container
 */
export function render(element, container) {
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

/** Unmount what `render` put into `container`: effects clean up, views are removed. @param {UIView} container */
export function unmount(container) {
  render(null, container);
  roots.delete(container);
}
