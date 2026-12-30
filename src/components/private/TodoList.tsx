import React, { FormEvent, useState } from 'react';
import { newId, showDate, Task, today } from '../../data/private-space';
import EditableText from './EditableText';
import { ListProps } from './PrivatePage';

const byDue = (a: Task, b: Task) => (a.due || '9999').localeCompare(b.due || '9999');

function TodoList({ data, update, remove }: ListProps) {
  const [text, setText] = useState('');
  const [due, setDue] = useState('');

  const add = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    update((current) => ({ ...current, tasks: [...current.tasks, { id: newId(), text: text.trim(), due, done: false }] }));
    setText('');
    setDue('');
  };

  const edit = (id: string, change: Partial<Task>) => update((current) => ({
    ...current,
    tasks: current.tasks.map((item) => (item.id === id ? { ...item, ...change } : item)),
  }));

  const dueLabel = (task: Task) => {
    if (task.done || !task.due) return task.due && showDate(task.due);
    if (task.due === today()) return 'Today';
    return task.due < today() ? `Overdue, ${showDate(task.due)}` : showDate(task.due);
  };

  const row = (task: Task) => (
    <li key={task.id} className={task.done ? 'is-done' : undefined}>
      <input type="checkbox" aria-label={`Done: ${task.text}`} checked={task.done} onChange={(e) => edit(task.id, { done: e.target.checked })} />
      <EditableText label="Task" value={task.text} onChange={(value) => edit(task.id, { text: value })} onEmpty={() => remove('tasks', task.id)} />
      <span className={!task.done && task.due && task.due <= today() ? 'due is-near' : 'due'}>{dueLabel(task)}</span>
      <button type="button" className="text-button" aria-label={`Delete: ${task.text}`} onClick={() => remove('tasks', task.id)}>Delete</button>
    </li>
  );

  const open = data.tasks.filter((task) => !task.done).sort(byDue);
  const done = data.tasks.filter((task) => task.done);

  return (
    <>
      <div className="list-head">
        <h2>To do</h2>
        {data.tasks.length > 0 && <p className="meta">{open.length} left</p>}
      </div>
      <form className="add" onSubmit={add}>
        <input aria-label="New task" placeholder="What needs doing?" value={text} onChange={(e) => setText(e.target.value)} />
        <input type="date" aria-label="Due date (optional)" value={due} onChange={(e) => setDue(e.target.value)} />
        <button type="submit" className="button">Add</button>
      </form>
      <ul className="tasks">{open.map(row)}</ul>
      {!open.length && <p className="meta">{done.length ? 'All done. Go rest.' : 'No tasks yet.'}</p>}
      {done.length > 0 && (
        <>
          <h3>Done</h3>
          <ul className="tasks">{done.map(row)}</ul>
        </>
      )}
    </>
  );
}

export default TodoList;
