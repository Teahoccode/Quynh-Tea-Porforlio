import React, { PointerEvent } from 'react';
import Reveal from './Reveal';
import { posts, postImage } from '../data/posts';
import { prefersStill } from '../lib/motion';
import '../assets/styles/Work.scss';

/** The photo leans toward the mouse, like a card held in the hand */
const lean = (event: PointerEvent<HTMLElement>) => {
  if (event.pointerType !== 'mouse' || prefersStill()) return;
  const card = event.currentTarget;
  const box = card.getBoundingClientRect();
  card.style.setProperty('--lean-x', ((event.clientX - box.left) / box.width - 0.5).toFixed(3));
  card.style.setProperty('--lean-y', ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
};
const straighten = ({ currentTarget }: PointerEvent<HTMLElement>) => {
  currentTarget.style.removeProperty('--lean-x');
  currentTarget.style.removeProperty('--lean-y');
};

/** Every competition and research post as a floating photo. Clicking one opens its story. */
function Work() {
  return (
    <section className="work" id="work" data-scene="ruby">
      <Reveal className="section-head">
        <h2>Competitions and research</h2>
        <p>Pick a photo to read its story.</p>
      </Reveal>
      <div className="floating">
        {posts.map((post, i) => (
          <Reveal key={post.slug} className="floating-item" delay={(i % 3) * 120}>
            <a className="floating-card" href={`#/blog/${post.slug}`} onPointerMove={lean} onPointerLeave={straighten}>
              <div className={`photo${post.squareCover ? ' is-square' : post.wideCover ? ' is-wide' : ''}`} data-cover={post.slug}>
                <img src={postImage(post.slug, 'cover.jpg')} alt={post.coverAlt} loading="lazy" />
              </div>
              <h3>{post.title}</h3>
              <p className="meta">{post.event}, {post.year}</p>
              <p className="result">{post.result || 'Research'}</p>
            </a>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export default Work;
