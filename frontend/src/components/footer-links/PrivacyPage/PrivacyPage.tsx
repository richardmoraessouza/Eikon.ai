'use client'; // Necessário no Next.js (App Router) para o uso de interações e do useRouter

import React from 'react';
import { useRouter } from 'next/navigation'; // Substitui o useNavigate do react-router-dom
import styles from './PrivacyPage.module.css';

const PrivacyPage: React.FC = () => {
  const router = useRouter(); // Instanciando o roteador do Next.js

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        {/* Botão de voltar igual ao do TermsPage */}
        <div 
          className={styles.backButton} 
          onClick={() => router.back()} // router.back() substitui perfeitamente o navigate(-1)
          role="button"
          tabIndex={0}
        >
          <span>‹</span> Eikon.ai Privacy Policy
        </div>

        <h1>Privacy Policy</h1>
        
        <section>
          <h2>1. Introduction</h2>
          <p>
            Our users' privacy is extremely important. This Privacy Policy explains in detail how we collect,
            process, and protect your identifying and activity information when you interact with the Eikon.ai platform.
          </p>
        </section>

        <section>
          <h2>2. Data Collection</h2>
          <p>We collect and process the following types of data strictly for the platform's operation:</p>
          <ul>
            <li><strong>Account Data:</strong> Name, email address, and encrypted authentication tokens/passwords;</li>
            <li><strong>Session Data:</strong> Essential validation and security-privacy identifiers and cookies;</li>
            <li><strong>Chat Data:</strong> Conversation histories and messages processed by our language systems;</li>
            <li><strong>Navigation Data:</strong> Analytics records of interactions, pages visited, and system response times;</li>
            <li><strong>Device Data:</strong> IP addresses mapped for security auditing, browser type, and operating-system data.</li>
          </ul>
        </section>

        <section>
          <h2>3. Data Use</h2>
          <p>Your data is used exclusively to:</p>
          <ul>
            <li>Provide, maintain, and improve the platform's processing features;</li>
            <li>Ensure the integrity and protection of active accounts and sessions against unauthorized access;</li>
            <li>Efficiently process message requests sent to our AI models;</li>
            <li>Analyze general system performance logs;</li>
            <li>Communicate critical updates or changes to our legal guidelines.</li>
          </ul>
        </section>

        <section>
          <h2>4. Cookies and Local Identifiers</h2>
          <p>
            We use identifiers divided into two clear categories: <strong>essential</strong> (native mechanisms strictly necessary to keep you authenticated and protect requests against cross-site attacks) and <strong>analytics</strong> (optional and anonymous navigation data). You can review and adjust these permissions at any time through your browser preferences.
          </p>
        </section>

        <section>
          <h2>5. Information Sharing</h2>
          <p>
            Eikon.ai follows a strict policy of not selling data. Your personal data is not transferred to third parties, except under the following restricted conditions:
          </p>
          <ul>
            <li>Technical infrastructure providers (database and server hosting) operating under strict confidentiality contracts;</li>
            <li>Strict compliance with legal obligations or requests issued by competent authorities;</li>
            <li>Explicit security-audit cases to protect the platform's physical or digital integrity.</li>
          </ul>
        </section>

        <section>
          <h2>6. Security Infrastructure</h2>
          <p>
            We implement continuous cybersecurity protections. All connections use TLS/HTTPS transport encryption, secure session storage through HTTP-only cookies (preventing interception by third-party malicious scripts), and validated CSRF-prevention strategies.
          </p>
        </section>

        <section>
          <h2>7. Data Retention Period</h2>
          <p>
            Conversation sessions and account-linked data remain stored only while your registration is active on the platform. If you request permanent account closure, your personal data and associated history will be completely purged from our database within 30 days.
          </p>
        </section>

        <section>
          <h2>8. User Rights</h2>
          <p>We guarantee full control over your data, including the right to:</p>
          <ul>
            <li>Confirm and view whether your personal data is being processed;</li>
            <li>Correct records that may be outdated or incomplete;</li>
            <li>Request permanent and complete deletion of your identifying information;</li>
            <li>Withdraw previously granted consent with immediate effect.</li>
          </ul>
        </section>

        {/* Última atualização e Rodapé juntos lá embaixo igual ao Terms */}
        <footer className={styles.footer}>
          <p className={styles.lastUpdated}>Last updated: June 19, 2026</p>
          <p>© {new Date().getFullYear()} Eikon.ai — All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
};

export default PrivacyPage;