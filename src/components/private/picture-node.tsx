import React from 'react';
import { mergeAttributes, Node } from '@tiptap/core';
import { NodeViewProps, NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react';
import PrivatePicture, { LoadImage } from './PrivatePicture';

function PictureView({ node, updateAttributes, deleteNode, selected, extension }: NodeViewProps) {
  const { id, caption, small } = node.attrs;
  return (
    <NodeViewWrapper as="figure" className={`picture${small ? ' is-small' : ''}${selected ? ' is-selected' : ''}`}>
      <div data-drag-handle>
        <PrivatePicture id={id} alt={caption} load={extension.options.load} />
      </div>
      <input aria-label="Caption" placeholder="Add a caption" value={caption} onChange={(e) => updateAttributes({ caption: e.target.value })} />
      <div className="picture-tools" contentEditable={false}>
        <button type="button" onClick={() => updateAttributes({ small: !small })}>{small ? 'Make larger' : 'Make smaller'}</button>
        <button type="button" onClick={deleteNode}>Remove picture</button>
      </div>
    </NodeViewWrapper>
  );
}

/** A picture in a journal page. The page keeps only its id; the picture itself is stored encrypted. */
export const Picture = Node.create<{ load: LoadImage }>({
  name: 'picture',
  group: 'block',
  atom: true,
  draggable: true,

  addOptions: () => ({ load: async () => null }),
  addAttributes: () => ({
    id: { default: '', parseHTML: (el) => el.getAttribute('data-picture'), renderHTML: ({ id }) => ({ 'data-picture': id }) },
    caption: { default: '', parseHTML: (el) => el.getAttribute('data-caption') || '', renderHTML: ({ caption }) => ({ 'data-caption': caption }) },
    small: { default: false, parseHTML: (el) => el.hasAttribute('data-small'), renderHTML: ({ small }) => (small ? { 'data-small': '' } : {}) },
  }),
  parseHTML: () => [{ tag: 'figure[data-picture]' }],
  renderHTML: ({ HTMLAttributes }) => ['figure', mergeAttributes(HTMLAttributes)],
  renderText: () => '',
  addNodeView: () => ReactNodeViewRenderer(PictureView),
});
