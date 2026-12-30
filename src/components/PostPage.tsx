import React, { useState } from 'react';
import Reveal from './Reveal';
import PostSectionView from './PostSectionView';
import { inLang, Lang, posts, postImage } from '../data/posts';
import '../assets/styles/Post.scss';

const labels = {
  en: { back: 'Back to all work', event: 'Event', year: 'Year', result: 'Result', next: 'Next story' },
  vi: { back: 'Về danh sách bài', event: 'Cuộc thi', year: 'Năm', result: 'Kết quả', next: 'Bài tiếp theo' },
};

function PostPage({ slug }: { slug: string }) {
  const [lang, setLang] = useState<Lang>('en');
  const index = posts.findIndex((item) => item.slug === slug);
  const post = posts[index];

  if (!post) {
    return (
      <main className="post post-missing" data-scene="dusk">
        <h1 data-page-title tabIndex={-1}>This post does not exist</h1>
        <p><a className="button" href="#work">Back to all posts</a></p>
      </main>
    );
  }

  const next = posts[(index + 1) % posts.length];
  const label = labels[lang];

  return (
    <main className={`post${post.story ? ' is-framed' : ''}${post.squareCover ? ' has-poster' : ''}`} lang={lang} data-scene={post.kind === 'competition' ? 'ruby' : 'blue'}>
      <div className="post-top">
        <a className="back" href="#work">{label.back}</a>
        {post.bilingual && (
          <div className="lang-switch" role="group" aria-label="Language">
            <button type="button" lang="en" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
            <button type="button" lang="vi" aria-pressed={lang === 'vi'} onClick={() => setLang('vi')}>Tiếng Việt</button>
          </div>
        )}
      </div>
      <div className="post-head">
        <h1 data-page-title tabIndex={-1} lang="en">{post.title}</h1>
        <div className="post-intro">
          <p className="lead">{inLang(post.summary, lang)}</p>
          <dl>
            <div><dt>{label.event}</dt><dd>{post.event}</dd></div>
            <div><dt>{label.year}</dt><dd>{post.year}</dd></div>
            {post.result && <div><dt>{label.result}</dt><dd>{post.result}</dd></div>}
          </dl>
        </div>
        <div className="photo post-cover">
          <img src={postImage(slug, 'cover.jpg')} alt={post.coverAlt} />
        </div>
      </div>

      <article>
        {post.sections.map((section, i) => (
          <Reveal key={i} always className={`post-section${section.image ? '' : ' is-story'}`}>
            <PostSectionView slug={slug} section={section} lang={lang} />
          </Reveal>
        ))}
      </article>

      <a className="next-post" href={`#/blog/${next.slug}`}>
        <span>{label.next}</span>
        <strong lang="en">{next.title}</strong>
      </a>
    </main>
  );
}

export default PostPage;
