import React from 'react';
import GitHubIcon from '@mui/icons-material/GitHub';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import avatar from '../assets/images/avatar.jpg';
import { links } from '../data/profile';
import '../assets/styles/Main.scss';

function Main() {
  return (
    <section className="hero" id="top" data-scene="dusk">
      <div className="hero-text">
        <h1 data-page-title tabIndex={-1}>
          <span>Nguyen Ngoc</span>
          <span>Quynh Thi</span>
        </h1>
        <p>Computer Science student at the University of Science, VNU-HCM. I work with mathematics, data and AI that helps people see, hear and learn.</p>
        <div className="hero-actions">
          <a className="button" href="#work">See my work</a>
          <a className="icon-link" href={links.github} target="_blank" rel="noreferrer" aria-label="GitHub"><GitHubIcon /></a>
          <a className="icon-link" href={links.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><LinkedInIcon /></a>
        </div>
      </div>
      <div className="hero-portrait">
        <img src={avatar} alt="Quynh Thi by a river in the city at sunset" width="1315" height="1315" />
      </div>
    </section>
  );
}

export default Main;
