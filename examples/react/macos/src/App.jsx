import { useEffect, useState } from 'react';

const TITLE_FONT = NSFont.systemFontOfSize(22, { weight: 'bold' });
const HEADING_FONT = NSFont.boldSystemFontOfSize(14);
const COUNT_FONT = NSFont.monospacedSystemFontOfSize(32, { weight: 'semibold' });
const CARD_INSETS = new NSEdgeInsets(12, 14, 12, 14);

/** @param {NSStackView | null} card */
function styleCard(card) {
  if (!card) return;
  card.wantsLayer = true;
  if (card.layer) {
    card.layer.backgroundColor = NSColor.controlBackgroundColor;
    card.layer.cornerRadius = 10;
  }
}

/** @param {{ title: string, children: import('./host-components').ViewChildren }} props */
function Section({ title, children }) {
  return (
    <nsStackView orientation="vertical" alignment="leading" spacing={8} edgeInsets={CARD_INSETS} ref={styleCard}>
      <nsLabel font={HEADING_FONT}>{title}</nsLabel>
      {children}
    </nsStackView>
  );
}

function Counter() {
  const [count, setCount] = useState(0);
  return (
    <Section title="Counter">
      <nsLabel font={COUNT_FONT}>{count}</nsLabel>
      <nsStackView orientation="horizontal" spacing={8}>
        <nsButton title="-1" onAction={() => setCount(count - 1)} />
        <nsButton title="Reset" isEnabled={count !== 0} onAction={() => setCount(0)} />
        <nsButton title="+1" onAction={() => setCount(count + 1)} />
      </nsStackView>
    </Section>
  );
}

function MirroredInput() {
  const [text, setText] = useState('');
  return (
    <Section title="Controlled NSTextField">
      <nsTextField stringValue={text} placeholderString="Type something…"
        onChange={(e) => setText(e.target.stringValue)} />
      <nsLabel textColor={NSColor.secondaryLabelColor}>
        {text === '' ? 'Nothing typed yet' : `Typed "${text}" (${text.length} chars)`}
      </nsLabel>
      <nsButton title="Clear" isEnabled={text !== ''} onAction={() => setText('')} />
    </Section>
  );
}

let nextId = 3;
function DynamicList() {
  const [items, setItems] = useState([{ id: 1, name: 'Item 1' }, { id: 2, name: 'Item 2' }]);
  const newItem = () => ({ id: nextId, name: `Item ${nextId++}` });
  return (
    <Section title={`Dynamic List (${items.length})`}>
      {items.map((item) => (
        <nsStackView key={item.id} orientation="horizontal" spacing={10}>
          <nsLabel>{item.name}</nsLabel>
          <nsButton title="Remove" onAction={() => setItems(items.filter((other) => other.id !== item.id))} />
        </nsStackView>
      ))}
      <nsButton title="Add Item" onAction={() => setItems([...items, newItem()])} />
    </Section>
  );
}

function Ticker() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return <nsLabel>Mounted for {seconds} s</nsLabel>;
}

function EffectToggle() {
  const [mounted, setMounted] = useState(true);
  return (
    <Section title="Effect Cleanup">
      {mounted ? <Ticker /> : <nsLabel textColor={NSColor.secondaryLabelColor}>Unmounted</nsLabel>}
      <nsButton title={mounted ? 'Unmount Ticker' : 'Mount Ticker'} onAction={() => setMounted(!mounted)} />
    </Section>
  );
}

export function App() {
  return (
    <>
      <nsLabel font={TITLE_FONT}>React on AppKit</nsLabel>
      <Counter />
      <MirroredInput />
      <DynamicList />
      <EffectToggle />
    </>
  );
}
