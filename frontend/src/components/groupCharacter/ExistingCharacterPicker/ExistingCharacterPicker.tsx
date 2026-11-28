"use client";

import { useEffect } from 'react';
import { FiX } from 'react-icons/fi';
import Image from 'next/image';
import type { Character } from '@/types/characters/characters';
import styles from './ExistingCharacterPicker.module.css';

type ExistingCharacterPickerProps = {
    isOpen: boolean;
    characters: Character[];
    loading: boolean;
    atCapacity: boolean;
    onClose: () => void;
    onAddCharacter: (character: Character) => void;
    isCharacterAdded: (character: Character) => boolean;
};

// Modal for selecting a profile character while preventing duplicates and over-capacity groups.
function ExistingCharacterPicker({
    isOpen,
    characters,
    loading,
    atCapacity,
    onClose,
    onAddCharacter,
    isCharacterAdded,
}: ExistingCharacterPickerProps) {
    // Allow keyboard users to dismiss the character picker with Escape.
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    // Show loading, empty, and selectable-character states inside the same dialog.
    return (
        <div
            className={styles.overlay}
            onClick={onClose}
        >
            <section
                className={styles.picker}
                role="dialog"
                aria-modal="true"
                aria-labelledby="character-picker-title"
                onClick={(event) => event.stopPropagation()}
            >
                <div className={styles.header}>
                    <div>
                        <h2 id="character-picker-title">Adicionar personagem existente</h2>
                        <p>Os dados cadastrados serão copiados para o grupo e você poderá ajustá-los antes de criar.</p>
                    </div>
                    <button
                        type="button"
                        className={styles.closeButton}
                        onClick={onClose}
                        aria-label="Fechar seleção de personagens"
                    >
                        <FiX size={20} />
                    </button>
                </div>
                {loading ? (
                    <p className={styles.message}>Carregando seus personagens...</p>
                ) : characters.length === 0 ? (
                    <p className={styles.message}>Você ainda não criou nenhum personagem.</p>
                ) : (
                    <div className={styles.characterList}>
                        {characters.map((character) => {
                            const alreadyAdded = isCharacterAdded(character);

                            return (
                                <article className={styles.character} key={character.public_id || character.id}>
                                    <Image
                                        className={styles.characterAvatar}
                                        src={character.fotoia || '/image/semPerfil.jpg'}
                                        alt={`Foto de ${character.nome}`}
                                        width={44}
                                        height={44}
                                        unoptimized
                                    />
                                    <div className={styles.characterDetails}>
                                        <h3>{character.nome}</h3>
                                        <p>{character.bio?.trim() || character.descricao?.trim() || 'Sem descrição cadastrada.'}</p>
                                    </div>
                                    <button
                                        type="button"
                                        className={styles.addButton}
                                        onClick={() => onAddCharacter(character)}
                                        disabled={alreadyAdded || atCapacity}
                                    >
                                        {alreadyAdded ? 'Adicionado' : 'Adicionar'}
                                    </button>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}

export default ExistingCharacterPicker;
