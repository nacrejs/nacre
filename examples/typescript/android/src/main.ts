/// <reference types="@nacrejs/types/android" />
// TypeScript on Android: typed state, typed view wrappers and literal Android enums checked by tsc.
import { FILTERS, filterTasks, summaryText, type Filter, type Task } from './model';
import { ActionButton, Label, Section, TextInput, dp, layoutPage, rounded } from './ui';

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const container = layoutPage(activity);

  let nextId = 1;
  let filter: Filter = 'all';
  const tasks: Task[] = [
    { id: nextId++, title: 'Try npm run check', done: true },
    { id: nextId++, title: 'Tap a task to toggle', done: false },
    { id: nextId++, title: 'Add another item', done: false },
  ];

  // 1. Add a typed task from an EditText
  const addTask = (title: string): void => {
    tasks.unshift({ id: nextId++, title, done: false });
    console.log(`added: ${title}`);
    render();
  };
  const input = TextInput(activity, 'New task…', EditorInfo.IME_ACTION_DONE, addTask);
  const inputLp = new LinearLayoutParams(0, LayoutParams.WRAP_CONTENT, 1);
  inputLp.rightMargin = dp(activity, 10);
  inputLp.gravity = Gravity.CENTER_VERTICAL;

  const addButton = ActionButton(activity, 'Add', () => {
    const trimmed = input.text.trim();
    if (trimmed === '') return;
    addTask(trimmed);
    input.text = '';
    input.clearFocus();
    activity.hideSoftInput(input);
  });
  const addLp = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
  addLp.gravity = Gravity.CENTER_VERTICAL;

  const inputRow = new LinearLayout(activity);
  inputRow.orientation = 'horizontal';
  inputRow.addView(input, inputLp);
  inputRow.addView(addButton, addLp);
  Section(activity, container, '1. New task (typed input)', { view: inputRow });

  // 2. Typed filter buttons
  const status = Label(activity, '', 14, false, 0xff6b7280);
  const filterRow = new LinearLayout(activity);
  filterRow.orientation = 'horizontal';
  const filterButtons = new Map<Filter, TextView>();
  FILTERS.forEach((f, idx) => {
    const btn = ActionButton(activity, f.label, () => {
      filter = f.id;
      render();
    }, 0xffe5e7eb, 0xff1b1f2a);
    const lp = new LinearLayoutParams(0, LayoutParams.WRAP_CONTENT, 1);
    if (idx > 0) lp.leftMargin = dp(activity, 8);
    filterButtons.set(f.id, btn);
    filterRow.addView(btn, lp);
  });
  Section(activity, container, '2. Filter (Filter union)', { view: filterRow }, { view: status });

  // 3. Task list + clear completed button
  const listStack = new LinearLayout(activity);
  listStack.orientation = 'vertical';
  const clearButton = ActionButton(activity, 'Clear completed', () => {
    for (let i = tasks.length - 1; i >= 0; i--) {
      if (tasks[i].done) tasks.splice(i, 1);
    }
    render();
  }, 0xfffee2e2, 0xffdc2626);
  const clearLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  clearLp.topMargin = dp(activity, 10);
  Section(activity, container, '3. Tasks (tap to toggle)', { view: listStack }, { view: clearButton, layoutParams: clearLp });

  function render(): void {
    status.text = summaryText(tasks);
    clearButton.visibility = tasks.some((t) => t.done) ? 'visible' : 'gone';
    for (const f of FILTERS) {
      const btn = filterButtons.get(f.id);
      if (!btn) continue;
      const active = f.id === filter;
      btn.background = rounded(active ? 0xff2f6fed : 0xffe5e7eb, dp(activity, 8));
      btn.setTextColor(active ? Color.WHITE : 0xff1b1f2a);
    }
    listStack.removeAllViews();
    const visible = filterTasks(tasks, filter);
    if (visible.length === 0) {
      listStack.addView(
        Label(activity, 'No matching tasks', 15, false, 0xff9ca3af),
        new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT),
      );
      return;
    }
    visible.forEach((task, index) => {
      const row = Label(
        activity,
        `${task.done ? '✓' : '○'}  ${task.title}`,
        16,
        false,
        task.done ? 0xff6b7280 : 0xff1b1f2a,
      );
      row.setPadding(dp(activity, 4), dp(activity, 8), dp(activity, 4), dp(activity, 8));
      const lp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
      if (index > 0) lp.topMargin = dp(activity, 4);
      row.addEventListener('click', () => {
        task.done = !task.done;
        render();
      });
      listStack.addView(row, lp);
    });
  }

  render();
  console.log('typescript example ready');
});
