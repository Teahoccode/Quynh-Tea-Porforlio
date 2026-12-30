import React, { useState } from 'react';
import Drawer from '@mui/material/Drawer';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import '../assets/styles/Navigation.scss';

const navItems = [
  ['About', '#about'],
  ['Work', '#work'],
  ['Activities', '#activities'],
  ['Contact', '#contact'],
  ['My space', '#/private'], // password-locked journal, to-do and bucket list
];

interface Props {
  mode: 'dark' | 'light';
  modeChange: () => void;
}

function Navigation({ mode, modeChange }: Props) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="site-header">
      <a className="wordmark" href="#top">Quynh Thi</a>
      <nav className="nav-links" aria-label="Main">
        {navItems.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
      </nav>
      <div className="nav-tools">
        <button type="button" onClick={modeChange} aria-label={`Switch to ${mode === 'dark' ? 'light' : 'dark'} mode`}>
          {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
        </button>
        <button type="button" className="menu-button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}>
          <MenuIcon />
        </button>
      </div>
      {/* Scroll lock is off so a tapped link can scroll the page while the drawer closes. */}
      <Drawer anchor="right" open={open} onClose={close} disableScrollLock disableRestoreFocus PaperProps={{ className: 'nav-drawer' }}>
        <button type="button" onClick={close} aria-label="Close menu"><CloseIcon /></button>
        <nav aria-label="Mobile">
          {navItems.map(([label, href]) => <a key={href} href={href} onClick={close}>{label}</a>)}
        </nav>
      </Drawer>
    </header>
  );
}

export default Navigation;
