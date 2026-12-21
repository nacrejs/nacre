// Rich text spans: SpannableStringBuilder, nine span classes, and rich text support on TextView.

// ---- Enums ----

/** Text style passed to `StyleSpan`. */
type SpanStyle = 'normal' | 'bold' | 'italic' | 'boldItalic';

/**
 * How an existing span range grows or stays fixed when text is inserted at its boundaries.
 * `'exclusiveExclusive'` is the default.
 */
type SpanFlag = 'exclusiveExclusive' | 'exclusiveInclusive' | 'inclusiveExclusive' | 'inclusiveInclusive';

// ---- Span classes ----

/** Colors the foreground text of the covered range. */
declare class ForegroundColorSpan {
  /** `color` must be a CSS color string; invalid strings throw a `TypeError`. */
  constructor(color: string);
  readonly color: string;
}

/** Colors the background behind the covered range. */
declare class BackgroundColorSpan {
  /** `color` must be a CSS color string; invalid strings throw a `TypeError`. */
  constructor(color: string);
  readonly color: string;
}

/** Sets an absolute font size on the covered range, in dp (scaling with system font size by default). */
declare class AbsoluteSizeSpan {
  /** `size` must be greater than `0`. `fontScaling` defaults to `true`. */
  constructor(size: number, options?: { fontScaling?: boolean });
  readonly size: number;
  readonly fontScaling: boolean;
}

/** Scales the current font size on the covered range by `proportion`. */
declare class RelativeSizeSpan {
  /** `proportion` must be greater than `0`. */
  constructor(proportion: number);
  readonly proportion: number;
}

/** Applies bold and/or italic styling to the covered range. */
declare class StyleSpan {
  constructor(style: SpanStyle);
  readonly style: SpanStyle;
}

/** Draws an underline under the covered range. */
declare class UnderlineSpan {
  constructor();
}

/** Draws a line through the middle of the covered range. */
declare class StrikethroughSpan {
  constructor();
}

/** Sets a custom `Typeface` on the covered range. */
declare class TypefaceSpan {
  constructor(typeface: Typeface);
  readonly typeface: Typeface;
}

interface ClickableSpanEventMap {
  /** Dispatched when the user taps this span inside an attached `TextView`. */
  'click': Event;
}

/** Marks a text range as clickable inside a `TextView`, dispatching `'click'` when tapped. */
declare class ClickableSpan extends EventTarget {
  constructor(options?: {
    /** Link color in CSS syntax, or `null` to use the system link color. Defaults to `null`. */
    color?: string | null;
    /** Whether to underline the clickable text. Defaults to `true`. */
    isUnderlineText?: boolean;
  });
  readonly color: string | null;
  readonly isUnderlineText: boolean;

  addEventListener<K extends keyof ClickableSpanEventMap>(
    type: K,
    callback: ((event: ClickableSpanEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof ClickableSpanEventMap>(
    type: K,
    callback: ((event: ClickableSpanEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

/** Union of all built-in span classes supported by `SpannableStringBuilder`. */
type TextSpan =
  | ForegroundColorSpan
  | BackgroundColorSpan
  | AbsoluteSizeSpan
  | RelativeSizeSpan
  | StyleSpan
  | UnderlineSpan
  | StrikethroughSpan
  | TypefaceSpan
  | ClickableSpan;

// ---- SpannableStringBuilder ----

/** Mutable rich text buffer pairing UTF-16 text with style and click spans, assignable to `TextView.text`. */
declare class SpannableStringBuilder {
  constructor(text?: string);
  /** Length of the plain text in UTF-16 code units. */
  readonly length: number;
  toString(): string;
  /** Appends `text` and optionally applies one span or an array of spans over the appended range. */
  append(text: string, spans?: TextSpan | readonly TextSpan[], flags?: SpanFlag): this;
  insert(where: number, text: string): this;
  delete(start: number, end: number): this;
  replace(start: number, end: number, text: string): this;
  setSpan(span: TextSpan, start: number, end: number, flags?: SpanFlag): this;
  removeSpan(span: TextSpan): this;
  clearSpans(): this;
  clear(): this;
  getSpans(options?: { start?: number; end?: number }): readonly TextSpan[];
  getSpanStart(span: TextSpan): number;
  getSpanEnd(span: TextSpan): number;
  getSpanFlags(span: TextSpan): SpanFlag | null;
}
