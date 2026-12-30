// The demo: plain React (useState, useEffect, keys, a controlled input) drawing Android views
// through the renderer in reconciler.js. The tags are native classes; see that file for the rules.
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const BOLD = Typeface.create(null, { weight: 700 });
const CENTER = Gravity.CENTER;
const PRESSED = new ColorDrawable(0x44ffffff);

/**
 * @param {number} density
 */
function createTheme(density) {
  /** @param {number} n */
  const dp = (n) => Math.round(n * density);

  const cardBg = new GradientDrawable();
  cardBg.setColor(Color.WHITE);
  cardBg.setCornerRadius(dp(12));

  const buttonBg = new GradientDrawable();
  buttonBg.setColor(0xff2f6fed);
  buttonBg.setCornerRadius(dp(8));

  const fullWidth = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  const card = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  card.bottomMargin = dp(16);

  const share = new LinearLayoutParams(0, LayoutParams.WRAP_CONTENT, 1);
  share.setMargins(dp(4), 0, dp(4), 0);

  const row = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  row.setMargins(0, dp(4), 0, dp(4));

  const fill = new LinearLayoutParams(0, LayoutParams.WRAP_CONTENT, 1);
  fill.gravity = Gravity.CENTER_VERTICAL;

  const wrap = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
  wrap.gravity = Gravity.CENTER_VERTICAL;

  const gapBelow = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  gapBelow.bottomMargin = dp(8);

  return {
    dp,
    cardBg,
    buttonBg,
    cardPadding: /** @type {const} */ ([dp(16), dp(14), dp(16), dp(14)]),
    buttonPadding: /** @type {const} */ ([dp(12), dp(10), dp(12), dp(10)]),
    layout: { fullWidth, card, share, row, fill, wrap, gapBelow },
  };
}

const ThemeContext = createContext(/** @type {ReturnType<typeof createTheme> | null} */ (null));

function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('ThemeContext missing');
  return theme;
}

/**
 * A titled card: a vertical LinearLayout with a rounded background and padding
 * @param {{ title: string, children: import('./host-components').ViewChildren }} props
 */
function Section({ title, children }) {
  const { dp, cardBg, cardPadding, layout } = useTheme();
  return (
    <linear-layout orientation="vertical" background={cardBg} layoutParams={layout.card} padding={cardPadding}>
      <text-view textSize={dp(17)} typeface={BOLD} textColor={0xff1c1c1e} layoutParams={layout.gapBelow}>
        {title}
      </text-view>
      {children}
    </linear-layout>
  );
}

/**
 * Android's Button widget is not part of Nacre: a button is a TextView with click and touch
 * feedback made in JS.
 * @param {{ title: string, onClick: () => void, enabled?: boolean, layoutParams?: LayoutParams }} props
 */
function Button({ title, onClick, enabled = true, layoutParams }) {
  const { dp, buttonBg, buttonPadding, layout } = useTheme();
  const [pressed, setPressed] = useState(false);
  return (
    <text-view
      background={buttonBg}
      foreground={pressed && enabled ? PRESSED : null}
      textColor={Color.WHITE}
      textSize={dp(15)}
      gravity={CENTER}
      layoutParams={layoutParams ?? layout.share}
      padding={buttonPadding}
      alpha={enabled ? 1 : 0.4}
      onTouchstart={() => { if (enabled) setPressed(true); }}
      onTouchend={() => setPressed(false)}
      onTouchcancel={() => setPressed(false)}
      onClick={enabled ? onClick : undefined}
    >
      {title}
    </text-view>
  );
}

function Counter() {
  const { dp, layout } = useTheme();
  const [count, setCount] = useState(0);
  return (
    <Section title="Counter">
      <text-view textSize={dp(40)} typeface={BOLD} gravity={CENTER} layoutParams={layout.fullWidth}>{count}</text-view>
      <linear-layout orientation="horizontal" layoutParams={layout.fullWidth}>
        <Button title="−1" onClick={() => setCount(count - 1)} />
        <Button title="Reset" enabled={count !== 0} onClick={() => setCount(0)} />
        <Button title="+1" onClick={() => setCount(count + 1)} />
      </linear-layout>
    </Section>
  );
}

function MirroredInput() {
  const { dp, layout } = useTheme();
  const [text, setText] = useState('');
  return (
    <Section title="Controlled text field">
      <edit-text
        text={text}
        hint="Type something"
        singleLine
        imeOptions={EditorInfo.IME_ACTION_DONE}
        textSize={dp(16)}
        layoutParams={layout.fullWidth}
        onInput={(e) => setText(e.text)}
      />
      <text-view textSize={dp(15)} textColor={0xff6e6e73} layoutParams={layout.gapBelow}>
        {text === '' ? 'Nothing typed yet' : `You typed "${text}" (${text.length} characters)`}
      </text-view>
      <Button title="Clear" enabled={text !== ''} onClick={() => setText('')} layoutParams={layout.fullWidth} />
    </Section>
  );
}

let nextId = 3;
function DynamicList() {
  const { dp, layout } = useTheme();
  const [items, setItems] = useState([{ id: 1, name: 'Item 1' }, { id: 2, name: 'Item 2' }]);
  const newItem = () => ({ id: nextId, name: `Item ${nextId++}` });
  return (
    <Section title={`List (${items.length} items)`}>
      {items.map((item) => (
        <linear-layout key={item.id} orientation="horizontal" layoutParams={layout.row}>
          <text-view textSize={dp(16)} layoutParams={layout.fill}>{item.name}</text-view>
          <Button title="Remove" layoutParams={layout.wrap} onClick={() => setItems(items.filter((other) => other !== item))} />
        </linear-layout>
      ))}
      <linear-layout orientation="horizontal" layoutParams={layout.fullWidth}>
        <Button title="Add to top" onClick={() => setItems([newItem(), ...items])} />
        <Button title="Add to bottom" onClick={() => setItems([...items, newItem()])} />
      </linear-layout>
    </Section>
  );
}

/** Starts a timer when it mounts and stops it when it unmounts */
function Ticker() {
  const { dp, layout } = useTheme();
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    console.log('ticker mounted: timer started');
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      clearInterval(timer);
      console.log('ticker unmounted: timer cleared');
    };
  }, []);
  return <text-view textSize={dp(16)} layoutParams={layout.gapBelow}>Mounted for {seconds} s</text-view>;
}

function EffectToggle() {
  const { dp, layout } = useTheme();
  const [mounted, setMounted] = useState(true);
  return (
    <Section title="Effect with cleanup">
      {mounted
        ? <Ticker />
        : <text-view textSize={dp(16)} textColor={0xff6e6e73} layoutParams={layout.gapBelow}>Unmounted: no timer running</text-view>}
      <Button title={mounted ? 'Unmount the ticker' : 'Mount the ticker'} layoutParams={layout.fullWidth}
        onClick={() => setMounted(!mounted)} />
    </Section>
  );
}

/** @param {{ density: number }} props */
export function App({ density }) {
  const theme = useMemo(() => createTheme(density), [density]);
  return (
    <ThemeContext.Provider value={theme}>
      <text-view textSize={theme.dp(28)} typeface={BOLD} textColor={0xff1c1c1e} layoutParams={theme.layout.card}>
        React on Android views
      </text-view>
      <Counter />
      <MirroredInput />
      <DynamicList />
      <EffectToggle />
    </ThemeContext.Provider>
  );
}
