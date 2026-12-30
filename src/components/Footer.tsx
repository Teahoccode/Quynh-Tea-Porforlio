import React from 'react';
import GitHubIcon from '@mui/icons-material/GitHub';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import { links } from '../data/profile';
import '../assets/styles/Footer.scss';

function Footer() {
  return (
    <footer>
      <p>Built on a portfolio template by <a href="https://github.com/yujisatojr/react-portfolio-template" target="_blank" rel="noreferrer">Yuji Sato</a></p>
      <div>
        <a className="icon-link" href={links.github} target="_blank" rel="noreferrer" aria-label="GitHub"><GitHubIcon /></a>
        <a className="icon-link" href={links.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><LinkedInIcon /></a>
      </div>
    </footer>
  );
}

export default Footer;
