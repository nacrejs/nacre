// Accessibility semantics on View, AccessibilityDelegate node/actions, and application.accessibilityManager.

type ImportantForAccessibility = 'auto' | 'yes' | 'no' | 'noHideDescendants';
type AccessibilityLiveRegion = 'none' | 'polite' | 'assertive';
type AccessibilityDataSensitive = 'auto' | 'yes' | 'no';
type AccessibilityContent = 'icons' | 'text' | 'controls';

type AccessibilityRole =
  | 'none' | 'button' | 'togglebutton' | 'checkbox' | 'radio' | 'switch' | 'img' | 'textbox' | 'slider'
  | 'progressbar' | 'combobox' | 'spinbutton' | 'list' | 'grid' | 'tablist' | 'pager' | 'scrollview'
  | 'horizontalscrollview';

type AccessibilityAction =
  | 'accessibilityFocus' | 'clearAccessibilityFocus' | 'clearFocus' | 'clearSelection' | 'click' | 'collapse'
  | 'contextClick' | 'copy' | 'cut' | 'dismiss' | 'expand' | 'focus' | 'hideTooltip' | 'imeEnter' | 'longClick'
  | 'moveWindow' | 'nextAtMovementGranularity' | 'nextHtmlElement' | 'pageDown' | 'pageLeft' | 'pageRight'
  | 'pageUp' | 'paste' | 'pressAndHold' | 'previousAtMovementGranularity' | 'previousHtmlElement'
  | 'scrollBackward' | 'scrollDown' | 'scrollForward' | 'scrollLeft' | 'scrollRight' | 'scrollToPosition'
  | 'scrollUp' | 'select' | 'setProgress' | 'setSelection' | 'setText' | 'showOnScreen' | 'showTooltip'
  | 'dragStart' | 'dragDrop' | 'dragCancel' | 'showTextSuggestions' | 'scrollInDirection';

type AccessibilityMovementGranularity = 'character' | 'word' | 'line' | 'paragraph' | 'page';
type AccessibilityScrollDirection = 'backward' | 'forward' | 'left' | 'up' | 'right' | 'down';

interface AccessibilityActionArgumentsMap {
  setText: { text: string | null };
  setSelection: { start?: number | null; end?: number | null } | undefined;
  setProgress: { value: number };
  scrollToPosition: { row: number; column?: number | null };
  /** Target position in native physical pixels (`px`). */
  moveWindow: { x: number; y: number };
  nextAtMovementGranularity: { granularity: AccessibilityMovementGranularity; extendSelection?: boolean };
  previousAtMovementGranularity: { granularity: AccessibilityMovementGranularity; extendSelection?: boolean };
  nextHtmlElement: { element: string };
  previousHtmlElement: { element: string };
  scrollInDirection: { direction: AccessibilityScrollDirection };
  pressAndHold: { duration?: number | null } | undefined;
  scrollForward: { amount?: number | null } | undefined;
  scrollBackward: { amount?: number | null } | undefined;
  scrollUp: { amount?: number | null } | undefined;
  scrollDown: { amount?: number | null } | undefined;
  scrollLeft: { amount?: number | null } | undefined;
  scrollRight: { amount?: number | null } | undefined;
}

interface AccessibilityActionArguments {
  readonly text?: string;
  readonly start?: number | null;
  readonly end?: number | null;
  readonly value?: number | null;
  readonly row?: number | null;
  readonly column?: number | null;
  readonly x?: number | null;
  readonly y?: number | null;
  readonly granularity?: AccessibilityMovementGranularity | null;
  readonly extendSelection?: boolean;
  readonly element?: string | null;
  readonly direction?: AccessibilityScrollDirection | null;
  readonly duration?: number | null;
  readonly amount?: number | null;
}

type AccessibilityActionInit =
  | { action: AccessibilityAction; label?: string | null; remove?: false; custom?: undefined }
  | { action: AccessibilityAction; remove: true; label?: null; custom?: undefined }
  | { custom: string; label: string; action?: undefined; remove?: undefined };

type AccessibilityActionEntry =
  | { readonly action: AccessibilityAction; readonly label: string | null; readonly remove?: undefined }
  | { readonly action: AccessibilityAction; readonly remove: true; readonly label?: undefined }
  | { readonly custom: string; readonly label: string; readonly remove?: undefined };

interface AccessibilityActionEventInit extends EventInit {
  action?: AccessibilityAction | null;
  custom?: string | null;
  arguments?: object | null;
}

declare class AccessibilityActionEvent extends Event {
  constructor(type: string, init: AccessibilityActionEventInit);
  readonly action: AccessibilityAction | null;
  readonly custom: string | null;
  readonly arguments: AccessibilityActionArguments | null;
}

type AccessibilityRangeType = 'int' | 'float' | 'percent' | 'indeterminate';

type AccessibilityRangeInfoInit =
  | { type: 'int' | 'float' | 'percent'; min?: number | null; max?: number | null; current: number }
  | { type: 'indeterminate'; min?: null; max?: null; current?: null };

type AccessibilityRangeInfo =
  | { readonly type: 'int' | 'float' | 'percent'; readonly min: number | null; readonly max: number | null;
      readonly current: number }
  | { readonly type: 'indeterminate'; readonly min: null; readonly max: null; readonly current: null };

type AccessibilitySelectionMode = 'none' | 'single' | 'multiple';

interface AccessibilityCollectionInfoInit {
  rowCount?: number | null;
  columnCount?: number | null;
  isHierarchical?: boolean;
  selectionMode?: AccessibilitySelectionMode;
  itemCount?: number | null;
  importantForAccessibilityItemCount?: number | null;
}

interface AccessibilityCollectionInfo {
  readonly rowCount: number | null;
  readonly columnCount: number | null;
  readonly isHierarchical: boolean;
  readonly selectionMode: AccessibilitySelectionMode;
  readonly itemCount?: number | null;
  readonly importantForAccessibilityItemCount?: number | null;
}

type AccessibilitySortDirection = 'none' | 'ascending' | 'descending' | 'other';

interface AccessibilityCollectionItemInfoInit {
  rowIndex?: number;
  rowSpan?: number;
  columnIndex?: number;
  columnSpan?: number;
  rowTitle?: string | null;
  columnTitle?: string | null;
  sortDirection?: AccessibilitySortDirection;
}

interface AccessibilityCollectionItemInfo {
  readonly rowIndex: number;
  readonly rowSpan: number;
  readonly columnIndex: number;
  readonly columnSpan: number;
  readonly rowTitle?: string | null;
  readonly columnTitle?: string | null;
  readonly sortDirection?: AccessibilitySortDirection;
}

interface ViewEventMap {
  'accessibilityaction': AccessibilityActionEvent;
  'accessibilityfocus': Event;
  'accessibilityblur': Event;
}

interface View {
  contentDescription: string | null;
  stateDescription: string | null;
  tooltipText: string | null;
  accessibilityPaneTitle: string | null;
  isAccessibilityHeading: boolean;
  isScreenReaderFocusable: boolean;
  accessibilityLiveRegion: AccessibilityLiveRegion;
  accessibilityDataSensitive?: AccessibilityDataSensitive;
  labelFor: View | null;
  accessibilityTraversalBefore: View | null;
  accessibilityTraversalAfter: View | null;
  importantForAccessibility: ImportantForAccessibility;
  accessibilityRole: AccessibilityRole | null;
  accessibilityChecked: boolean | 'partial' | null;
  get accessibilityActions(): readonly AccessibilityActionEntry[];
  set accessibilityActions(value: Iterable<AccessibilityActionInit>);
  accessibilityRoleDescription: string | null;
  get accessibilityRangeInfo(): AccessibilityRangeInfo | null;
  set accessibilityRangeInfo(value: AccessibilityRangeInfoInit | null);
  accessibilityExpanded?: boolean | 'partial' | null;
  get accessibilityCollectionInfo(): AccessibilityCollectionInfo | null;
  set accessibilityCollectionInfo(value: AccessibilityCollectionInfoInit | null);
  get accessibilityCollectionItemInfo(): AccessibilityCollectionItemInfo | null;
  set accessibilityCollectionItemInfo(value: AccessibilityCollectionItemInfoInit | null);
  readonly isAccessibilityFocused: boolean;
  performAccessibilityAction<A extends keyof AccessibilityActionArgumentsMap>(
    action: A, ...args: undefined extends AccessibilityActionArgumentsMap[A]
      ? [arguments?: AccessibilityActionArgumentsMap[A] | null]
      : [arguments: AccessibilityActionArgumentsMap[A]]): boolean;
  performAccessibilityAction(action: Exclude<AccessibilityAction, keyof AccessibilityActionArgumentsMap>): boolean;
}

interface AccessibilityManagerEventMap {
  'enabledchange': Event;
  'touchexplorationenabledchange': Event;
  'audiodescriptionrequestedchange': Event;
  'highcontrasttextenabledchange': Event;
}

declare class AccessibilityManager extends EventTarget {
  private constructor();
  readonly isEnabled: boolean;
  readonly isTouchExplorationEnabled: boolean;
  /** 32-bit ARGB focus highlight color integer. Android 12 and later. */
  readonly accessibilityFocusColor?: number;
  /** Focus highlight stroke thickness in native pixels (`px`). Android 12 and later. */
  readonly accessibilityFocusStrokeWidth?: number;
  /** Android 13 and later. */
  readonly isAudioDescriptionRequested?: boolean;
  /** Android 16 and later. */
  readonly isHighContrastTextEnabled?: boolean;
  getRecommendedTimeoutMillis(originalTimeout: number, uiContentFlags: readonly AccessibilityContent[]): number;
  interrupt(): void;

  addEventListener<K extends keyof AccessibilityManagerEventMap>(
    type: K,
    callback: ((event: AccessibilityManagerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof AccessibilityManagerEventMap>(
    type: K,
    callback: ((event: AccessibilityManagerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

interface Application {
  readonly accessibilityManager: AccessibilityManager;
}
