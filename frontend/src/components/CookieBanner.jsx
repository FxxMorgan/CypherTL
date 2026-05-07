import { useState, useEffect } from "react";

const COOKIE_KEY = "cypher_cookies_accepted";

function hasConsent() {
  return localStorage.getItem(COOKIE_KEY) != null;
}

function setConsent(value) {
  localStorage.setItem(COOKIE_KEY, value);
}

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!hasConsent()) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const handleAccept = () => {
    setConsent("all");
    setVisible(false);
  };

  const handleNecessary = () => {
    setConsent("necessary");
    setVisible(false);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[100] p-4 bg-[var(--pp-surface)] border-t border-[var(--pp-border)] shadow-[0_-8px_40px_rgba(0,0,0,0.15)]">
      <div className="mx-auto max-w-4xl flex flex-col sm:flex-row items-center gap-4">
        <p className="flex-1 text-sm text-[var(--pp-ink)] leading-relaxed">
          🍪 ¡Recién horneados! Aquí servimos Biscuits (cookies) para recordar tus preferencias, mejorar tu experiencia de lectura y analizar nuestro tráfico, no te preocupes, no engordan.
        </p>
        <div className="flex gap-2 flex-shrink-0">
          <button
            onClick={handleNecessary}
            className="px-4 py-2 text-sm font-semibold text-[var(--pp-muted)] hover:text-[var(--pp-ink)] transition"
          >
            Solo lo necesario
          </button>
          <button
            onClick={handleAccept}
            className="px-5 py-2 text-sm font-semibold text-white bg-[var(--pp-primary)] rounded-lg hover:opacity-90 transition shadow-md"
          >
            Aceptar mis Biscuits
          </button>
        </div>
      </div>
    </div>
  );
}