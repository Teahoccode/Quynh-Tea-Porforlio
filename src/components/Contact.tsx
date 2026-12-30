import React, { FormEvent, useState } from 'react';
import Reveal from './Reveal';
import { links } from '../data/profile';
import '../assets/styles/Contact.scss';

function Contact() {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const nameError = submitted && !name.trim();
  const messageError = submitted && !message.trim();

  // No server is involved: this opens the visitor's own email app with the message filled in.
  const openEmail = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!name.trim() || !message.trim()) return;
    const subject = encodeURIComponent(`Portfolio message from ${name.trim()}`);
    window.location.href = `mailto:${links.email}?subject=${subject}&body=${encodeURIComponent(message)}`;
  };

  return (
    <section className="contact" id="contact" data-scene="dusk">
      <Reveal className="contact-text">
        <h2>Let's talk</h2>
        <p>Want to collaborate on research or a project? Write to me.</p>
        <ul>
          <li><a href={`mailto:${links.email}`}>{links.email}</a></li>
          <li><a href={links.kaggle} target="_blank" rel="noreferrer">kaggle.com/quynhtea</a></li>
        </ul>
      </Reveal>
      <Reveal delay={120}>
        <form onSubmit={openEmail} noValidate>
          <label htmlFor="contact-name">Your name</label>
          <input id="contact-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)}
            aria-invalid={nameError} aria-describedby={nameError ? 'name-error' : undefined} />
          {nameError && <p className="error" id="name-error">Please enter your name.</p>}
          <label htmlFor="contact-message">Message</label>
          <textarea id="contact-message" rows={6} value={message} onChange={(e) => setMessage(e.target.value)}
            aria-invalid={messageError} aria-describedby={messageError ? 'message-error' : undefined} />
          {messageError && <p className="error" id="message-error">Please write a message.</p>}
          <button type="submit" className="button">Open in email app</button>
        </form>
      </Reveal>
    </section>
  );
}

export default Contact;
