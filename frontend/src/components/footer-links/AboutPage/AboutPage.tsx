'use client'; // Necessário para usar o hook useRouter() e eventos de clique (onClick)

import React from 'react';
import { useRouter } from 'next/navigation'; // Substitui o useNavigate do react-router-dom
import styles from './AboutPage.module.css';

const AboutPage: React.FC = () => {
  const router = useRouter(); // Instanciando o roteador do Next.js

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        {/* Botão de voltar perfeitamente padronizado */}
        <div 
          className={styles.backButton} 
          onClick={() => router.back()} // router.back() equivale ao navigate(-1)
          role="button"
          tabIndex={0}
        >
          <span>‹</span> About Eikon.ai
        </div>

        <h1>About Eikon.ai</h1>
        
        <section>
          <h2>What is Eikon.ai?</h2>
          <p>
            Eikon.ai is an innovative chat platform that lets you talk with characters created and powered by
            Artificial Intelligence. Our mission is to provide a safe, creative, and fun space where users can
            explore different personalities, stories, and perspectives through intelligent interactions.
          </p>
        </section>

        <section>
          <h2>Our Vision</h2>
          <p>
            We imagine a future where AI technology can create meaningful connections and provide personalized experiences.
            Eikon.ai is the first step in that journey, offering a platform where creativity meets technology.
          </p>
        </section>

        <section>
          <h2>How It Works</h2>
          <p>
            Eikon.ai works through advanced Artificial Intelligence models that:
          </p>
          <ul>
            <li>Process your messages in real time;</li>
            <li>Generate responses based on the character's personality and context;</li>
            <li>Maintain coherence and immersion during long conversations;</li>
            <li>Respect safety limits and appropriate-content guidelines.</li>
          </ul>
        </section>

        <section>
          <h2>Privacy and Security</h2>
          <p>
            We take your privacy and security very seriously. All data is:
          </p>
          <ul>
            <li>Stored using strict encryption and protection protocols against unauthorized access;</li>
            <li>Protected in transit through secure SSL/HTTPS connections;</li>
            <li>Never sold or shared with third parties without explicit consent;</li>
            <li>Subject to our Privacy Policy and strict legal compliance.</li>
          </ul>
        </section>

        <section>
          <h2>Community and Creation</h2>
          <p>
            Eikon.ai is shaped by creators. On our platform, you can:
          </p>
          <ul>
            <li>Create new custom characters with specific guidelines;</li>
            <li>Share your creations and interact with the community's public catalog;</li>
            <li>Explore fictional scenarios, productivity assistants, and RPG tools.</li>
          </ul>
        </section>

        <section>
          <h2>Core Values</h2>
          <p>
            We guide the development of the ecosystem around the following pillars:
          </p>
          <ul>
            <li><strong>Transparency:</strong> Complete clarity about data processing and generative-model limitations;</li>
            <li><strong>User Control:</strong> Full autonomy to manage your history and account preferences;</li>
            <li><strong>Continuous Security:</strong> Regular audits to strengthen infrastructure and mitigate digital vulnerabilities;</li>
            <li><strong>Encouraging Expression:</strong> Supporting creative originality within ethical and safe boundaries.</li>
          </ul>
        </section>

        {/* Última atualização e Rodapé juntos lá embaixo */}
        <footer className={styles.footer}>
          <p className={styles.lastUpdated}>Last updated: June 19, 2026</p>
          <p>© {new Date().getFullYear()} Eikon.ai — All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
};

export default AboutPage;