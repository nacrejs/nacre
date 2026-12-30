/// <reference types="@nacrejs/types" />
// The JSX types of the host components in reconciler.js. Each tag is a native class: its props are
// some of that class's properties (with their native types and docs), and `onXxx` for each of its
// events. Add a property name to a list below to use it as a prop.
import type { ReactElement, RefAttributes } from 'react';

/** `onClick` listens for `click`; `event.target` is the view itself. */
type EventProps<T, Events> = {
  [K in keyof Events & string as `on${Capitalize<K>}`]?: (event: Events[K] & { readonly target: T }) => void;
};

/** Children of a view: elements only. Raw text is a type error here, as it is an error at run time. */
export type ViewChildren = ReactElement | boolean | null | undefined | readonly ViewChildren[];
/** Children of a <ui-label>: text only. */
type TextChildren = string | number | boolean | null | undefined | readonly TextChildren[];

type HostProps<T, Keys extends keyof T, Events, Children = ViewChildren> =
  Partial<Pick<T, Keys>> & EventProps<T, Events> & RefAttributes<T> & { children?: Children };

type ViewKeys = 'backgroundColor' | 'alpha' | 'isHidden' | 'directionalLayoutMargins';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'ui-view': HostProps<UIView, ViewKeys, UIViewEventMap>;
      'ui-stack-view': HostProps<UIStackView, ViewKeys | 'axis' | 'spacing' | 'alignment' | 'distribution'
        | 'isLayoutMarginsRelativeArrangement', UIViewEventMap>;
      'ui-label': HostProps<UILabel, ViewKeys | 'font' | 'textColor' | 'textAlignment' | 'numberOfLines',
        UIViewEventMap, TextChildren>;
      'ui-button': HostProps<UIButton, ViewKeys | 'isEnabled', UIControlEventMap, never> & { title?: string };
      'ui-text-field': HostProps<UITextField, ViewKeys | 'text' | 'placeholder' | 'borderStyle' | 'font'
        | 'returnKeyType' | 'clearButtonMode' | 'autocorrectionType', UITextFieldEventMap, never>;
    }
  }
}
