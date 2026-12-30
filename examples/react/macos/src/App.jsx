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
    <ns-stack-view orientation="vertical" alignment="leading" spacing={8} edgeInsets={CARD_INSETS} ref={styleCard}>
      <ns-label font={HEADING_FONT}>{title}</ns-label>
      {children}
    </ns-stack-view>
  );
}

function Counter() {
  const [count, setCount] = useState(0);
  return (
    <Section title="Counter">
      <ns-label font={COUNT_FONT}>{count}</ns-label>
      <ns-stack-view orientation="horizontal" spacing={8}>
        <ns-button title="-1" onAction={() => setCount(count - 1)} />
        <ns-button title="Reset" isEnabled={count !== 0} onAction={() => setCount(0)} />
        <ns-button title="+1" onAction={() => setCount(count + 1)} />
      </ns-stack-view>
    </Section>
  );
}

function MirroredInput() {
  const [text, setText] = useState('');
  return (
    <Section title="Controlled NSTextField">
      <ns-text-field stringValue={text} placeholderString="Type something…"
        onChange={(e) => setText(e.target.stringValue)} />
      <ns-label textColor={NSColor.secondaryLabelColor}>
        {text === '' ? 'Nothing typed yet' : `Typed "${text}" (${text.length} chars)`}
      </ns-label>
      <ns-button title="Clear" isEnabled={text !== ''} onAction={() => setText('')} />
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
        <ns-stack-view key={item.id} orientation="horizontal" spacing={10}>
          <ns-label>{item.name}</ns-label>
          <ns-button title="Remove" onAction={() => setItems(items.filter((other) => other.id !== item.id))} />
        </ns-stack-view>
      ))}
      <ns-button title="Add Item" onAction={() => setItems([...items, newItem()])} />
    </Section>
  );
}

function Ticker() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return <ns-label>Mounted for {seconds} s</ns-label>;
}

function EffectToggle() {
  const [mounted, setMounted] = useState(true);
  return (
    <Section title="Effect Cleanup">
      {mounted ? <Ticker /> : <ns-label textColor={NSColor.secondaryLabelColor}>Unmounted</ns-label>}
      <ns-button title={mounted ? 'Unmount Ticker' : 'Mount Ticker'} onAction={() => setMounted(!mounted)} />
    </Section>
  );
}

export function App() {
  return (
    <>
      <ns-label font={TITLE_FONT}>React on AppKit</ns-label>
      <Counter />
      <MirroredInput />
      <DynamicList />
      <EffectToggle />
    </>
  );
}
