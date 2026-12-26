'use client'; // Necessário no Next.js (App Router) devido ao uso de interações e do useRouter

import React from 'react';
import { useRouter } from 'next/navigation'; // Substitui o useNavigate do react-router-dom
import styles from './TermsPage.module.css';

const TermsPage: React.FC = () => {
  const router = useRouter(); // Instanciando o roteador do Next.js

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        
        {/* Botão de voltar padronizado com atributos de acessibilidade */}
        <div 
          className={styles.backButton} 
          onClick={() => router.back()} // router.back() substitui perfeitamente o navigate(-1)
          role="button"
          tabIndex={0}
        >
          <span>‹</span> Eikon.ai Terms of Service
        </div>

        <h1>Terms of Service</h1>
        
        <section>
          <p>
            This page describes the rules, guidelines, and responsibilities for using the Eikon.ai platform.
            By accessing or interacting with our services, you confirm that you have read, understood, and agree to fully comply with the terms set out below.
          </p>
        </section>

        <section>
          <h2>1. Acceptance of Terms</h2>
          <p>
            By accessing and using the Eikon.ai platform, you agree to comply with these Terms of Service.
            If you do not agree with any part of these terms, you must not use this service.
          </p>
        </section>

        <section>
          <h2>2. Use of the Service</h2>
          <p>
            Eikon.ai is a chat platform with Artificial Intelligence characters. You agree to use the service
            only for lawful purposes and in a way that does not violate third-party rights or restrict other parties'
            use and enjoyment of the service.
          </p>
          <ul>
            <li>You may not use the platform to send illegal, offensive, or harmful content;</li>
            <li>You may not attempt to gain unauthorized access to server systems;</li>
            <li>You may not copy, extract, or distribute generated content without proper authorization;</li>
            <li>You may not harass others, simulate abusive behavior, or harm other users.</li>
          </ul>
        </section>

        <section>
          <h2>3. AI-Generated Content</h2>
          <p>
            Character responses are generated automatically by Artificial Intelligence models.
            We understand that these responses may contain inaccuracies, AI hallucinations, errors, or may not fully reflect
            the opinions of real people or entities. You acknowledge and accept this when using the platform.
          </p>
        </section>

        <section>
          <h2>4. Data Processing and Storage</h2>
          <p>
            Every message you send in the chat environment is processed by Artificial Intelligence and stored
            in our secure relational database so your session can persist and your conversation history can continue.
          </p>
        </section>

        <section>
          <h2>5. Limitation of Liability</h2>
          <p>
            Eikon.ai will not be liable for any indirect, incidental, special, consequential, or
            punitive damages arising from use or inability to use the chat service, including inaccuracies originating from language-model responses.
          </p>
        </section>

        <section>
          <h2>6. Changes to the Terms</h2>
          <p>
            We reserve the right to modify these terms at any time. Significant changes to our legal framework will be communicated
            to users through notices on the platform. Continued use of the service after changes constitutes acceptance of the new terms.
          </p>
        </section>

        <footer className={styles.footer}>
          <p>Last updated: June 19, 2026</p>
          <p>© {new Date().getFullYear()} Eikon.ai — All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
};

export default TermsPage;