import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { Input } from './Input';

describe('Input', () => {
  describe('rendering', () => {
    it('renders with label', () => {
      render(<Input label="Email" />);

      const input = screen.getByLabelText('Email');
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute('type', 'text');
    });

    it('renders without label', () => {
      render(<Input placeholder="Enter text" />);

      const input = screen.getByPlaceholderText('Enter text');
      expect(input).toBeInTheDocument();
    });

    it('associates label with input via htmlFor', () => {
      render(<Input label="Username" id="username-input" />);

      const label = screen.getByText('Username');
      expect(label).toHaveAttribute('for', 'username-input');

      const input = screen.getByLabelText('Username');
      expect(input).toHaveAttribute('id', 'username-input');
    });

    it('generates unique id when not provided', () => {
      render(
        <>
          <Input label="First" />
          <Input label="Second" />
        </>
      );

      const firstInput = screen.getByLabelText('First');
      const secondInput = screen.getByLabelText('Second');

      expect(firstInput.id).toBeTruthy();
      expect(secondInput.id).toBeTruthy();
      expect(firstInput.id).not.toBe(secondInput.id);
    });
  });

  describe('error state', () => {
    it('displays error message when error prop is provided', () => {
      render(<Input label="Email" error="Invalid email address" />);

      const errorMessage = screen.getByRole('alert');
      expect(errorMessage).toHaveTextContent('Invalid email address');
    });

    it('applies error styling to input', () => {
      render(<Input label="Email" error="Invalid email" />);

      const input = screen.getByLabelText('Email');
      expect(input).toHaveClass('border-danger');
    });

    it('sets aria-invalid to true when error is present', () => {
      render(<Input label="Email" error="Invalid email" />);

      const input = screen.getByLabelText('Email');
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    it('sets aria-describedby to error element id', () => {
      render(<Input label="Email" error="Invalid email" id="email" />);

      const input = screen.getByLabelText('Email');
      expect(input).toHaveAttribute('aria-describedby', 'email-error');

      const errorMessage = screen.getByRole('alert');
      expect(errorMessage).toHaveAttribute('id', 'email-error');
    });

    it('triggers shake animation class on error', async () => {
      const { rerender } = render(<Input label="Email" />);

      // Initially no error
      let input = screen.getByLabelText('Email');
      expect(input).not.toHaveClass('animate-shake');

      // Add error
      rerender(<Input label="Email" error="Invalid email" />);

      input = screen.getByLabelText('Email');
      expect(input).toHaveClass('animate-shake');

      // Simulate animation end (JSDOM doesn't run CSS animations)
      fireEvent.animationEnd(input);

      // Verify animation class is removed
      await waitFor(() => {
        expect(input).not.toHaveClass('animate-shake');
      });
    });
  });

  describe('helper text', () => {
    it('displays helper text when provided', () => {
      render(<Input label="Password" helperText="Must be at least 8 characters" />);

      expect(screen.getByText('Must be at least 8 characters')).toBeInTheDocument();
    });

    it('sets aria-describedby to helper element id', () => {
      render(<Input label="Password" helperText="Must be 8 chars" id="password" />);

      const input = screen.getByLabelText('Password');
      expect(input).toHaveAttribute('aria-describedby', 'password-helper');
    });

    it('error takes precedence over helper text', () => {
      render(<Input label="Email" error="Invalid email" helperText="Enter your email address" />);

      expect(screen.getByText('Invalid email')).toBeInTheDocument();
      expect(screen.queryByText('Enter your email address')).not.toBeInTheDocument();
    });
  });

  describe('ref forwarding', () => {
    it('forwards ref to underlying input element', () => {
      const ref = createRef<HTMLInputElement>();
      render(<Input ref={ref} label="Test" />);

      expect(ref.current).toBeInstanceOf(HTMLInputElement);
    });

    it('allows focus via ref', () => {
      const ref = createRef<HTMLInputElement>();
      render(<Input ref={ref} label="Test" />);

      ref.current?.focus();
      expect(document.activeElement).toBe(ref.current);
    });
  });

  describe('disabled state', () => {
    it('disables the input when disabled prop is true', () => {
      render(<Input label="Email" disabled />);

      const input = screen.getByLabelText('Email');
      expect(input).toBeDisabled();
    });

    it('applies disabled styling', () => {
      render(<Input label="Email" disabled />);

      const input = screen.getByLabelText('Email');
      expect(input).toHaveClass('disabled:cursor-not-allowed');
      expect(input).toHaveClass('disabled:opacity-50');
    });

    it('applies opacity to label when disabled', () => {
      render(<Input label="Email" disabled />);

      const label = screen.getByText('Email');
      expect(label).toHaveClass('opacity-50');
    });

    it('prevents user interaction when disabled', async () => {
      const handleChange = vi.fn();
      render(<Input label="Email" disabled onChange={handleChange} />);

      const input = screen.getByLabelText('Email');
      await userEvent.type(input, 'test');

      expect(handleChange).not.toHaveBeenCalled();
    });
  });

  describe('input types', () => {
    it('supports text type (default)', () => {
      render(<Input label="Name" />);

      const input = screen.getByLabelText('Name');
      expect(input).toHaveAttribute('type', 'text');
    });

    it('supports email type', () => {
      render(<Input label="Email" type="email" />);

      const input = screen.getByLabelText('Email');
      expect(input).toHaveAttribute('type', 'email');
    });

    it('supports password type', () => {
      render(<Input label="Password" type="password" />);

      const input = screen.getByLabelText('Password');
      expect(input).toHaveAttribute('type', 'password');
    });

    it('supports number type', () => {
      render(<Input label="Age" type="number" />);

      const input = screen.getByLabelText('Age');
      expect(input).toHaveAttribute('type', 'number');
    });
  });

  describe('required attribute', () => {
    it('adds required attribute when required prop is true', () => {
      render(<Input label="Email" required />);

      const input = screen.getByLabelText(/Email/);
      expect(input).toBeRequired();
    });

    it('displays visual indicator for required field', () => {
      render(<Input label="Email" required />);

      const asterisk = screen.getByText('*');
      expect(asterisk).toBeInTheDocument();
      expect(asterisk).toHaveAttribute('aria-hidden', 'true');
    });

    it('asterisk is styled with danger color', () => {
      render(<Input label="Email" required />);

      const asterisk = screen.getByText('*');
      expect(asterisk).toHaveClass('text-danger');
    });
  });

  describe('focus state', () => {
    it('has focus ring classes for visible focus', () => {
      render(<Input label="Email" />);

      const input = screen.getByLabelText('Email');
      expect(input).toHaveClass('focus-visible:ring-2');
      expect(input).toHaveClass('focus-visible:ring-accent');
      expect(input).toHaveClass('focus-visible:ring-offset-2');
    });

    it('removes default outline for custom focus styling', () => {
      render(<Input label="Email" />);

      const input = screen.getByLabelText('Email');
      expect(input).toHaveClass('focus-visible:outline-none');
    });
  });

  describe('size variants', () => {
    it('applies sm size styles', () => {
      render(<Input label="Small" size="sm" />);

      const input = screen.getByLabelText('Small');
      expect(input).toHaveClass('h-8');
      expect(input).toHaveClass('px-3');
      expect(input).toHaveClass('text-sm');
    });

    it('applies md size styles (default)', () => {
      render(<Input label="Medium" />);

      const input = screen.getByLabelText('Medium');
      expect(input).toHaveClass('h-10');
      expect(input).toHaveClass('px-4');
      expect(input).toHaveClass('text-sm');
    });

    it('applies lg size styles', () => {
      render(<Input label="Large" size="lg" />);

      const input = screen.getByLabelText('Large');
      expect(input).toHaveClass('h-12');
      expect(input).toHaveClass('px-4');
      expect(input).toHaveClass('text-base');
    });
  });

  describe('controlled mode', () => {
    it('works as controlled component with value prop', async () => {
      const handleChange = vi.fn();
      const { rerender } = render(
        <Input label="Controlled" value="initial" onChange={handleChange} />
      );

      const input = screen.getByLabelText('Controlled');
      expect(input).toHaveValue('initial');

      await userEvent.type(input, 'a');
      expect(handleChange).toHaveBeenCalled();

      // Update value via props
      rerender(<Input label="Controlled" value="updated" onChange={handleChange} />);
      expect(input).toHaveValue('updated');
    });
  });

  describe('uncontrolled mode', () => {
    it('works as uncontrolled component with defaultValue', async () => {
      render(<Input label="Uncontrolled" defaultValue="initial" />);

      const input = screen.getByLabelText('Uncontrolled');
      expect(input).toHaveValue('initial');

      await userEvent.clear(input);
      await userEvent.type(input, 'updated');
      expect(input).toHaveValue('updated');
    });
  });

  describe('className handling', () => {
    it('accepts custom className', () => {
      render(<Input label="Custom" className="custom-class" />);

      const input = screen.getByLabelText('Custom');
      expect(input).toHaveClass('custom-class');
    });

    it('merges custom className with default classes', () => {
      render(<Input label="Merged" className="my-custom" />);

      const input = screen.getByLabelText('Merged');
      expect(input).toHaveClass('w-full');
      expect(input).toHaveClass('rounded-md');
      expect(input).toHaveClass('my-custom');
    });
  });

  describe('event handling', () => {
    it('calls onChange handler when value changes', async () => {
      const handleChange = vi.fn();
      render(<Input label="Test" onChange={handleChange} />);

      const input = screen.getByLabelText('Test');
      await userEvent.type(input, 'hello');

      expect(handleChange).toHaveBeenCalledTimes(5); // Once for each character
    });

    it('passes event to onChange handler', async () => {
      const handleChange = vi.fn();
      render(<Input label="Test" onChange={handleChange} />);

      const input = screen.getByLabelText('Test');
      await userEvent.type(input, 'a');

      expect(handleChange).toHaveBeenCalledWith(expect.objectContaining({ type: 'change' }));
    });
  });
});
