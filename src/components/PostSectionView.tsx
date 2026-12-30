import React, { useState } from 'react';
import ForagingSimulation from './ForagingSimulation';
import { EquationTerm, inLang, Lang, Network, PostSection, postImage } from '../data/posts';

const splitParagraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

function Equation({ terms, lang }: { terms: EquationTerm[]; lang: Lang }) {
  const named = terms.filter((term) => term.name);
  const tone = (term: EquationTerm) => (term.name ? `tone-${named.indexOf(term)}` : undefined);

  return (
    <div className="post-media equation">
      {/* One <math> per term, so a long equation wraps on a phone instead of overflowing. */}
      <div className="equation-line">
        {terms.map((term, i) => (
          <span key={i} className={tone(term)} dangerouslySetInnerHTML={{ __html: `<math display="block"><mrow>${term.math}</mrow></math>` }} />
        ))}
      </div>
      <dl className="equation-terms">
        {named.map((term, i) => (
          <div key={i}>
            <dt className={tone(term)}>{inLang(term.name!, lang)}</dt>
            <dd>{term.meaning && inLang(term.meaning, lang)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function NetworkDiagram({ network }: { network: Network }) {
  const widest = Math.max(...network.filters);

  return (
    <div className="post-media network">
      <ul className="network-branches">
        {network.branches.map((branch, i) => (
          <li key={branch.name} className={`branch-${i}`}>
            <div>
              <strong>{branch.name}</strong>
              <p>{branch.meaning}</p>
            </div>
            <div className="network-layers" role="img" aria-label={`Four convolution layers with ${network.filters.join(', ')} filters`}>
              {network.filters.map((count) => (
                <span key={count} style={{ flexGrow: count / widest }}>{count}</span>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <ol className="network-ending">
        {network.ending.map((step) => <li key={step}>{step}</li>)}
      </ol>
      <p className="network-note">The numbers in the bars are the filters in each convolution layer.</p>
    </div>
  );
}

/** Shows a local thumbnail; YouTube is contacted only after the visitor presses play. */
function Video({ slug, video, lang }: { slug: string; video: NonNullable<PostSection['video']>; lang: Lang }) {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <div className="video">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1`}
          title={video.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    );
  }
  return (
    <button type="button" className="video" onClick={() => setPlaying(true)}>
      <img src={postImage(slug, video.thumbnail)} alt="" loading="lazy" />
      <span className="button">{lang === 'vi' ? 'Phát video' : 'Play video'}</span>
    </button>
  );
}

function PostSectionView({ slug, section, lang }: { slug: string; section: PostSection; lang: Lang }) {
  const paragraphs = splitParagraphs(inLang(section.text, lang));
  const caption = section.caption ? inLang(section.caption, lang) : '';
  const links = section.links && (
    <p className="post-links">
      {section.links.map((link) => (
        <a key={link.href} className="button" href={link.href} target="_blank" rel="noreferrer">{inLang(link.label, lang)}</a>
      ))}
    </p>
  );
  const heading = <h2>{inLang(section.heading, lang)}</h2>;

  return (
    <>
      {!section.image && heading}
      <div className="post-text">
        {section.image && heading}
        {paragraphs.length
          ? paragraphs.map((p, i) => <p key={i}>{p}</p>)
          : <p className="unwritten">This part is still being written.</p>}
        {!section.video && links}
      </div>
      {section.image && (
        <figure>
          <img src={postImage(slug, section.image)} alt={caption} loading="lazy" />
          {caption && <figcaption>{caption}</figcaption>}
        </figure>
      )}
      {section.equation && <Equation terms={section.equation} lang={lang} />}
      {section.simulation && <ForagingSimulation />}
      {section.network && <NetworkDiagram network={section.network} />}
      {section.figures && (
        <div className={`post-media figures${section.figures.length < 3 ? ' is-even' : ''}`}>
          {section.figures.map((figure) => (
            <figure key={figure.file}>
              <img src={postImage(slug, figure.file)} alt="" loading="lazy" />
              <figcaption>{inLang(figure.caption, lang)}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {section.video && (
        <div className="post-media">
          <Video slug={slug} video={section.video} lang={lang} />
          {links}
        </div>
      )}
    </>
  );
}

export default PostSectionView;
