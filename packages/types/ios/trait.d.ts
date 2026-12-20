// Trait collections: whether the current environment is dark or light, the screen's scale, how
// large text is (UITraitCollection is declared in auto-layout.d.ts).

/** The `traitchange` event. */
declare class UITraitChangeEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<UITraitChangeEvent, 'previousTraitCollection'>>);
  /**
   * The set of values before the change. Read the current values from
   * `event.target.traitCollection`.
   */
  readonly previousTraitCollection: UITraitCollection;
}
