// The demo: plain React (useState, useEffect, keys, a controlled input) drawing UIKit views
// through the renderer in reconciler.js. The tags are native classes; see that file for the rules.
import { useEffect, useState } from 'react';

const TITLE_FONT = UIFont.systemFontOfSize(28, { weight: 'bold' });
const HEADING_FONT = UIFont.preferredFontForTextStyle('headline');
const COUNT_FONT = UIFont.monospacedDigitSystemFontOfSize(40, { weight: 'semibold' });
const CARD_MARGINS = { top: 14, leading: 16, bottom: 14, trailing: 16 };

/**
 * A ref is the native view itself: anything not passed as a prop is one line away
 * @param {UIStackView | null} card
 */
function roundCorners(card) {
  if (card !== null) card.layer.cornerRadius = 12;
}

/**
 * A titled card: a vertical UIStackView with a background and inner margins
 * @param {{ title: string, children: import('./host-components').ViewChildren }} props
 */
function Section({ title, children }) {
  return (
    <ui-stack-view axis="vertical" spacing={10} backgroundColor={UIColor.secondarySystemGroupedBackgroundColor}
      isLayoutMarginsRelativeArrangement directionalLayoutMargins={CARD_MARGINS} ref={roundCorners}>
      <ui-label font={HEADING_FONT}>{title}</ui-label>
      {children}
    </ui-stack-view>
  );
}

function Counter() {
  const [count, setCount] = useState(0);
  // The handlers close over this render's `count`: the renderer swaps in the new listeners on
  // every update, so a tap never sees an old value
  return (
    <Section title="Counter">
      <ui-label font={COUNT_FONT} textAlignment="center">{count}</ui-label>
      <ui-stack-view axis="horizontal" distribution="fillEqually">
        <ui-button title="−1" onClick={() => setCount(count - 1)} />
        <ui-button title="Reset" isEnabled={count !== 0} onClick={() => setCount(0)} />
        <ui-button title="+1" onClick={() => setCount(count + 1)} />
      </ui-stack-view>
    </Section>
  );
}

function MirroredInput() {
  const [text, setText] = useState('');
  return (
    <Section title="Controlled text field">
      <ui-text-field text={text} placeholder="Type something" borderStyle="roundedRect"
        clearButtonMode="whileEditing" returnKeyType="done"
        onInput={(e) => setText(e.target.text)} onReturn={(e) => e.target.resignFirstResponder()} />
      <ui-label numberOfLines={0} textColor={UIColor.secondaryLabelColor}>
        {text === '' ? 'Nothing typed yet' : `You typed "${text}" (${text.length} characters)`}
      </ui-label>
      <ui-button title="Clear" isEnabled={text !== ''} onClick={() => setText('')} />
    </Section>
  );
}

let nextId = 3;
function DynamicList() {
  const [items, setItems] = useState([{ id: 1, name: 'Item 1' }, { id: 2, name: 'Item 2' }]);
  const newItem = () => ({ id: nextId, name: `Item ${nextId++}` });
  return (
    <Section title={`List (${items.length} items)`}>
      {items.map((item) => (
        // The key keeps each row's native views when rows are added above it
        <ui-stack-view key={item.id} axis="horizontal" distribution="equalSpacing">
          <ui-label>{item.name}</ui-label>
          <ui-button title="Remove" onClick={() => setItems(items.filter((other) => other !== item))} />
        </ui-stack-view>
      ))}
      <ui-stack-view axis="horizontal" distribution="fillEqually">
        <ui-button title="Add to top" onClick={() => setItems([newItem(), ...items])} />
        <ui-button title="Add to bottom" onClick={() => setItems([...items, newItem()])} />
      </ui-stack-view>
    </Section>
  );
}

/** Starts a timer when it mounts and stops it when it unmounts */
function Ticker() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    console.log('ticker mounted: timer started');
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      clearInterval(timer);
      console.log('ticker unmounted: timer cleared');
    };
  }, []);
  return <ui-label>Mounted for {seconds} s</ui-label>;
}

function EffectToggle() {
  const [mounted, setMounted] = useState(true);
  return (
    <Section title="Effect with cleanup">
      {mounted ? <Ticker /> : <ui-label textColor={UIColor.secondaryLabelColor}>Unmounted: no timer running</ui-label>}
      <ui-button title={mounted ? 'Unmount the ticker' : 'Mount the ticker'} onClick={() => setMounted(!mounted)} />
    </Section>
  );
}

export function App() {
  return (
    <>
      <ui-label font={TITLE_FONT}>React on UIKit</ui-label>
      <Counter />
      <MirroredInput />
      <DynamicList />
      <EffectToggle />
    </>
  );
}
