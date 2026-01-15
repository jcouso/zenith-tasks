import { describe, it, expect } from 'vitest';
import { StrictMode } from 'react';
import { render } from '@testing-library/react';
import App from '@/App';

describe('React 18 StrictMode', () => {
  it('StrictMode is available from React 18', () => {
    // Verify StrictMode is exported from React
    expect(StrictMode).toBeDefined();
  });

  it('App renders correctly within StrictMode', () => {
    // This simulates what main.tsx does - rendering App within StrictMode
    const { container } = render(
      <StrictMode>
        <App />
      </StrictMode>
    );

    expect(container).toBeTruthy();
    expect(container.querySelector('h1')?.textContent).toBe('TaskFlow Pro');
  });
});
