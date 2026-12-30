/// <reference types="@nacrejs/types/android" />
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
/** Children of a <text-view>: text only. */
type TextChildren = string | number | boolean | null | undefined | readonly TextChildren[];

type HostProps<T, Keys extends keyof T, Events, Children = ViewChildren> = Partial<Pick<T, Keys>>
  & EventProps<T, Events> & RefAttributes<T> & {
    layoutParams?: LayoutParams | null;
    padding?: readonly [number, number, number, number];
    children?: Children;
  };

type ViewKeys = 'background' | 'foreground' | 'alpha' | 'visibility' | 'elevation';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'linear-layout': HostProps<LinearLayout, ViewKeys | 'orientation', ViewGroupEventMap>;
      'text-view': HostProps<TextView, ViewKeys | 'textSize' | 'textColor' | 'typeface' | 'gravity' | 'maxLines',
        TextViewEventMap, TextChildren>;
      'edit-text': HostProps<EditText, ViewKeys | 'text' | 'hint' | 'textSize' | 'textColor' | 'inputType'
        | 'imeOptions' | 'maxLength', TextViewEventMap, never> & { singleLine?: boolean };
    }
  }
}
