/// <reference types="@nacrejs/types" />
// TypeScript on iOS: typed state, typed view wrappers and literal UIKit enums checked by tsc.
import { FILTERS, filterTasks, summaryText, type Filter, type Task } from './model';
import { ActionButton, Label, Section, TextInput, layoutPage } from './ui';

application.addEventListener('sceneconnect', (e) => {
  const { container } = layoutPage(e.scene);

  let nextId = 1;
  let filter: Filter = 'all';
  const tasks: Task[] = [
    { id: nextId++, title: 'Try npm run check', done: true },
    { id: nextId++, title: 'Tap a task to toggle', done: false },
    { id: nextId++, title: 'Add another item', done: false },
  ];

  // 1. Add a typed task from a UITextField
  const addTask = (title: string): void => {
    tasks.unshift({ id: nextId++, title, done: false });
    console.log(`added: ${title}`);
    render();
  };
  const input = TextInput('New task…', 'done', addTask);
  const addButton = ActionButton('Add', () => {
    const trimmed = input.text.trim();
    if (trimmed === '') return;
    addTask(trimmed);
    input.text = '';
    input.resignFirstResponder();
  });
  const inputRow = new UIStackView([input, addButton]);
  inputRow.spacing = 10;
  addButton.setContentHuggingPriority(251, { forAxis: 'horizontal' });
  Section(container, '1. New task (typed input)', inputRow);

  // 2. Typed filter segmented control
  const status = Label('', 14, 'medium', UIColor.secondaryLabelColor);
  const segmented = new UISegmentedControl(FILTERS.map((f) => f.label));
  segmented.selectedSegmentIndex = 0;
  segmented.addEventListener('change', () => {
    filter = FILTERS[segmented.selectedSegmentIndex]?.id ?? 'all';
    render();
  });
  Section(container, '2. Filter (Filter union)', segmented, status);

  // 3. Task list + clear completed button
  const listStack = new UIStackView();
  listStack.axis = 'vertical';
  listStack.spacing = 8;
  const clearButton = ActionButton('Clear completed', () => {
    for (let i = tasks.length - 1; i >= 0; i--) {
      if (tasks[i].done) tasks.splice(i, 1);
    }
    render();
  }, true);
  Section(container, '3. Tasks (tap to toggle)', listStack, clearButton);

  function render(): void {
    status.text = summaryText(tasks);
    clearButton.isHidden = !tasks.some((t) => t.done);
    for (const child of listStack.arrangedSubviews) {
      listStack.removeArrangedSubview(child);
      child.removeFromSuperview();
    }
    const visible = filterTasks(tasks, filter);
    if (visible.length === 0) {
      listStack.addArrangedSubview(Label('No matching tasks', 15, 'regular', UIColor.tertiaryLabelColor));
      return;
    }
    for (const task of visible) {
      const row = ActionButton(`${task.done ? '✓' : '○'}  ${task.title}`, () => {
        task.done = !task.done;
        render();
      });
      row.contentHorizontalAlignment = 'leading';
      row.tintColor = task.done ? UIColor.secondaryLabelColor : UIColor.labelColor;
      listStack.addArrangedSubview(row);
    }
  }

  render();
  console.log('typescript example ready');
});
