"use client";

import React, { useState, useEffect } from 'react';
import {
  getCookieConsent,
  setCookieConsent,
  onCookieConsentChanged,
} from '../../../services/cookieConsent/cookieConsentService';
import type { CookieConsent, CookieConsentState } from '../../../types/cookies/cookies';
import styles from './CookieBanner.module.css';

interface CookieBannerProps {
  autoShow?: boolean;
  position?: 'bottom' | 'top';
}

const CookieBanner: React.FC<CookieBannerProps> = ({ autoShow = true, position = 'bottom' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [consent, setConsent] = useState<CookieConsent>({
    analytics: false,
    marketing: false,
    preferences: false,
    essential: true,
  });

  useEffect(() => {
    const current = getCookieConsent();
    if (autoShow && !current.isLoaded) {
      setIsVisible(true);
    }
    setConsent({
      analytics: current.analytics,
      marketing: current.marketing,
      preferences: current.preferences,
      essential: true,
    });
  }, [autoShow]);

  useEffect(() => {
    const unsubscribe = onCookieConsentChanged((updatedConsent: CookieConsentState) => {
      setConsent({
        analytics: updatedConsent.analytics,
        marketing: updatedConsent.marketing,
        preferences: updatedConsent.preferences,
        essential: true,
      });
    });
    return () => unsubscribe();
  }, []);

  const handleAcceptAll = () => {
    setCookieConsent({ analytics: true, marketing: true, preferences: true, essential: true });
    setIsVisible(false);
  };

  const handleRejectAll = () => {
    setCookieConsent({ analytics: false, marketing: false, preferences: false, essential: true });
    setIsVisible(false);
  };

  const handleSavePreferences = () => {
    setCookieConsent(consent);
    setIsVisible(false);
    setShowDetails(false);
  };

  const handleToggle = (key: keyof CookieConsent) => {
    if (key === 'essential') return;
    setConsent((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Se não estiver visível, retorna null
  if (!isVisible) return null;

  return (
    <div className={`${styles.cookieBanner} ${styles[position]}`} role="dialog" aria-label="Cookie consent dialog">
      <div className={styles.container}>
        <div className={styles.header}>
          <h2>Cookie Preferences</h2>
          <button
            className={styles.closeButton}
            onClick={() => {
              setIsVisible(false);
              setShowDetails(false);
            }}
            aria-label="Close cookie banner"
          >
            ✕
          </button>
        </div>

        {!showDetails ? (
          <div className={styles.basicView}>
            <p className={styles.description}>
              We use cookies to improve your experience. Some are essential for the
              website to function, while others help us understand how you use it.
            </p>

            <div className={styles.buttonGroup}>
              <button className={styles.buttonReject} onClick={handleRejectAll}>
                Reject All
              </button>
              <button className={styles.buttonDetails} onClick={() => setShowDetails(true)}>
                View Details
              </button>
              <button className={styles.buttonAccept} onClick={handleAcceptAll}>
                Accept All
              </button>
            </div>
          </div>
        ) : (
          <div className={styles.detailedView}>
            <div className={styles.cookieList}>
              {/* Essenciais */}
              <div className={styles.cookieItem}>
                <div className={styles.cookieHeader}>
                  <label className={styles.cookieLabel}>
                    <input type="checkbox" checked={true} disabled aria-label="Essential cookies" />
                    <span className={styles.cookieName}>Essential</span>
                    <span className={styles.cookieBadge}>Required</span>
                  </label>
                </div>
                <p className={styles.cookieDescription}>
                  Necessary for basic website operation, security, and authentication. They cannot be disabled.
                </p>
              </div>

              {/* Analytics */}
              <div className={styles.cookieItem}>
                <div className={styles.cookieHeader}>
                  <label className={styles.cookieLabel}>
                    <input
                      type="checkbox"
                      checked={consent.analytics}
                      onChange={() => handleToggle('analytics')}
                      aria-label="Analytics cookies"
                    />
                    <span className={styles.cookieName}>Analytics</span>
                    <span className={styles.cookieBadge}>Optional</span>
                  </label>
                </div>
                <p className={styles.cookieDescription}>
                  Helps us understand how you use the site anonymously and in aggregate.
                </p>
              </div>

              {/* Marketing */}
              <div className={styles.cookieItem}>
                <div className={styles.cookieHeader}>
                  <label className={styles.cookieLabel}>
                    <input
                      type="checkbox"
                      checked={consent.marketing}
                      onChange={() => handleToggle('marketing')}
                      aria-label="Marketing cookies"
                    />
                    <span className={styles.cookieName}>Marketing</span>
                    <span className={styles.cookieBadge}>Optional</span>
                  </label>
                </div>
                <p className={styles.cookieDescription}>
                  Used to track the relevance of interactions and ads.
                </p>
              </div>

              {/* Preferências */}
              <div className={styles.cookieItem}>
                <div className={styles.cookieHeader}>
                  <label className={styles.cookieLabel}>
                    <input
                      type="checkbox"
                      checked={consent.preferences}
                      onChange={() => handleToggle('preferences')}
                      aria-label="Preference cookies"
                    />
                    <span className={styles.cookieName}>Preferences</span>
                    <span className={styles.cookieBadge}>Optional</span>
                  </label>
                </div>
                <p className={styles.cookieDescription}>
                  Remember your custom preferences (such as theme and language) for future sessions.
                </p>
              </div>
            </div>

            <div className={styles.detailsButtonGroup}>
              <button className={styles.buttonReject} onClick={handleRejectAll}>
                Reject All
              </button>
              <button className={styles.buttonSave} onClick={handleSavePreferences}>
                Save Preferences
              </button>
              <button className={styles.buttonAccept} onClick={handleAcceptAll}>
                Accept All
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CookieBanner;
export { CookieBanner };