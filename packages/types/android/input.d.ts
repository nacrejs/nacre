// Text input: EditText (extends TextView), and focus on View (focusable, isFocused, focus(),
// blur(), the focus / blur events).
//
// Java's inputType / imeOptions bitmasks are split into several states that each say one thing
// (inputType, isMultiline, autoCapitalize, isAutoCorrectEnabled, isSuggestionsEnabled, imeAction).
// The settings are states: written while free, they are set on the native object when the view is
// attached. The content (text) and the selection are states the user changes too: while attached
// they read what is on screen; taken out again, they keep what the user left.

// ---- Focus on View ----

/**
 * Whether a view can get focus, the four combinations of Java's setFocusable and
 * setFocusableInTouchMode:
 * - `'auto'`: Java's FOCUSABLE_AUTO; a clickable view can get focus from the keyboard and arrow keys
 * - `'notFocusable'`: never
 * - `'focusable'`: from the keyboard and arrow keys, not by tapping
 * - `'focusableInTouchMode'`: by tapping too
 */
type Focusable = 'auto' | 'notFocusable' | 'focusable' | 'focusableInTouchMode';

interface ViewEventMap {
  /** The view got focus. */
  'focus': Event;
  /** The view lost focus. */
  'blur': Event;
}

interface Activity {
  /** Currently focused JS view in this activity, or `null` if none or outside JS views. */
  readonly currentFocus: View | null;
}

interface View {
  /**
   * Whether it can get focus. Defaults to `'auto'`; `EditText` defaults to
   * `'focusableInTouchMode'`.
   */
  focusable: Focusable;
  /** Whether it has focus now. `null` while free. */
  readonly isFocused: boolean | null;
  /**
   * Currently focused JS view in this view's subtree, or `null` while free or if none.
   */
  findFocus(): View | null;
  /**
   * Takes focus; `true` if it got it. A text input whose `showSoftInputOnFocus` is `true` brings up
   * the keyboard. Throws an `InvalidStateError` `DOMException` while free.
   */
  focus(): boolean;
  /**
   * Gives up focus, when it or a view inside it has focus. If a text input had it, the keyboard is
   * hidden. Throws an `InvalidStateError` `DOMException` while free.
   */
  blur(): void;
}

// ---- Event classes ----

interface BeforeInputEventInit extends EventInit {
  start?: number;
  end?: number;
  data?: string;
  isComposing?: boolean;
}

/**
 * The user is about to change a text input's content: replace the range from `start` to `end`
 * with `data`. Dispatched before the change, only for the user's input (not for writes from code).
 * `preventDefault()` keeps the content unchanged, except while the input method is composing.
 */
declare class BeforeInputEvent extends Event {
  constructor(type: string, init?: BeforeInputEventInit);
  /** Where the replaced range starts, as a UTF-16 index. `0` if not given. */
  readonly start: number;
  /** Where the replaced range ends (exclusive), as a UTF-16 index. `0` if not given. */
  readonly end: number;
  /** The new text; `''` for a deletion. `''` if not given. */
  readonly data: string;
  /**
   * Whether the input method is composing (text not yet confirmed, such as pinyin before a
   * character is chosen). The event cannot be canceled then. `false` if not given.
   */
  readonly isComposing: boolean;
}

interface ImeActionEventInit extends EventInit {
  action?: ImeAction;
}

/**
 * The action key on the keyboard (or the hardware enter key) was pressed. `preventDefault()` skips
 * the system's default action (such as inserting a newline or moving to the next field).
 */
declare class ImeActionEvent extends Event {
  constructor(type: string, init?: ImeActionEventInit);
  /** The action the system reports; `'unspecified'` for the hardware enter key, and if not given. */
  readonly action: ImeAction;
}

// ---- EditText ----

/**
 * The kind of input: what the keyboard offers and how the content is shown. Java's InputType class
 * and variation.
 * - Text: `'text'`, `'uri'`, `'email'`, `'emailSubject'`, `'shortMessage'`, `'longMessage'`,
 *   `'personName'`, `'postalAddress'`, `'password'`, `'visiblePassword'`, `'webEditText'`,
 *   `'filter'`, `'phonetic'`, `'webEmail'`, `'webPassword'`
 * - Numbers: `'number'`, `'signedNumber'`, `'decimal'`, `'signedDecimal'`, `'numberPassword'`
 * - `'phone'`; dates and times: `'datetime'`, `'date'`, `'time'`
 * - `'none'`: no keyboard input
 */
type InputType =
  | 'text'
  | 'uri'
  | 'email'
  | 'emailSubject'
  | 'shortMessage'
  | 'longMessage'
  | 'personName'
  | 'postalAddress'
  | 'password'
  | 'visiblePassword'
  | 'webEditText'
  | 'filter'
  | 'phonetic'
  | 'webEmail'
  | 'webPassword'
  | 'number'
  | 'signedNumber'
  | 'decimal'
  | 'signedDecimal'
  | 'numberPassword'
  | 'phone'
  | 'datetime'
  | 'date'
  | 'time'
  | 'none';

/** Which letters the keyboard capitalizes on its own. */
type AutoCapitalize = 'none' | 'characters' | 'words' | 'sentences';

/** The action key on the keyboard, Java's IME_ACTION_ constants without the prefix. */
type ImeAction = 'unspecified' | 'none' | 'go' | 'search' | 'send' | 'next' | 'done' | 'previous';

/** The event object for each event name on a text input. */
interface EditTextEventMap extends ViewEventMap {
  /** The user is about to change the content; dispatched before the change, cancelable. */
  'beforeinput': BeforeInputEvent;
  /** The user changed the content. Not dispatched for writes from code. */
  'input': Event;
  /** The selection or the caret moved, also when `selection` is written from code. */
  'selectionchange': Event;
  /** The action key on the keyboard (or the hardware enter key) was pressed. */
  'imeaction': ImeActionEvent;
}

/**
 * A text input. Clickable, long-clickable and focusable by tapping by default.
 *
 * ```js
 * const field = new EditText();
 * field.hint = 'Email';
 * field.inputType = 'email';
 * field.imeAction = 'done';
 * ```
 */
declare class EditText extends TextView {
  /** Takes no arguments. The view starts out free. */
  constructor();
  /**
   * The content; the user changes it. Writing it does not dispatch `beforeinput` or `input`, and
   * moves the caret to `0`.
   */
  text: string;
  /**
   * The selection as UTF-16 indices; `start` equals `end` for a caret. Frozen. Writing clamps both
   * to the content's length; a negative index or `start` after `end` throws a `RangeError`.
   * Defaults to `{ start: 0, end: 0 }`.
   */
  selection: { readonly start: number; readonly end: number };
  /** The hint shown while there is no content; `null` for none. Defaults to `null`. */
  hint: string | null;
  /** The hint's color. Defaults to `'#00000099'`. */
  hintTextColor: string;
  /** The kind of input. Defaults to `'text'`. */
  inputType: InputType;
  /**
   * Whether the content can have several lines (enter inserts a newline). Only takes effect for the
   * text kinds of `inputType` other than the passwords; the others are always single-line. Defaults
   * to `true`.
   */
  isMultiline: boolean;
  /** Only takes effect for the text kinds of `inputType`. Defaults to `'none'`. */
  autoCapitalize: AutoCapitalize;
  /** Only takes effect for the text kinds of `inputType`. Defaults to `false`. */
  isAutoCorrectEnabled: boolean;
  /**
   * Whether the keyboard shows suggestions. Only takes effect for the text kinds of `inputType`.
   * Defaults to `true`.
   */
  isSuggestionsEnabled: boolean;
  /** The action key on the keyboard. Defaults to `'unspecified'`. */
  imeAction: ImeAction;
  /**
   * The most characters (UTF-16 code units) the user can type; `null` for no limit. Text written
   * from code is not cut. A negative number throws a `RangeError`. Defaults to `null`.
   */
  maxLength: number | null;
  /** Whether the keyboard comes up when it gets focus (by tapping or `focus()`). Defaults to `true`. */
  showSoftInputOnFocus: boolean;
  /** Defaults to `true`. */
  isCursorVisible: boolean;

  addEventListener<K extends keyof EditTextEventMap>(
    type: K,
    callback: ((event: EditTextEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /** Custom events: names the runtime does not know are JS's own events, dispatched with `dispatchEvent`. */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof EditTextEventMap>(
    type: K,
    callback: ((event: EditTextEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}
