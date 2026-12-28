// Type definitions for Typeface, View.textAlignment, TextView/EditText extended
// layout and styling APIs, and SpannableStringBuilder / 9 span classes.

type TextAlignment = 'inherit' | 'gravity' | 'textStart' | 'textEnd' | 'center' | 'viewStart' | 'viewEnd';
type BreakStrategy = 'simple' | 'highQuality' | 'balanced';
type HyphenationFrequency = 'none' | 'normal' | 'full' | 'normalFast' | 'fullFast';
type JustificationMode = 'none' | 'interWord' | 'interCharacter';
type LineBreakStyle = 'none' | 'loose' | 'normal' | 'strict' | 'noBreak' | 'auto';
type LineBreakWordStyle = 'none' | 'phrase' | 'auto';
type SpanStyle = 'normal' | 'bold' | 'italic' | 'boldItalic';
type SpanFlag = 'exclusiveExclusive' | 'exclusiveInclusive' | 'inclusiveExclusive' | 'inclusiveInclusive';

interface View {
  textAlignment: TextAlignment;
}

declare class Typeface {
  private constructor();
  static readonly DEFAULT: Typeface;
  static readonly SANS_SERIF: Typeface;
  static readonly SERIF: Typeface;
  static readonly MONOSPACE: Typeface;
  static create(family: Typeface | string | null, options?: { weight?: number; italic?: boolean } | null): Typeface;
  static createFromAsset(path: string): Typeface;
  static createFromFile(path: string): Typeface;
  readonly weight: number;
  readonly isItalic: boolean;
}

interface TextShadow {
  readonly radius: number;
  readonly dx: number;
  readonly dy: number;
  readonly color: number;
}

type TextAutoSize =
  | { readonly min: number; readonly max: number; readonly step: number }
  | { readonly sizes: readonly number[] };

interface TextView {
  typeface: Typeface | null;
  fontVariationSettings: string | null;
  fontFeatureSettings: string | null;
  textSize: number;
  letterSpacing: number;
  lineHeight: number;
  setLineSpacing(add: number, mult: number): void;
  minLines: number;
  minEms: number;
  maxEms: number;
  setEms(ems: number): void;
  minWidth: number;
  maxWidth: number;
  textColor: number;
  hintTextColor: number;
  linkTextColor: number;
  setHintTextColor(color: number): void;
  setLinkTextColor(color: number): void;
  readonly textShadow: TextShadow;
  setShadowLayer(radius: number, dx: number, dy: number, color: number): void;
  clearShadowLayer(): void;
  autoSize: TextAutoSize | null;
  breakStrategy: BreakStrategy;
  hyphenationFrequency: HyphenationFrequency;
  justificationMode: JustificationMode;
  lineBreakStyle?: LineBreakStyle;
  lineBreakWordStyle?: LineBreakWordStyle;
  textLocales: readonly string[] | null;
  marqueeRepeatLimit: number;
  textScaleX: number;
  isElegantTextHeight: boolean;
  isFallbackLineSpacing: boolean;
  selectAllOnFocus: boolean;
  isCursorVisible: boolean;
  showSoftInputOnFocus: boolean;
  textCursorDrawable: Drawable | null;
  textSelectHandle: Drawable | null;
  textSelectHandleLeft: Drawable | null;
  textSelectHandleRight: Drawable | null;
  linksClickable: boolean;
  autoLinkMask: number;
  readonly lineCount: number;
  readonly baseline: number;
  setSpannableText(text: SpannableStringBuilder): void;
}

interface EditText {
  maxLength: number | null;
  selection: { readonly start: number; readonly end: number };
  imeHintLocales: readonly string[] | null;
}

declare class ForegroundColorSpan {
  constructor(color: number);
  readonly color: number;
}

declare class BackgroundColorSpan {
  constructor(color: number);
  readonly color: number;
}

declare class AbsoluteSizeSpan {
  constructor(size: number, dip?: boolean);
  readonly size: number;
  readonly dip: boolean;
}

declare class RelativeSizeSpan {
  constructor(proportion: number);
  readonly proportion: number;
}

declare class StyleSpan {
  constructor(style: SpanStyle);
  readonly style: SpanStyle;
}

declare class UnderlineSpan {
  constructor();
}

declare class StrikethroughSpan {
  constructor();
}

declare class TypefaceSpan {
  constructor(typeface: Typeface);
  readonly typeface: Typeface | null;
}

interface ClickableSpanEventMap {
  'click': Event;
}

declare class ClickableSpan extends EventTarget {
  constructor(options?: { color?: number | null; isUnderlineText?: boolean });
  readonly color: number | null;
  readonly isUnderlineText: boolean;
  addEventListener<K extends keyof ClickableSpanEventMap>(
    type: K,
    callback: ((event: ClickableSpanEventMap[K]) => void) | null,
    options?: { once?: boolean },
  ): void;
  addEventListener(type: string, callback: ((event: Event) => void) | null, options?: { once?: boolean }): void;
  removeEventListener<K extends keyof ClickableSpanEventMap>(
    type: K,
    callback: ((event: ClickableSpanEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: ((event: Event) => void) | null): void;
}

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

declare class SpannableStringBuilder {
  constructor(text?: string);
  readonly length: number;
  toString(): string;
  append(text: string, spans?: TextSpan | readonly TextSpan[] | null, flags?: SpanFlag): this;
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
