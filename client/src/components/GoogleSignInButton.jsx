import { useEffect, useRef } from 'react';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export default function GoogleSignInButton({
  onCredential,
  onError,
  disabled = false,
}) {
  const containerRef = useRef(null);
  const callbacksRef = useRef({ onCredential, onError, disabled });
  callbacksRef.current = { onCredential, onError, disabled };

  useEffect(() => {
    const script = document.getElementById('google-identity-services');
    let active = true;

    function reportError(message) {
      if (active) callbacksRef.current.onError?.(message);
    }

    function renderGoogleButton() {
      if (!active || !containerRef.current) return;
      const identity = window.google?.accounts?.id;
      if (!identity) {
        reportError('Google sign-in could not be loaded. Please try again.');
        return;
      }

      const width = Math.max(
        120,
        Math.min(400, containerRef.current.clientWidth || 300),
      );
      containerRef.current.replaceChildren();
      identity.initialize({
        client_id: googleClientId,
        callback: (credentialResponse) => {
          if (!callbacksRef.current.disabled && credentialResponse.credential) {
            callbacksRef.current.onCredential(credentialResponse.credential);
          }
        },
      });
      identity.renderButton(containerRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width,
      });
    }

    if (!googleClientId) {
      reportError('Google sign-in is not configured for this client.');
      return () => {
        active = false;
      };
    }

    if (window.google?.accounts?.id) {
      renderGoogleButton();
    } else if (script) {
      const reportLoadError = () => {
        reportError('Google sign-in could not be loaded. Please try again.');
      };
      script.addEventListener('load', renderGoogleButton);
      script.addEventListener('error', reportLoadError);
      return () => {
        active = false;
        script.removeEventListener('load', renderGoogleButton);
        script.removeEventListener('error', reportLoadError);
      };
    } else {
      reportError('Google sign-in could not be loaded. Please try again.');
    }

    return () => {
      active = false;
      script?.removeEventListener('load', renderGoogleButton);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={disabled ? 'pointer-events-none opacity-60' : ''}
      aria-label="Continue with Google"
      aria-disabled={disabled}
    />
  );
}
