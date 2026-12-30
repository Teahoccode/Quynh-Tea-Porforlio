import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import App from './App';
import { posts } from './data/posts';

const goTo = (hash: string) => act(() => {
  window.location.hash = hash;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
});

beforeEach(() => {
  window.scrollTo = jest.fn();
  Element.prototype.scrollIntoView = jest.fn();
  window.location.hash = '';
});

test('home links to a page for every post', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Quynh Thi/);
  posts.forEach((post) => {
    expect(screen.getByRole('link', { name: new RegExp(post.title) })).toHaveAttribute('href', `#/blog/${post.slug}`);
  });
});

test.each(posts.map((post) => [post.slug, post]))('opens %s and returns home', (slug, post) => {
  render(<App />);
  goTo(`#/blog/${slug}`);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent((post as typeof posts[0]).title);
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  goTo('');
  expect(screen.getByRole('heading', { level: 2, name: 'Competitions and research' })).toBeInTheDocument();
});

test('an unknown post shows a way back', () => {
  window.location.hash = '#/blog/nope';
  render(<App />);
  expect(screen.getByText('This post does not exist')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Back to all posts' })).toBeInTheDocument();
});

test('contact form names the missing fields', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Open in email app' }));
  expect(screen.getByText('Please enter your name.')).toBeInTheDocument();
  expect(screen.getByText('Please write a message.')).toBeInTheDocument();
});

test('the SCUDEM post is in English and links to its slides', () => {
  window.location.hash = '#/blog/scudem';
  render(<App />);
  expect(screen.getByRole('heading', { name: 'What is SCUDEM?' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Open the slides' })).toHaveAttribute('href', expect.stringContaining('drive.google.com'));
});

test('the BME post shows its story, network and all documents', () => {
  window.location.hash = '#/blog/bme-innovation';
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Where AI began for me' })).toBeInTheDocument();
  expect(screen.getAllByRole('img', { name: /convolution layers/ })).toHaveLength(3);
  ['Open the poster', 'Model, dataset 1', 'Model, dataset 2', 'Read the proposal'].forEach((name) => {
    expect(screen.getByRole('link', { name })).toHaveAttribute('href');
  });
});

test('the video loads only after it is asked for', () => {
  window.location.hash = '#/blog/scudem';
  const { container } = render(<App />);
  expect(container.querySelector('iframe')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /Play video/ }));
  expect(container.querySelector('iframe')?.src).toContain('rUGdUe9s1kM');
});

test.each(posts.map((post) => post.slug))('%s has no language switch', (slug) => {
  window.location.hash = `#/blog/${slug}`;
  render(<App />);
  expect(screen.queryByRole('button', { name: 'Tiếng Việt' })).not.toBeInTheDocument();
});

test('moving a slider in the SCUDEM post solves the model again', () => {
  window.location.hash = '#/blog/scudem';
  render(<App />);
  const miss = () => Number(/ends (\d+) metres/.exec(screen.getByRole('img', { name: /Paths of two monkeys/ }).getAttribute('aria-label')!)![1]);
  const before = miss();
  fireEvent.change(screen.getByLabelText(/Honesty of the red monkey/), { target: { value: '1' } });
  expect(miss()).toBeLessThan(before);
  fireEvent.click(screen.getByRole('button', { name: 'Back to the values in our slides' }));
  expect(miss()).toBe(before);
});
