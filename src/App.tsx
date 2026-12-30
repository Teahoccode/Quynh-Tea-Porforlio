import React, { useEffect, useState } from 'react';
import {
  Main,
  About,
  Work,
  Activities,
  Contact,
  Navigation,
  Footer,
  Backdrop,
  PostPage,
  PrivatePage,
} from './components';
import { PRIVATE_PAGE, useHashRoute } from './hooks/useHashRoute';
import { usePrivateSpace } from './hooks/usePrivateSpace';
import { posts } from './data/posts';
import './index.scss';

const NAME = 'Nguyen Ngoc Quynh Thi';

function App() {
  const [mode, setMode] = useState<'dark' | 'light'>('dark');
  const slug = useHashRoute();
  const space = usePrivateSpace();
  const { lock } = space;

  useEffect(() => {
    if (slug !== PRIVATE_PAGE) lock();
  }, [slug, lock]);

  useEffect(() => {
    document.documentElement.dataset.mode = mode;
  }, [mode]);

  useEffect(() => {
    if (slug === PRIVATE_PAGE) {
      document.title = `Private space | ${NAME}`;
      return;
    }
    const post = posts.find((item) => item.slug === slug);
    document.title = post ? `${post.title} | ${NAME}` : NAME;
  }, [slug]);

  return (
    <>
      <Backdrop page={slug} />
      <Navigation mode={mode} modeChange={() => setMode(mode === 'dark' ? 'light' : 'dark')} />
      {slug === PRIVATE_PAGE && <PrivatePage space={space} />}
      {slug === null && (
        <main key="home">
          <Main />
          <About />
          <Work />
          <Activities />
          <Contact />
        </main>
      )}
      {slug !== null && slug !== PRIVATE_PAGE && <PostPage key={slug} slug={slug} />}
      <Footer />
    </>
  );
}

export default App;
