import React, { ChangeEvent, KeyboardEvent as ReactKeyboardEvent, useEffect, useRef, useState } from 'react';
import { Editor, EditorContent, JSONContent, useEditor } from '@tiptap/react';
import { textblockTypeInputRule } from '@tiptap/core';
import Heading from '@tiptap/extension-heading';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import TaskItem from '@tiptap/extension-task-item';
import TaskList from '@tiptap/extension-task-list';
import { Picture } from './picture-node';
import { LoadImage } from './PrivatePicture';

interface Props {
  content: JSONContent;
  onChange: (doc: JSONContent, text: string) => void;
  addImage: (file: Blob) => Promise<string>;
  onAdding: (adding: boolean) => void;
  /** Receives pictures that finished after the page was closed */
  addLater: (pictures: JSONContent[]) => void;
  loadImage: LoadImage;
}

// The page title is the h1, so "# " makes an h2 and "## " an h3
const PageHeading = Heading.extend({
  addInputRules() {
    return [2, 3].map((level) => textblockTypeInputRule({ find: new RegExp(`^#{${level - 1}}\\s$`), type: this.type, getAttributes: { level } }));
  },
}).configure({ levels: [2, 3] });

interface Block { label: string; hint: string; words: string; run: (editor: Editor) => void }

/** What the "/" menu offers. `words` are extra search words, so typing /anh finds Picture too. */
const blocks: Block[] = [
  { label: 'Text', hint: 'Plain paragraph', words: 'chu van ban', run: (editor) => editor.chain().focus().setParagraph().run() },
  { label: 'Heading', hint: '# and space', words: 'title tieu de', run: (editor) => editor.chain().focus().setHeading({ level: 2 }).run() },
  { label: 'Small heading', hint: '## and space', words: 'title tieu de', run: (editor) => editor.chain().focus().setHeading({ level: 3 }).run() },
  { label: 'Bulleted list', hint: '- and space', words: 'danh sach', run: (editor) => editor.chain().focus().toggleBulletList().run() },
  { label: 'Numbered list', hint: '1. and space', words: 'danh sach so', run: (editor) => editor.chain().focus().toggleOrderedList().run() },
  { label: 'Checklist', hint: '[] and space', words: 'todo viec', run: (editor) => editor.chain().focus().toggleTaskList().run() },
  { label: 'Quote', hint: '> and space', words: 'trich dan', run: (editor) => editor.chain().focus().toggleBlockquote().run() },
  { label: 'Divider', hint: '---', words: 'line duong ke', run: (editor) => editor.chain().focus().setHorizontalRule().run() },
];
const PICTURE = { label: 'Picture', hint: 'From your device', words: 'image photo hinh anh' };

interface SlashMenu { from: number; to: number; query: string; left: number; top: number }

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

/** The "/" typed at the start of a line, with what follows it */
function findSlash(editor: Editor): SlashMenu | null {
  const { selection } = editor.state;
  const { $from, empty } = selection;
  if (!empty || $from.parent.type.name !== 'paragraph') return null;
  const match = /^\/([^/]{0,20})$/.exec($from.parent.textBetween(0, $from.parentOffset));
  if (!match) return null;
  const from = $from.start();
  const place = editor.view.coordsAtPos(from);
  const frame = editor.view.dom.parentElement!.getBoundingClientRect();
  return { from, to: $from.pos, query: plain(match[1].trim()), left: place.left - frame.left, top: place.bottom - frame.top };
}

function NoteEditor({ content, onChange, addImage, onAdding, addLater, loadImage }: Props) {
  const [menu, setMenu] = useState<SlashMenu | null>(null);
  const [choice, setChoice] = useState(0);
  const [notice, setNotice] = useState('');
  const [link, setLink] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const handlers = useRef({ keyDown: (_event: KeyboardEvent): boolean => false, addFiles: (_files: File[], _at?: number) => {} });

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: false }),
      PageHeading,
      Link.configure({ openOnClick: false, autolink: true, defaultProtocol: 'https', HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' } }),
      Placeholder.configure({ placeholder: 'Write, or type / for pictures, lists and more' }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Picture.configure({ load: loadImage }),
    ],
    content,
    onUpdate: ({ editor: current }) => onChange(current.getJSON(), current.getText({ blockSeparator: '\n' })),
    onTransaction: ({ editor: current }) => { setMenu(current.isFocused ? findSlash(current) : null); },
    onBlur: () => setMenu(null),
    editorProps: {
      attributes: { 'aria-label': 'Text', role: 'textbox', 'aria-multiline': 'true', class: 'note-text' },
      handleKeyDown: (_view, event) => handlers.current.keyDown(event),
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.files || []).filter((file) => file.type.startsWith('image/'));
        // Text copied from Word or Excel also carries a picture of itself: keep the text then
        if (!files.length || event.clipboardData?.getData('text/plain')) return false;
        handlers.current.addFiles(files);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        const files = Array.from(event.dataTransfer?.files || []);
        if (moved || !files.length) return false;
        event.preventDefault();
        handlers.current.addFiles(files, view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos);
        return true;
      },
    },
  });

  const options = menu
    ? [PICTURE, ...blocks].filter((block) => plain(`${block.label} ${block.words}`).includes(menu.query))
    : [];
  const query = menu?.query;
  useEffect(() => setChoice(0), [query]);

  const isListOpen = options.length > 0;
  useEffect(() => {
    // Keeps the menu and the current choice on screen, also at the bottom of the window
    const show = (element?: Element | null) => element?.scrollIntoView({ block: 'nearest', behavior: 'instant' as ScrollBehavior });
    if (!isListOpen) return;
    show(list.current);
    show(list.current?.children[choice]);
  }, [isListOpen, choice]);

  if (!editor) return null;

  const addFiles = async (files: File[], at?: number) => {
    setNotice('Adding pictures...');
    onAdding(true);
    const pictures: JSONContent[] = [];
    let failed = '';
    for (const file of files) {
      try {
        pictures.push({ type: 'picture', attrs: { id: await addImage(file) } });
      } catch {
        failed = `"${file.name}" could not be added. Use a JPG, PNG, WebP or GIF picture, and check that the disk is not full.`;
      }
    }
    onAdding(false);
    if (editor.isDestroyed) { // the page was closed meanwhile
      if (pictures.length) addLater(pictures);
      return;
    }
    setNotice(failed);
    if (!pictures.length) return;
    // Always between two blocks, so a selection or another picture is never replaced
    const { doc, selection } = editor.state;
    const $at = doc.resolve(at === undefined ? selection.to : Math.min(at, doc.content.size));
    const end = $at.depth ? $at.after(1) : $at.pos;
    const onEmptyLine = $at.depth === 1 && $at.parent.type.name === 'paragraph' && !$at.parent.content.size;
    const position = onEmptyLine ? $at.before(1) : end;
    editor.chain().focus()
      .insertContentAt({ from: position, to: end }, [...pictures, { type: 'paragraph' }], { updateSelection: false })
      .setTextSelection(position + pictures.length + 1)
      .run();
  };

  const choose = (option: typeof PICTURE | Block) => {
    if (menu) editor.chain().focus().deleteRange({ from: menu.from, to: menu.to }).run();
    if ('run' in option) option.run(editor);
    else picker.current?.click();
  };

  handlers.current = {
    addFiles,
    keyDown: (event) => {
      if (!options.length || event.isComposing) return false;
      const steps: Record<string, number> = { ArrowDown: 1, ArrowUp: options.length - 1 };
      if (event.key in steps) setChoice((choice + steps[event.key]) % options.length);
      else if (event.key === 'Enter' || event.key === 'Tab') choose(options[choice] || options[0]);
      else if (event.key === 'Escape') setMenu(null);
      else return false;
      return true;
    },
  };

  const pickFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length) addFiles(files);
  };

  const saveLink = () => {
    const chain = editor.chain().focus().extendMarkRange('link');
    const address = (link || '').trim();
    if (!address) chain.unsetLink().run();
    else {
      const href = /^(https?:\/\/|mailto:)/i.test(address) ? address : `https://${address}`;
      if (editor.state.selection.empty && !editor.isActive('link')) {
        chain.insertContent({ type: 'text', text: address, marks: [{ type: 'link', attrs: { href } }] }).run();
      } else chain.setLink({ href }).run();
    }
    setLink(null);
  };
  const linkKeys = (event: ReactKeyboardEvent) => {
    if (event.key === 'Enter') { event.preventDefault(); saveLink(); }
    if (event.key === 'Escape') setLink(null);
  };

  const tools = [
    { label: 'Bold', short: 'B', active: editor.isActive('bold'), run: () => editor.chain().focus().toggleBold().run() },
    { label: 'Italic', short: 'I', active: editor.isActive('italic'), run: () => editor.chain().focus().toggleItalic().run() },
    { label: 'Heading', active: editor.isActive('heading', { level: 2 }), run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: 'List', active: editor.isActive('bulletList'), run: () => editor.chain().focus().toggleBulletList().run() },
    { label: 'Checklist', active: editor.isActive('taskList'), run: () => editor.chain().focus().toggleTaskList().run() },
    { label: 'Quote', active: editor.isActive('blockquote'), run: () => editor.chain().focus().toggleBlockquote().run() },
    { label: 'Link', active: editor.isActive('link'), run: () => setLink(editor.getAttributes('link').href || '') },
  ];
  const activeLink = editor.isActive('link') ? editor.getAttributes('link').href : '';

  return (
    <div className="note">
      <div className="note-tools" role="toolbar" aria-label="Formatting">
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => picker.current?.click()}>Picture</button>
        {tools.map(({ label, short, active, run }) => (
          // Keeps the selected words selected while the button is pressed
          <button key={label} type="button" className={short && `is-${short}`} aria-label={label} aria-pressed={active} onMouseDown={(e) => e.preventDefault()} onClick={run}>{short || label}</button>
        ))}
        <input ref={picker} type="file" accept="image/*" multiple hidden aria-label="Choose pictures" onChange={pickFiles} />
      </div>
      {link !== null && (
        <div className="note-link">
          <input aria-label="Link address" placeholder="https://" autoFocus value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={linkKeys} />
          <button type="button" className="text-button" onClick={saveLink}>{link.trim() ? 'Save link' : 'Remove link'}</button>
          <button type="button" className="text-button" onClick={() => setLink(null)}>Cancel</button>
        </div>
      )}
      {link === null && activeLink && (
        <p className="note-link"><a href={activeLink} target="_blank" rel="noopener noreferrer">Open {activeLink}</a></p>
      )}
      <p className="note-notice" role="status">{notice}</p>
      <p className="visually-hidden" role="status">{menu && options[choice] ? `Insert ${options[choice].label}, press Enter` : ''}</p>
      <div className="note-page">
        <EditorContent editor={editor} />
        {menu && options.length > 0 && (
          <ul ref={list} className="slash-menu" role="listbox" aria-label="Insert" style={{ left: menu.left, top: menu.top }}>
            {options.map((option, i) => (
              <li key={option.label} role="option" aria-selected={i === choice} onMouseDown={(e) => { e.preventDefault(); choose(option); }} onMouseEnter={() => setChoice(i)}>
                <strong>{option.label}</strong><span>{option.hint}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default NoteEditor;
