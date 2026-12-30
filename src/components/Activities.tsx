import React from 'react';
import Reveal from './Reveal';
import { image } from '../data/posts';
import { achievements, moments } from '../data/profile';
import '../assets/styles/Activities.scss';

function Activities() {
  return (
    <section className="activities" id="activities" data-scene="sand">
      <Reveal className="section-head">
        <h2>Beyond the classroom</h2>
      </Reveal>
      <div className="projects">
        <Reveal className="project">
          <div className="photo"><img src={image('activities/enten.jpg')} alt="Students in an ENTEN class" loading="lazy" /></div>
          <h3>ENTEN Project</h3>
          <p className="meta">Co-founder</p>
          <p>Free online classes for students across the country who are preparing for specialized high school entrance exams. We opened four advanced English and Math classes with nearly 200 participants.</p>
        </Reveal>
        <Reveal className="project" delay={120}>
          <div className="photo"><img src={image('activities/enlighten.jpg')} alt="The ENLIGHTEN Workshop" loading="lazy" /></div>
          <h3>The ENLIGHTEN Workshop</h3>
          <p className="meta">Lead organizer</p>
          <p>ENTEN's flagship event on finding a direction in high school. National top scorers and educational influencers shared how they study and how they chose their path.</p>
        </Reveal>
      </div>
      <Reveal className="achievements">
        <h3>Other achievements and activities</h3>
        <ul>
          {achievements.map((item) => (
            <li key={item.role + item.place}>
              <span className="label">{item.label}</span>
              <strong>{item.role}</strong>
              <span>{item.place}</span>
            </li>
          ))}
        </ul>
      </Reveal>
      <Reveal className="moments-wrap">
        <div className="moments" tabIndex={0} role="group" aria-label="Photo strip, scroll sideways">
          {moments.map((file) => <img key={file} src={image(`moments/${file}`)} alt="" loading="lazy" />)}
        </div>
      </Reveal>
    </section>
  );
}

export default Activities;
