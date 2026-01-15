import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useId,
  useCallback,
  forwardRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useAnnounce } from '../../hooks/useAnnounce';
import { Button } from './Button';
import { Icon } from './Icon';

/** Modal size variants */
export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

/** Size class mappings */
const sizeClasses: Record<ModalSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
};

/** Context for Modal internal communication */
interface ModalContextValue {
  titleId: string;
  descriptionId: string;
  onClose: () => void;
}

const ModalContext = createContext<ModalContextValue | null>(null);

function useModalContext() {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error('Modal subcomponents must be used within a Modal');
  }
  return context;
}

export interface ModalProps {
  /** Whether the modal is open */
  isOpen: boolean;
  /** Callback when modal should close */
  onClose: () => void;
  /** Size variant */
  size?: ModalSize;
  /** Whether clicking backdrop closes modal */
  closeOnBackdrop?: boolean;
  /** Whether pressing Escape closes modal */
  closeOnEscape?: boolean;
  /** Ref to element that should receive initial focus */
  initialFocusRef?: RefObject<HTMLElement | null> | undefined;
  /** Ref to element that should receive focus when modal closes */
  finalFocusRef?: RefObject<HTMLElement | null> | undefined;
  /** Children to render inside modal */
  children: ReactNode;
  /** Additional class names for the modal container */
  className?: string | undefined;
  /** ARIA label for the modal (alternative to Header) */
  'aria-label'?: string | undefined;
}

/**
 * Modal component with backdrop and focus trap.
 *
 * Features:
 * - Portal rendering to document.body
 * - Focus trap with Tab/Shift+Tab cycling
 * - Body scroll lock
 * - Screen reader announcements
 * - Configurable backdrop click and Escape key behavior
 * - CSS transitions with prefers-reduced-motion support
 * - Subcomponents: Modal.Header, Modal.Body, Modal.Footer
 *
 * @example
 * ```tsx
 * <Modal isOpen={isOpen} onClose={handleClose}>
 *   <Modal.Header>Modal Title</Modal.Header>
 *   <Modal.Body>Content here</Modal.Body>
 *   <Modal.Footer>
 *     <Button onClick={handleClose}>Close</Button>
 *   </Modal.Footer>
 * </Modal>
 * ```
 */
export const Modal = Object.assign(
  forwardRef<HTMLDivElement, ModalProps>(function Modal(
    {
      isOpen,
      onClose,
      size = 'md',
      closeOnBackdrop = true,
      closeOnEscape = true,
      initialFocusRef,
      finalFocusRef,
      children,
      className,
      'aria-label': ariaLabel,
    },
    ref
  ) {
    const titleId = useId();
    const descriptionId = useId();
    const containerRef = useRef<HTMLDivElement>(null);
    const { announce } = useAnnounce();

    // Body scroll lock
    useBodyScrollLock(isOpen);

    // Focus trap
    useFocusTrap(containerRef, {
      isActive: isOpen,
      initialFocusRef,
      finalFocusRef,
    });

    // Handle Escape key
    useEffect(() => {
      if (!isOpen || !closeOnEscape) return;

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, closeOnEscape, onClose]);

    // Handle backdrop click
    const handleBackdropClick = useCallback(
      (event: React.MouseEvent) => {
        if (closeOnBackdrop && event.target === event.currentTarget) {
          event.stopPropagation();
          onClose();
        }
      },
      [closeOnBackdrop, onClose]
    );

    // Announce modal open
    useEffect(() => {
      if (isOpen) {
        // Find the title element for announcement
        const titleElement = document.getElementById(titleId);
        const title = titleElement?.textContent ?? ariaLabel ?? 'Dialog opened';
        announce(title, 'assertive');
      }
    }, [isOpen, titleId, ariaLabel, announce]);

    // SSR guard
    if (typeof document === 'undefined') {
      return null;
    }

    if (!isOpen) {
      return null;
    }

    const modalContent = (
      <div data-modal-portal>
        {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
        <div
          className={cn(
            'fixed inset-0 z-50 flex items-center justify-center p-4',
            // Backdrop styles
            'bg-black/50',
            // Transitions (respects prefers-reduced-motion via globals.css)
            'motion-safe:transition-opacity motion-safe:duration-200',
            'opacity-100'
          )}
          onClick={handleBackdropClick}
        >
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
          <div
            ref={(node) => {
              // Handle both refs
              (containerRef as { current: HTMLDivElement | null }).current = node;
              if (typeof ref === 'function') {
                ref(node);
              } else if (ref) {
                ref.current = node;
              }
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={ariaLabel ? undefined : titleId}
            aria-label={ariaLabel}
            aria-describedby={descriptionId}
            className={cn(
              'relative w-full',
              sizeClasses[size],
              'bg-surface-primary rounded-lg shadow-lg',
              'border border-surface-tertiary',
              // Transitions
              'motion-safe:transition-all motion-safe:duration-200',
              'motion-safe:scale-100 motion-safe:opacity-100',
              className
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <ModalContext.Provider value={{ titleId, descriptionId, onClose }}>
              {children}
            </ModalContext.Provider>
          </div>
        </div>
      </div>
    );

    return createPortal(modalContent, document.body);
  }),
  {
    Header: ModalHeader,
    Body: ModalBody,
    Footer: ModalFooter,
  }
);

Modal.displayName = 'Modal';

/** Modal Header Props */
export interface ModalHeaderProps {
  /** Title content */
  children: ReactNode;
  /** Show close button */
  showCloseButton?: boolean;
  /** Additional class names */
  className?: string;
}

/**
 * Modal header with title and optional close button.
 */
function ModalHeader({ children, showCloseButton = true, className }: ModalHeaderProps) {
  const { titleId, onClose } = useModalContext();

  return (
    <div
      className={cn(
        'flex items-center justify-between',
        'px-6 py-4',
        'border-b border-surface-tertiary',
        className
      )}
    >
      <h2 id={titleId} className="text-lg font-semibold text-content-primary">
        {children}
      </h2>
      {showCloseButton && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          aria-label="Close modal"
          className="h-8 w-8 p-0"
        >
          <Icon icon={X} size="sm" />
        </Button>
      )}
    </div>
  );
}

ModalHeader.displayName = 'Modal.Header';

/** Modal Body Props */
export interface ModalBodyProps {
  /** Body content */
  children: ReactNode;
  /** Additional class names */
  className?: string;
}

/**
 * Modal body content area.
 */
function ModalBody({ children, className }: ModalBodyProps) {
  const { descriptionId } = useModalContext();

  return (
    <div id={descriptionId} className={cn('px-6 py-4 text-content-secondary', className)}>
      {children}
    </div>
  );
}

ModalBody.displayName = 'Modal.Body';

/** Modal Footer Props */
export interface ModalFooterProps {
  /** Footer content (typically buttons) */
  children: ReactNode;
  /** Additional class names */
  className?: string;
}

/**
 * Modal footer for action buttons.
 */
function ModalFooter({ children, className }: ModalFooterProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-end gap-3',
        'px-6 py-4',
        'border-t border-surface-tertiary',
        className
      )}
    >
      {children}
    </div>
  );
}

ModalFooter.displayName = 'Modal.Footer';

// Export subcomponent types
export type { ModalHeaderProps as ModalHeaderPropsType };
export type { ModalBodyProps as ModalBodyPropsType };
export type { ModalFooterProps as ModalFooterPropsType };
