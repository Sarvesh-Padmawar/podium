import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import LinkGoogleAccount from './LinkGoogleAccount.jsx';

export default function AccountMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [showGoogleLink, setShowGoogleLink] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [error, setError] = useState('');
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const googleLinkCloseRef = useRef(null);
  const handle = user?.handle || '';
  const hasLinkedGoogle = Boolean(user?.googleLinked);
  const initial = handle.charAt(0).toUpperCase() || '?';

  useEffect(() => {
    if (!open) return undefined;

    const items = menuRef.current?.querySelectorAll('[role="menuitem"]');
    items?.[activeIndex]?.focus();

    function closeOnOutsidePointer(event) {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener('pointerdown', closeOnOutsidePointer);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [activeIndex, open]);

  useEffect(() => {
    if (!showGoogleLink) return undefined;

    googleLinkCloseRef.current?.focus();
    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setShowGoogleLink(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [showGoogleLink]);

  function openMenu(index = 0) {
    setActiveIndex(Math.min(index, hasLinkedGoogle ? 0 : 1));
    setError('');
    setOpen(true);
  }

  function handleMenuKeyDown(event) {
    const items = [...(menuRef.current?.querySelectorAll('[role="menuitem"]') || [])];
    const currentIndex = items.indexOf(document.activeElement);
    let nextIndex;

    if (event.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1 + items.length) % items.length;
    } else if (event.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + items.length) % items.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = items.length - 1;
    }

    if (nextIndex !== undefined && items.length > 0) {
      event.preventDefault();
      setActiveIndex(nextIndex);
      items[nextIndex].focus();
    }
  }

  async function handleLogout() {
    setError('');
    try {
      await logout();
      setOpen(false);
    } catch (logoutError) {
      setError(logoutError.message || 'Unable to log out.');
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        aria-controls="account-menu"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={handle ? `Account menu for @${handle}` : 'Account menu'}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-ink bg-marker text-base font-bold text-ink"
        onClick={() => {
          if (open) {
            setOpen(false);
          } else {
            openMenu();
          }
        }}
        onKeyDown={(event) => {
          if (!open && event.key === 'ArrowDown') {
            event.preventDefault();
            openMenu(0);
          }
          if (!open && event.key === 'ArrowUp') {
            event.preventDefault();
            openMenu(hasLinkedGoogle ? 0 : 1);
          }
        }}
        ref={buttonRef}
        type="button"
      >
        {initial}
      </button>

      {open && (
        <div
          aria-label="Account"
          className="absolute right-0 top-[calc(100%+8px)] z-30 w-56 rounded-lg border-[1.5px] border-ink bg-paper p-2 shadow-[4px_4px_0_var(--color-ink)]"
          id="account-menu"
          onKeyDown={handleMenuKeyDown}
          ref={menuRef}
          role="menu"
        >
          <p className="px-3 py-2 text-sm font-semibold text-muted">
            {handle ? `@${handle}` : 'Choose your handle'}
          </p>
          {!hasLinkedGoogle && (
            <button
              className="min-h-11 w-full rounded-md px-3 py-2 text-left text-sm font-semibold text-ink hover:bg-paper-deep"
              onClick={() => {
                setOpen(false);
                setShowGoogleLink(true);
              }}
              onFocus={() => setActiveIndex(0)}
              role="menuitem"
              tabIndex={-1}
              type="button"
            >
              Link Google sign-in
            </button>
          )}
          <button
            className="min-h-11 w-full rounded-md px-3 py-2 text-left text-sm font-semibold text-ink hover:bg-paper-deep"
            onClick={handleLogout}
            onFocus={() => setActiveIndex(hasLinkedGoogle ? 0 : 1)}
            role="menuitem"
            tabIndex={-1}
            type="button"
          >
            Log out
          </button>
          {error && (
            <p className="px-3 py-2 text-sm text-error" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
      {showGoogleLink && (
        <div
          className="fixed inset-0 z-40 grid place-items-center bg-ink/35 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowGoogleLink(false);
              buttonRef.current?.focus();
            }
          }}
        >
          <section
            aria-label="Link Google sign-in"
            aria-modal="true"
            className="w-full max-w-md rounded-xl border-[1.5px] border-ink bg-paper p-5 shadow-[5px_5px_0_var(--color-ink)] sm:p-6"
            role="dialog"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-bold text-ink">Connect an account</h2>
              <button
                aria-label="Close Google sign-in dialog"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-rule text-xl text-ink hover:bg-paper-deep"
                onClick={() => {
                  setShowGoogleLink(false);
                  buttonRef.current?.focus();
                }}
                ref={googleLinkCloseRef}
                type="button"
              >
                ×
              </button>
            </div>
            <LinkGoogleAccount />
          </section>
        </div>
      )}
    </div>
  );
}
