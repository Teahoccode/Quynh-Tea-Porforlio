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
} from './components';
import { useHashRoute } from './hooks/useHashRoute';
import { posts } from './data/posts';
import './index.scss';

const NAME = 'Nguyen Ngoc Quynh Thi';

function App() {
  const [mode, setMode] = useState<'dark' | 'light'>('dark');
  const slug = useHashRoute();

  useEffect(() => {
    document.documentElement.dataset.mode = mode;
  }, [mode]);

  useEffect(() => {
    const post = posts.find((item) => item.slug === slug);
    document.title = post ? `${post.title} | ${NAME}` : NAME;
  }, [slug]);

  return (
    <>
      <Backdrop page={slug} />
      <Navigation mode={mode} modeChange={() => setMode(mode === 'dark' ? 'light' : 'dark')} />
      {slug === null ? (
        <main key="home">
          <Main />
          <About />
          <Work />
          <Activities />
          <Contact />
        </main>
      ) : (
        <PostPage key={slug} slug={slug} />
      )}
      <Footer />
    </>
  );
}

export default App;
