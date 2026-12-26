'use client'; // Necessário no Next.js (App Router) devido ao uso de useState e eventos de clique

import React, { useState } from 'react';
import { useRouter } from 'next/navigation'; // Substitui o useNavigate do react-router-dom
import styles from './HelpCenter.module.css';

interface FAQItem {
  question: string;
  answer: string;
}

const HelpCenter: React.FC = () => {
  const router = useRouter(); // Instanciando o roteador do Next.js
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const faqs: FAQItem[] = [
    {
      question: 'How do I create a character on Eikon.ai?',
      answer: 'To create a character, click "Create Character" in the menu or footer, then define the name, personality, opening greeting, and base context so the AI behaves as expected.'
    },
    {
      question: 'Are my conversations private?',
      answer: 'Yes. Your interactions are strictly linked to your account. We process the data to keep your message history active while respecting our privacy guidelines.'
    },
    {
      question: 'Why did the AI generate an incorrect or unusual response?',
      answer: 'Responses are automated and based on large-scale generative language models. They may contain inconsistencies or historical/factual inaccuracies.'
    }
  ];

  return (
    <div className={styles.pageContainer}>
      {/* Botão de Voltar */}
      <button 
        onClick={() => router.back()} // router.back() substitui perfeitamente o navigate(-1)
        className={styles.backButton}
        type="button" // Adicionado explicitamente como boa prática
      >
        ← Back
      </button>

      <header className={styles.header}>
        <h1>Help Center</h1>
        <p>How can we help you today?</p>
      </header>

      <section className={styles.faqSection}>
        <h2>Frequently Asked Questions</h2>
        <div className={styles.accordion}>
          {faqs.map((faq, index) => (
            <div key={index} className={styles.faqItem}>
              <button 
                type="button"
                className={styles.questionButton}
                onClick={() => setActiveIndex(activeIndex === index ? null : index)}
                aria-expanded={activeIndex === index} // Boa prática de acessibilidade para leitores de tela
              >
                {faq.question}
                <span>{activeIndex === index ? '−' : '+'}</span>
              </button>
              {activeIndex === index && (
                <div className={styles.answerContent}>
                  <p>{faq.answer}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default HelpCenter;