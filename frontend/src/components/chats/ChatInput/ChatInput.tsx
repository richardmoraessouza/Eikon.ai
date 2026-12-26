"use client"; // Necessário por conta dos eventos de input (onChange, onKeyDown) e interações de botões

import React, { useEffect, useRef, useState } from 'react';
import { FiSend, FiX, FiImage } from 'react-icons/fi';
import type { ReplyQuote } from '../../../types/chat/chat';
import { uploadMidia } from '../../../services/supabaseUpload';
import styles from './ChatInput.module.css';

interface ChatInputProps {
  message: string;
  isLoading: boolean;
  characterName: string;
  replyTo: ReplyQuote | null;
  menuOpen: boolean;
  perfilAberto: boolean;
  groupChat?: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
  onKeyPress: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onCancelReply: () => void;
  placeholder?: string;
}

export function ChatInput({
  message,
  characterName,
  isLoading,
  replyTo,
  menuOpen,
  perfilAberto,
  groupChat = false,
  onChange,
  onSend,
  onKeyPress,
  onCancelReply,
  placeholder,
}: ChatInputProps) {
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wasLoadingRef = useRef(false);

  useEffect(() => {
    if (wasLoadingRef.current && !isLoading) {
      inputRef.current?.focus();
    }
    wasLoadingRef.current = isLoading;
  }, [isLoading]);

  return (
    <div
      className={`fixed ${styles.containerMensagem} ${!menuOpen ? styles.menuFechado : ''} ${perfilAberto ? styles.perfilAberto : ''} ${groupChat ? styles.groupChat : ''}`}
      style={{ flexDirection: 'column', alignItems: 'stretch' }}
    >
      {replyTo && (
        <div className={styles.quotePreviewInput}>
          <div className={styles.quotePreviewInputContent}>
            <span className={styles.quotePreviewInputLabel}>
              {replyTo.sender === 'user'
                ? 'You'
                : (replyTo.authorName || characterName)}
            </span>
            <span className={styles.quotePreviewInputText}>
              {replyTo.text}
            </span>
          </div>
          <button className={styles.quotePreviewInputClose} onClick={onCancelReply}>
            <FiX size={15} />
          </button>
        </div>
      )}

      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <input
          ref={inputRef}
          className={styles.mensagem}
          type="text"
          value={message}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyPress}
          placeholder={replyTo ? 'Respondendo...' : (placeholder ?? `Fale com ${characterName}...`)}
          disabled={isLoading}
        />
        <button 
          onClick={onSend} 
          disabled={isLoading || !message.trim()} 
          title="Enviar (Enter)" 
          className={styles.sendButton}
        >
          <FiSend size={20} />
        </button>
      </div>
      {uploadStatus && <div className={styles.uploadStatus}>{uploadStatus}</div>}
    </div>
  );
}