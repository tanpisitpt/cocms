import { render } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from './app';

describe('App', () => {
  it('renders without crashing', () => {
    const { baseElement } = render(<App />);
    expect(baseElement).toBeTruthy();
  });
});
