import { render, screen } from '@testing-library/react'
import App from './App'

describe('App', () => {
  it('renders the application title', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('TaskFlow Pro')
  })

  it('renders the initialization message', () => {
    render(<App />)
    expect(screen.getByText('Application initialized successfully.')).toBeInTheDocument()
  })

  it('verifies cleanup runs between tests by checking DOM is clean', () => {
    // This test verifies that the previous render was cleaned up
    // If cleanup wasn't running, we'd have multiple elements from previous tests
    render(<App />)
    const headings = screen.getAllByRole('heading', { level: 1 })
    expect(headings).toHaveLength(1)
  })
})
