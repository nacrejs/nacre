// A minimal React renderer for AppKit, built on react-reconciler.
import createReconciler from 'react-reconciler';
import { ConcurrentRoot, DefaultEventPriority, DiscreteEventPriority, NoEventPriority } from 'react-reconciler/constants';
import { createContext } from 'react';

/**
 * @typedef {{ text: string, hidden: boolean, label: NSView | null }} TextNode
 * @typedef {import('react-reconciler').HostConfig<string, Record<string, unknown>, NSView, NSView,
 *   TextNode, never, never, never, never, NSView | TextNode, string, never, number, -1, null, null,
 *   null, never, never, never>} HostConfig
 */

function createLabel() {
  const tf = new NSTextField();
  tf.isEditable = false;
  tf.isBordered = false;
  tf.drawsBackground = false;
  return tf;
}

/** @type {Record<string, () => NSView>} */
const HOST = {
  'ns-view': () => new NSView(),
  'ns-stack-view': () => new NSStackView(),
  'ns-label': createLabel,
  'ns-button': () => {
    const b = new NSButton();
    b.bezelStyle = 'push';
    return b;
  },
  'ns-text-field': () => new NSTextField(),
};

/**
 * @typedef {{ listeners: Map<string, EventListener>, texts: TextNode[], defaults: Map<string, unknown> }} Extra
 * @type {WeakMap<NSView, Extra>}
 */
const extras = new WeakMap();
/** @param {NSView} view */
function extra(view) {
  let found = extras.get(view);
  if (!found) extras.set(view, (found = { listeners: new Map(), texts: [], defaults: new Map() }));
  return found;
}

let currentPriority = NoEventPriority;

/** @param {NSView} view @param {string} name @param {unknown} handler */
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

/** @param {NSView} view @param {string} key @param {unknown} value */
function setProp(view, key, value) {
  if (key === 'children' || key === 'ref') return;
  if (/^on[A-Z]/.test(key)) {
    setListener(view, key.slice(2).toLowerCase(), value);
  } else if (key === 'stringValue' && view instanceof NSTextField) {
    const str = value == null ? '' : String(value);
    if (view.stringValue !== str) view.stringValue = str;
  } else {
    const { defaults } = extra(view);
    if (!defaults.has(key)) defaults.set(key, Reflect.get(view, key));
    Reflect.set(view, key, value === undefined ? defaults.get(key) : value);
  }
}

/** @param {NSView | null} label */
function showText(label) {
  if (label instanceof NSTextField) label.stringValue = extra(label).texts.map((n) => (n.hidden ? '' : n.text)).join('');
}

/** @param {NSView} parent @param {NSView | TextNode} child @param {NSView | TextNode | null} before */
function attach(parent, child, before) {
  if (!(child instanceof NSView)) {
    const { texts } = extra(parent);
    if (texts.includes(child)) texts.splice(texts.indexOf(child), 1);
    const at = before === null || before instanceof NSView ? -1 : texts.indexOf(before);
    texts.splice(at < 0 ? texts.length : at, 0, child);
    child.label = parent;
    showText(parent);
  } else if (parent instanceof NSStackView) {
    if (parent.views.includes(child)) parent.removeArrangedSubview(child);
    const atIndex = before instanceof NSView ? parent.views.indexOf(before) : -1;
    if (atIndex >= 0) parent.insertArrangedSubview(child, { atIndex });
    else parent.addArrangedSubview(child);
  } else if (before instanceof NSView) {
    parent.addSubview(child, { positioned: 'below', relativeTo: before });
  } else {
    parent.addSubview(child);
  }
}

/** @param {NSView} parent @param {NSView | TextNode} child */
function detach(parent, child) {
  if (child instanceof NSView) {
    if (parent instanceof NSStackView) parent.removeArrangedSubview(child);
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
  rendererVersion: '0.0.0', rendererPackageName: 'nacre-example-react-macos', extraDevToolsConfig: null,
  getRootHostContext: () => 'root',
  getChildHostContext: (_parentContext, type) => type,
  createInstance(type, props, _root, parentType) {
    if (parentType === 'ns-label') throw new Error(`<${type}> cannot be inside <ns-label>`);
    const create = Object.hasOwn(HOST, type) ? HOST[type] : undefined;
    if (!create) throw new Error(`Unknown host component <${type}>`);
    const view = create();
    for (const key in props) if (props[key] !== undefined) setProp(view, key, props[key]);
    return view;
  },
  createTextInstance(text, _root, parentType) {
    if (parentType !== 'ns-label') throw new Error(`Text "${text}" must be inside <ns-label>`);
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
  clearContainer(container) { for (const view of [...container.subviews]) view.removeFromSuperview(); },
  commitUpdate(view, _type, oldProps, newProps) {
    for (const key in oldProps) if (!(key in newProps)) setProp(view, key, undefined);
    for (const key in newProps) if (newProps[key] !== oldProps[key]) setProp(view, key, newProps[key]);
  },
  commitTextUpdate(node, _oldText, newText) { node.text = newText; showText(node.label); },
  hideInstance(view) { view.isHidden = true; },
  unhideInstance(view, props) { view.isHidden = props.isHidden === true; },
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
/** @type {WeakMap<NSView, ReturnType<typeof reconciler.createContainer>>} */
const roots = new WeakMap();

/** @param {import('react').ReactNode} element @param {NSView} container */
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

/** @param {NSView} container */
export function unmount(container) {
  render(null, container);
  roots.delete(container);
}
