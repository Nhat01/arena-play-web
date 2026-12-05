import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (opts: {
            client_id: string;
            callback: (resp: { credential?: string }) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            opts: { theme?: string; size?: string; width?: number; text?: string; shape?: string },
          ) => void;
        };
      };
    };
  }
}

let gsiPromise: Promise<void> | null = null;
function loadGsiScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gsiPromise) return gsiPromise;
  gsiPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Failed to load Google Sign-In'));
    document.head.appendChild(s);
  });
  return gsiPromise;
}

interface Props {
  clientId: string;
  onCredential: (idToken: string) => void;
  label?: 'signin_with' | 'continue_with';
}

export function GoogleSignInButton({ clientId, onCredential, label = 'continue_with' }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cbRef = useRef(onCredential);
  cbRef.current = onCredential;

  useEffect(() => {
    let active = true;
    loadGsiScript()
      .then(() => {
        if (!active || !containerRef.current || !window.google?.accounts?.id) return;
        containerRef.current.innerHTML = '';
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (resp) => {
            if (resp.credential) cbRef.current(resp.credential);
          },
        });
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: 'filled_black',
          size: 'large',
          width: 320,
          text: label,
          shape: 'pill',
        });
      })
      .catch(() => {
        // Ignore load errors if offline
      });
    return () => {
      active = false;
    };
  }, [clientId, label]);

  return <div ref={containerRef} className="flex justify-center min-h-[44px]" />;
}
