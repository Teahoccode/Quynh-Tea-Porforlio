// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';
import { onlineSpace } from './data/online-space';

// Tests must never reach the real online space. online-space.test.tsx sets up a pretend one.
Object.assign(onlineSpace, { url: '', key: '' });
