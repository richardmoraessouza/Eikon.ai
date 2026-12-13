import React from 'react';
import Link from 'next/link'; // Roteador otimizado do Next.js
import styles from './Footer.module.css';

interface FooterLink {
  label: string;
  href: string;
  external?: boolean;
}

interface FooterSection {
  title: string;
  links: FooterLink[];
}

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  const sections: FooterSection[] = [
    {
      title: 'Platform',
      links: [
        { label: 'Explore Characters', href: '/' },
        { label: 'Create Character', href: '/create_character' },
      ],
    },
    {
      title: 'Safety & Legal',
      links: [
        { label: 'Terms of Service', href: '/terms' },
        { label: 'Privacy Policy', href: '/privacy' },
        { label: 'Safety Guidelines', href: '/safety' },
      ],
    },
    {
      title: 'About',
      links: [
        { label: 'About Eikon.ai', href: '/about' },
        { label: 'Help Center', href: '/help' },
        { label: 'Feedback', href: '/feedback' },
      ],
    },
  ];

  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        {/* Seções de Links */}
        <div className={styles.linksWrapper}>
          {sections.map((section) => (
            <div key={section.title} className={styles.section}>
              <h3 className={styles.sectionTitle}>{section.title}</h3>
              <ul className={styles.linksList}>
                {section.links.map((link) => (
                  <li key={link.label}>
                    {link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.link}
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link href={link.href} className={styles.link}>
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Footer Bottom */}
        <div className={styles.bottom}>
          <div className={styles.copyright}>
            <p>
              © {currentYear} <strong>Eikon.ai</strong>. All rights reserved.
            </p>
          </div>
          <div className={styles.socialLinks}>
            <a
              href="https://twitter.com"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.socialLink}
              title="Twitter"
            >
              <span>𝕏</span>
            </a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.socialLink}
              title="GitHub"
            >
              <span>⚙️</span>
            </a>
            <a
              href="https://discord.com"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.socialLink}
              title="Discord"
            >
              <span>💬</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;