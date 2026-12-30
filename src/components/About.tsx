import React from 'react';
import Reveal from './Reveal';
import '../assets/styles/About.scss';

function About() {
  return (
    <section className="about" id="about" data-scene="ceil">
      <Reveal className="about-lead">
        <h2>About me</h2>
        <p className="lead">I came to data science through mathematics, and I stay for what it can do for people.</p>
        <p>I have worked on research projects and AI-integrated applications, from reading eye scans to listening to lungs. I have also joined competitions and STEM summer camps run by member universities of Vietnam National University, Ho Chi Minh City.</p>
        <p>Outside of my studies I co-founded a project that runs free online classes. My own past failures are the reason it exists.</p>
      </Reveal>
      <Reveal className="about-facts" delay={150}>
        <dl>
          <div className="score">
            <dt>SAT</dt>
            <dd>1550<small>Math 790, Verbal 760</small></dd>
          </div>
          <div className="score">
            <dt>IELTS Academic</dt>
            <dd>8.0</dd>
          </div>
          <div>
            <dt>University</dt>
            <dd>Computer Science, University of Science, VNU-HCM</dd>
          </div>
          <div>
            <dt>High school</dt>
            <dd>VNU-HCM High School for the Gifted, Mathematics major</dd>
          </div>
        </dl>
      </Reveal>
    </section>
  );
}

export default About;
