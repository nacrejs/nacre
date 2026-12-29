/// <reference types="@nacrejs/types/macos" />
import { FILTERS, filterTasks, summaryText, type Filter, type Task } from './model';
import { createButton, createLabel, createWindowRoot } from './ui';

application.terminatesAfterLastWindowClosed = true;

application.addEventListener('applicationdidfinishlaunching', () => {
  const { win, stack } = createWindowRoot();

  let nextId = 1;
  let filter: Filter = 'all';
  const tasks: Task[] = [
    { id: nextId++, title: 'Run npm run check', done: true },
    { id: nextId++, title: 'Toggle a task in AppKit', done: false },
    { id: nextId++, title: 'Bundle with esbuild', done: false },
  ];

  stack.addArrangedSubview(createLabel('TypeScript on macOS', 20, true));

  const input = new NSTextField();
  input.placeholderString = 'New task…';
  const addTask = (title: string): void => {
    const trimmed = title.trim();
    if (!trimmed) return;
    tasks.unshift({ id: nextId++, title: trimmed, done: false });
    input.stringValue = '';
    render();
  };
  input.addEventListener('action', () => addTask(input.stringValue));
  const addBtn = createButton('Add', () => addTask(input.stringValue));
  const inputRow = new NSStackView();
  inputRow.orientation = 'horizontal';
  inputRow.spacing = 8;
  inputRow.addArrangedSubview(input);
  inputRow.addArrangedSubview(addBtn);
  NSLayoutConstraint.activateConstraints([input.widthAnchor.constraintEqualToConstant(320)]);
  stack.addArrangedSubview(inputRow);

  const filterRow = new NSStackView();
  filterRow.orientation = 'horizontal';
  filterRow.spacing = 8;
  for (const f of FILTERS) {
    filterRow.addArrangedSubview(createButton(f.label, () => {
      filter = f.id;
      render();
    }));
  }
  const status = createLabel('', 13, false, NSColor.secondaryLabelColor);
  filterRow.addArrangedSubview(status);
  stack.addArrangedSubview(filterRow);

  const listStack = new NSStackView();
  listStack.orientation = 'vertical';
  listStack.alignment = 'leading';
  listStack.spacing = 6;
  stack.addArrangedSubview(listStack);

  function render(): void {
    status.stringValue = summaryText(tasks);
    for (const view of [...listStack.views]) {
      listStack.removeArrangedSubview(view);
      view.removeFromSuperview();
    }
    const visible = filterTasks(tasks, filter);
    if (visible.length === 0) {
      listStack.addArrangedSubview(createLabel('No matching tasks', 13, false, NSColor.secondaryLabelColor));
      return;
    }
    for (const task of visible) {
      listStack.addArrangedSubview(createButton(`${task.done ? '✓' : '○'}  ${task.title}`, () => {
        task.done = !task.done;
        render();
      }));
    }
  }

  render();
  win.center();
  win.makeKeyAndOrderFront(null);
  console.log('typescript example ready');
});
