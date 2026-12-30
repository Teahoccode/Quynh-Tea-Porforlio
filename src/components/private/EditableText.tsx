import React, { useRef } from 'react';

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onEmpty: () => void;
}

/** Text of a list item that can be corrected in place. Clearing it removes the item. */
function EditableText({ label, value, onChange, onEmpty }: Props) {
  const before = useRef(value);

  return (
    <textarea
      className="editable"
      rows={1}
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))}
      onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur(); } }}
      onFocus={() => { before.current = value; }}
      onBlur={() => {
        if (value.trim()) return;
        onChange(before.current); // so that Undo brings the old text back
        onEmpty();
      }}
    />
  );
}

export default EditableText;
