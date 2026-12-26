'use client'; // Necessário no Next.js (App Router) devido ao uso do hook useRouter e eventos de clique

import React from 'react';
import { useRouter } from 'next/navigation'; // Substitui o useNavigate do react-router-dom
import styles from './SafetyPage.module.css';

const SafetyPage: React.FC = () => {
  const router = useRouter(); // Instanciando o roteador do Next.js

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        {/* Botão de voltar padronizado com o título da página */}
        <div 
          className={styles.backButton} 
          onClick={() => router.back()} // router.back() substitui perfeitamente o navigate(-1)
          role="button"
          tabIndex={0}
        >
          <span>‹</span> Eikon.ai Safety Guidelines
        </div>

        <h1>Safety Guidelines</h1>
        
        <section>
          <h2>1. Account Security</h2>
          <p>To keep your account protected from unauthorized access:</p>
          <ul>
            <li>Use a strong, unique password that isn't reused on other sites;</li>
            <li>Never share your credentials with anyone, including Eikon.ai team members;</li>
            <li>Log out of your account when using public or shared computers;</li>
            <li>Notify us immediately if you notice any suspicious behavior or access.</li>
          </ul>
        </section>

        <section>
          <h2>2. Sensitive Data</h2>
          <p>
            Never share the following private information in the chat environment with AI characters:
          </p>
          <ul>
            <li>Password, encryption keys, or security tokens;</li>
            <li>Credit-card numbers, bank details, or financial information;</li>
            <li>Personal identification documents (Social Security number, driver's license, passport);</li>
            <li>Sensitive health data or medical records;</li>
            <li>Exact home addresses or personal contact numbers.</li>
          </ul>
        </section>

        <section>
          <h2>3. Appropriate Content</h2>
          <p>
            Eikon.ai aims to maintain a healthy, creative ecosystem for every user. Avoid sending or prompting:
          </p>
          <ul>
            <li>Sexually explicit, pornographic, or obscene content;</li>
            <li>Violent, self-harm, or gore images or descriptions;</li>
            <li>Hate speech, harassment, abuse, or any discriminatory material;</li>
            <li>Direct threats, bullying, or stalking of individuals;</li>
            <li>Actions that promote, facilitate, or instruct illegal activities.</li>
          </ul>
        </section>

        <section>
          <h2>4. Third-Party Privacy</h2>
          <p>
            Respect the integrity and privacy of other people on the platform:
          </p>
          <ul>
            <li>Don't expose other people's personal data or records without prior, explicit consent;</li>
            <li>Don't use reverse engineering or automated scripts to extract protected content;</li>
            <li>Respect community interactions and intellectual property.</li>
          </ul>
        </section>

        <section>
          <h2>5. Protection Against Phishing</h2>
          <p>
            Avoid scams and identity theft by paying attention to official channels:
          </p>
          <ul>
            <li>Make sure you're accessing Eikon.ai's official domain in your address bar;</li>
            <li>Check that the active SSL/HTTPS certificate is present (the browser's lock icon);</li>
            <li>Remember that the Eikon.ai team will never ask for your secret password by email or support chat.</li>
          </ul>
        </section>

        <section>
          <h2>6. Device Integrity</h2>
          <p>
            Protect the hardware and software you use to browse:
          </p>
          <ul>
            <li>Keep your web browser and operating system updated with the latest security patches;</li>
            <li>Avoid downloading extensions or suspicious files from unverified sources;</li>
            <li>Use secure network connections and avoid transferring sensitive data over open public Wi-Fi networks.</li>
          </ul>
        </section>

        <section>
          <h2>7. Vulnerability Reports</h2>
          <p>
            If you're a developer or security enthusiast who discovers a flaw in the system:
          </p>
          <ul>
            <li>Don't disclose the vulnerability publicly before we have fixed it;</li>
            <li>Send a detailed report with reproduction steps through our contact channels;</li>
            <li>We'll work together under a responsible-disclosure policy to apply fixes as soon as possible.</li>
          </ul>
        </section>

        {/* Rodapé e última atualização unificados embaixo */}
        <footer className={styles.footer}>
          <p className={styles.lastUpdated}>Last updated: June 19, 2026</p>
          <p>© {new Date().getFullYear()} Eikon.ai — All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
};

export default SafetyPage;