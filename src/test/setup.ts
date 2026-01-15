import '@testing-library/jest-dom';
import 'fake-indexeddb/auto';
import { cleanup } from '@testing-library/react';

// Clean up after each test to prevent test pollution
afterEach(() => {
  cleanup();
});
