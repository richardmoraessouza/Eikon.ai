'use client'; // Necessário no Next.js (App Router) para gerenciar estados de formulários e rotas

import React, { useState } from 'react';
import { useRouter } from 'next/navigation'; // Substitui o useNavigate do react-router-dom
import styles from './Feedback.module.css';

const Feedback: React.FC = () => {
  const router = useRouter(); // Instanciando o roteador do Next.js
  const [formData, setFormData] = useState({ category: 'sugestao', message: '' });
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Integração com sua API futuramente aqui
    console.log('Feedback enviado:', formData);
    setSent(true);
  };

  return (
    <div className={styles.pageContainer}>
      {/* Botão de Voltar */}
      <button 
        onClick={() => router.back()} // router.back() substitui o navigate(-1)
        className={styles.backButton}
        type="button"
      >
        ← Back
      </button>

      <header className={styles.header}>
        <h1>Feedback & Suggestions</h1>
        <p>Your feedback helps shape the future of Eikon.ai.</p>
      </header>

      {sent ? (
        <div className={styles.successCard}>
          <h3>Thank you! 🚀</h3>
          <p>Your message was received successfully. We review every suggestion from our community.</p>
          <div className={styles.successActions}>
            <button 
              type="button"
              onClick={() => { setSent(false); setFormData({ category: 'sugestao', message: '' }); }}
              className={styles.secondaryButton}
            >
              Send another feedback
            </button>
            <button 
              type="button" 
              onClick={() => router.push('/explorar')} // router.push() substitui o navigate('/rota')
              className={styles.primaryButton}
            >
              Back to Explore
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formGroup}>
            <label htmlFor="category">Feedback Type</label>
            <select
              id="category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            >
              <option value="sugestao">Feature Suggestion</option>
              <option value="bug">Report a Problem/Bug</option>
              <option value="elogio">Praise</option>
              <option value="outro">Other</option>
            </select>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="message">Your Message</label>
            <textarea
              id="message"
              required
              rows={6}
              placeholder="Describe in detail what you would like to see or what happened..."
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            />
          </div>

          <button type="submit" className={styles.submitButton}>
            Submit Feedback
          </button>
        </form>
      )}
    </div>
  );
};

export default Feedback;