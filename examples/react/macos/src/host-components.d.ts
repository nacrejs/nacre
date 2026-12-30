/// <reference types="@nacrejs/types/macos" />
import type { ReactElement, RefAttributes } from 'react';

type EventProps<T, Events> = {
  [K in keyof Events & string as `on${Capitalize<K>}`]?: (event: Events[K] & { readonly target: T }) => void;
};

export type ViewChildren = ReactElement | boolean | null | undefined | readonly ViewChildren[];
type TextChildren = string | number | boolean | null | undefined | readonly TextChildren[];

type HostProps<T, Keys extends keyof T, Events, Children = ViewChildren> =
  Partial<Pick<T, Keys>> & EventProps<T, Events> & RefAttributes<T> & { children?: Children };

type ViewKeys = 'alphaValue' | 'isHidden' | 'wantsLayer' | 'toolTip';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'ns-view': HostProps<NSView, ViewKeys, NSViewEventMap>;
      'ns-stack-view': HostProps<NSStackView, ViewKeys | 'orientation' | 'spacing' | 'alignment' | 'distribution'
        | 'edgeInsets', NSViewEventMap>;
      'ns-label': HostProps<NSTextField, ViewKeys | 'font' | 'textColor' | 'alignment',
        NSTextFieldEventMap, TextChildren>;
      'ns-button': HostProps<NSButton, ViewKeys | 'isEnabled' | 'title' | 'bezelStyle', NSControlEventMap, never>;
      'ns-text-field': HostProps<NSTextField, ViewKeys | 'stringValue' | 'placeholderString' | 'font',
        NSTextFieldEventMap, never>;
    }
  }
}
