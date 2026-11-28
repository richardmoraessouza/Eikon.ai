"use client";

import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import { FiChevronDown, FiEdit2, FiGlobe, FiLock, FiPlus, FiTrash2, FiUserPlus } from 'react-icons/fi';
import Image from 'next/image';
import { useAuth } from '@/contexts/AuthContext/AuthContext';
import { useProfileCharacters } from '@/hooks/useCharacters/useProfileCharacters';
import { useGroupCharacter } from '@/hooks/useGroupCharacter/useGroupCharacter';
import { copyMidiaToGroup, uploadMidia } from '@/services/supabaseUpload';
import type { Character } from '@/types/characters/characters';
import type { CreateGroupPayload } from '@/types/groupCharacter/groupCharacter';
import ExistingCharacterPicker from '../ExistingCharacterPicker/ExistingCharacterPicker';
import PremiumModal from '@/components/navigation/PaymentModal/PaymentModal';
import styles from './CreateGroupChat.module.css';
import { useRouter } from 'next/navigation';

const MAX_CHARACTERS = 3;

const getCreateGroupErrorMessage = (error: unknown) => {
    if (typeof error === 'object' && error !== null && 'response' in error) {
        const response = (error as { response?: { data?: { message?: unknown } } }).response;
        if (typeof response?.data?.message === 'string') return response.data.message;
    }

    return error instanceof Error ? error.message : 'Não foi possível criar o grupo. Tente novamente.';
};

// Tracks the editable form fields for one character in the group.
type GroupCharacter = {
    id: number;
    name: string;
    description: string;
    bio: string;
    personality: string;
    backstory: string;
    rules: string;
    sourceCharacterPublicId?: string;
    profileImage?: string;
};

type GroupCharacterField = 'name' | 'description' | 'bio' | 'personality' | 'backstory' | 'rules';

const createEmptyCharacter = (id: number): GroupCharacter => ({
    id,
    name: '',
    description: '',
    bio: '',
    personality: '',
    backstory: '',
    rules: '',
});

function CreateGroup() {
    // Group metadata, image preview, and form submission feedback.
    const [groupName, setGroupName] = useState('');
    const [groupDescription, setGroupDescription] = useState('');
    const [groupFoto, setGroupFoto] = useState<File | null>(null);
    const [conversationStyle, setConversationStyle] = useState('Modo Direto');
    const [isGroupPrivate, setIsGroupPrivate] = useState(true);
    const [isExistingCharacterPickerOpen, setIsExistingCharacterPickerOpen] = useState(false);
    const [isPremiumModalOpen, setIsPremiumModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [submitSuccess, setSubmitSuccess] = useState('');
    const router = useRouter();

    const [previewFoto, setPreviewFoto] = useState<string | null>(null);
    const [characters, setCharacters] = useState<GroupCharacter[]>([
        createEmptyCharacter(1),
    ]);
    const [expandedCharacterId, setExpandedCharacterId] = useState<number | null>(1);
    const nextCharacterId = useRef(2);
    const { usuarioId } = useAuth();
    const { postGroupCharacter } = useGroupCharacter();
    const { characters: existingCharacters, loading: loadingExistingCharacters } = useProfileCharacters(
        'meus-personagens',
        usuarioId
    );

    // Release the temporary browser URL when the selected image changes or the form unmounts.
    useEffect(() => {
        return () => {
            if (previewFoto?.startsWith('blob:')) {
                URL.revokeObjectURL(previewFoto);
            }
        };
    }, [previewFoto]);

    // Validate the selected file and create a local preview before uploading it.
    const handleFotoUpload = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setSubmitError('Selecione um arquivo de imagem válido.');
            event.target.value = '';
            return;
        }

        if (previewFoto?.startsWith('blob:')) {
            URL.revokeObjectURL(previewFoto);
        }

        setGroupFoto(file);
        setPreviewFoto(URL.createObjectURL(file));
        setSubmitError('');
        event.target.value = '';
    };

    // Add an empty character row while respecting the maximum group size.
    const addCharacter = () => {
        if (characters.length >= MAX_CHARACTERS) {
            setIsPremiumModalOpen(true);
            return;
        }

        const id = nextCharacterId.current++;
        setCharacters((current) => [
            ...current,
            createEmptyCharacter(id),
        ]);
        setExpandedCharacterId(id);
    };

    // Add an existing profile character unless it is already in the group.
    const addExistingCharacter = (existingCharacter: Character) => {
        if (characters.length >= MAX_CHARACTERS) {
            setIsExistingCharacterPickerOpen(false);
            setIsPremiumModalOpen(true);
            return;
        }
        if (characters.some((character) =>
            (existingCharacter.public_id && character.sourceCharacterPublicId === existingCharacter.public_id)
        )) return;

        const id = nextCharacterId.current++;
        setCharacters((current) => [
            ...current,
            {
                id,
                name: existingCharacter.nome,
                description: existingCharacter.descricao?.trim() || '',
                bio: existingCharacter.bio?.trim() || '',
                personality: existingCharacter.personalidade?.trim() || '',
                backstory: existingCharacter.historia?.trim() || '',
                rules: existingCharacter.regras?.trim() || '',
                sourceCharacterPublicId: existingCharacter.public_id,
                profileImage: existingCharacter.fotoia,
            },
        ]);
        setExpandedCharacterId(id);
    };

    // Update a single character field without replacing the other form values.
    const updateCharacter = (id: number, field: GroupCharacterField, value: string) => {
        setCharacters((current) =>
            current.map((character) =>
                character.id === id ? { ...character, [field]: value } : character
            )
        );
    };

    // Remove a character row and close its editor if it was expanded.
    const removeCharacter = (id: number) => {
        setCharacters((current) =>
            current.length > 1 ? current.filter((character) => character.id !== id) : current
        );
        setExpandedCharacterId((current) => current === id ? null : current);
    };

    const openExistingCharacterPicker = () => {
        if (characters.length >= MAX_CHARACTERS) {
            setIsPremiumModalOpen(true);
            return;
        }
        setIsExistingCharacterPickerOpen(true);
    };

    // Validate the form, upload the optional group image, and create the group through the API.
    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSubmitError('');
        setSubmitSuccess('');

        if (!usuarioId) {
            setSubmitError('Entre na sua conta para criar um grupo.');
            return;
        }

        const charactersToAdd = characters.filter((character) => character.name.trim());

        if (!groupName.trim()) {
            setSubmitError('Informe um nome para o grupo.');
            return;
        }

        if (charactersToAdd.length === 0) {
            setSubmitError('Adicione pelo menos um Membro ao grupo.');
            return;
        }

        setIsSubmitting(true);
        try {
            const [uploadedImage, groupCharacters] = await Promise.all([
                groupFoto ? uploadMidia(groupFoto, 'grupo') : Promise.resolve(null),
                Promise.all(charactersToAdd.map(async (character) => ({
                    name: character.name.trim(),
                    description: character.description.trim() || undefined,
                    bio: character.bio.trim() || undefined,
                    personality: character.personality.trim() || undefined,
                    backstory: character.backstory.trim() || undefined,
                    rules: character.rules.trim() || undefined,
                    profile_image: character.sourceCharacterPublicId && character.profileImage
                        ? (await copyMidiaToGroup(character.profileImage)).publicUrl
                        : character.profileImage?.trim() || undefined,
                    source_character_public_id: character.sourceCharacterPublicId,
                }))),
            ]);
            const payload: CreateGroupPayload = {
                name_group: groupName.trim(),
                describe_group: groupDescription.trim() || undefined,
                style_group: conversationStyle,
                is_private: isGroupPrivate,
                create_user: usuarioId,
                personagens: groupCharacters,
            };
            const createdGroup = await postGroupCharacter({
                ...payload,
                image_url: uploadedImage?.publicUrl,
            });
            setSubmitSuccess(`O grupo "${createdGroup.name_group}" foi criado com sucesso.`);
            router.push(`/group/${createdGroup.id}`);
        } catch (error) {
            console.error('[CreateGroupChat] Erro ao criar grupo:', error);
            setSubmitError(getCreateGroupErrorMessage(error));
        } finally {
            setIsSubmitting(false);
        }
    };

    // The form is divided into group details, editable character cards, and submit actions.
    return (
        <main className={styles.criacaoGrupo}>
            <section className={styles.containerCriacaoGrupo}>
                <header className={styles.header}>
                    <div className={styles.avatarWrap}>
                        <img
                            src={previewFoto || '/image/semPerfil.jpg'}
                            alt="Pré-visualização da foto do grupo"
                            className={styles.avatarImage}
                        />
                        <input
                            id="picture-group"
                            type="file"
                            onChange={handleFotoUpload}
                            accept="image/*"
                            className={styles.hiddenInput}
                        />
                        <button
                            type="button"
                            className={styles.avatarButton}
                            onClick={() => document.getElementById('picture-group')?.click()}
                            aria-label="Alterar foto do grupo"
                        >
                            <FiEdit2 size={16} />
                        </button>
                    </div>
                    <h1>Criar Grupo</h1>
                </header>
                <form className={styles.form} onSubmit={handleSubmit}>
                    <div className={styles.formGroup}>
                        <label htmlFor="group-name">Nome</label>
                        <input id="group-name" type="text" maxLength={30} placeholder="Nome do grupo" value={groupName} onChange={(e) => setGroupName(e.target.value)} required />
                        <p className={styles.helperText}>{groupName.length}/30</p>
                    </div>
                    <div className={styles.formGroup}>
                        <label htmlFor="group-description">Descrição</label>
                        <input id="group-description" type="text" maxLength={100} placeholder="Descrição do grupo" value={groupDescription} onChange={(e) => setGroupDescription(e.target.value)} />
                        <p className={styles.helperText}>{groupDescription.length}/100</p>
                    </div>
                    <div className={styles.formGroup}>
                        <label htmlFor="group-conversation-style">Como o grupo conversa?</label>
                        <select
                            id="group-conversation-style"
                            name="conversation_style"
                            value={conversationStyle}
                            onChange={(event) => setConversationStyle(event.target.value)}
                        >
                            <option value="Modo Direto">Estilo Ágil (Casual/Direto)</option>
                            <option value="narrativo">Estilo Imersivo (Narrativo)</option>
                            <option value="robotico">Robótico (Lógico/Analítico)</option>
                            <option value="dinamico">Dinâmico (Híbrido)</option>
                            <option value="assistente">Assistente (Prestativo/Formal)</option>
                        </select>
                        <p className={styles.helperText}>Este estilo será aplicado a todos os personagens do grupo.</p>
                    </div>
                    <section className={styles.charactersSection} aria-labelledby="characters-title">
                        <div className={styles.charactersHeader}>
                            <div>
                                <h2 id="characters-title">Personagens</h2>
                                <p>Use descrições curtas para manter a conversa objetiva. Até {MAX_CHARACTERS} personagens no plano gratuito; mais vagas exigem Premium.</p>
                            </div>
                        </div>
                        <div className={styles.characterList}>
                            {characters.map((character, index) => (
                                <article className={styles.characterCard} key={character.id}>
                                    <div className={styles.characterCardHeader}>
                                        <button
                                            type="button"
                                            className={styles.characterToggle}
                                            id={`character-${character.id}-toggle`}
                                            aria-expanded={expandedCharacterId === character.id}
                                            onClick={() => setExpandedCharacterId((current) => current === character.id ? null : character.id)}
                                        >
                                            <Image
                                                className={styles.characterAvatar}
                                                src={character.profileImage || '/image/semPerfil.jpg'}
                                                alt={`Foto de ${character.name || 'membro'}`}
                                                width={42}
                                                height={42}
                                                unoptimized
                                            />
                                            <span className={styles.characterToggleContent}>
                                                <span>{character.name.trim() || `Membro`}</span>
                                                {character.description && (
                                                    <span className={styles.characterDescription}>
                                                        {character.description}
                                                    </span>
                                                )}
                                            </span>
                                            <FiChevronDown
                                                className={expandedCharacterId === character.id ? styles.chevronExpanded : styles.chevron}
                                                size={18}
                                            />
                                        </button>
                                        {characters.length > 1 && (
                                            <button
                                                type="button"
                                                className={styles.removeCharacterButton}
                                                onClick={() => removeCharacter(character.id)}
                                                aria-label={`Remover membro ${index + 1}`}
                                            >
                                                <FiTrash2 size={15} />
                                            </button>
                                        )}
                                    </div>
                                    {expandedCharacterId === character.id && (
                                        <div
                                            className={styles.characterFields}
                                            id={`character-${character.id}-fields`}
                                            role="region"
                                            aria-labelledby={`character-${character.id}-toggle`}
                                        >
                                            <div className={styles.formGroup}>
                                                <label htmlFor={`character-${character.id}-name`}>Nome</label>
                                                <input
                                                    id={`character-${character.id}-name`}
                                                    name={`characters[${index}][name]`}
                                                    type="text"
                                                    placeholder="Ex.: Luna"
                                                    value={character.name}
                                                    maxLength={30}
                                                    required
                                                    onChange={(event) => updateCharacter(character.id, 'name', event.target.value)}
                                                />
                                                <p className={styles.helperText}>{character.name.length}/30</p>
                                            </div>
                                            <div className={styles.formGroup}>
                                                <label htmlFor={`character-${character.id}-description`}>Descrição</label>
                                                <textarea
                                                    id={`character-${character.id}-description`}
                                                    name={`characters[${index}][description]`}
                                                    placeholder="Descreva o personagem em poucas palavras"
                                                    value={character.description}
                                                    maxLength={300}
                                                    rows={3}
                                                    onChange={(event) => updateCharacter(character.id, 'description', event.target.value)}
                                                />
                                                <p className={styles.helperText}>{character.description.length}/300</p>
                                            </div>
                                            <div className={styles.formGroup}>
                                                <label htmlFor={`character-${character.id}-bio`}>Bio</label>
                                                <textarea
                                                    id={`character-${character.id}-bio`}
                                                    name={`characters[${index}][bio]`}
                                                    placeholder="Conte um pouco sobre o personagem"
                                                    value={character.bio}
                                                    maxLength={500}
                                                    rows={3}
                                                    onChange={(event) => updateCharacter(character.id, 'bio', event.target.value)}
                                                />
                                                <p className={styles.helperText}>{character.bio.length}/500</p>
                                            </div>
                                            <div className={styles.formGroup}>
                                                <label htmlFor={`character-${character.id}-personality`}>Personalidade</label>
                                                <textarea
                                                    id={`character-${character.id}-personality`}
                                                    name={`characters[${index}][personality]`}
                                                    placeholder="Descreva a personalidade e o jeito de agir"
                                                    value={character.personality}
                                                    maxLength={500}
                                                    rows={3}
                                                    onChange={(event) => updateCharacter(character.id, 'personality', event.target.value)}
                                                />
                                                <p className={styles.helperText}>{character.personality.length}/500</p>
                                            </div>
                                            <div className={styles.formGroup}>
                                                <label htmlFor={`character-${character.id}-backstory`}>História / Backstory</label>
                                                <textarea
                                                    id={`character-${character.id}-backstory`}
                                                    name={`characters[${index}][backstory]`}
                                                    placeholder="Conte a história e o passado do personagem"
                                                    value={character.backstory}
                                                    maxLength={1000}
                                                    rows={3}
                                                    onChange={(event) => updateCharacter(character.id, 'backstory', event.target.value)}
                                                />
                                                <p className={styles.helperText}>{character.backstory.length}/1000</p>
                                            </div>
                                            <div className={styles.formGroup}>
                                                <label htmlFor={`character-${character.id}-rules`}>Regras</label>
                                                <textarea
                                                    id={`character-${character.id}-rules`}
                                                    name={`characters[${index}][rules]`}
                                                    placeholder="Defina regras específicas para interpretar o personagem"
                                                    value={character.rules}
                                                    maxLength={500}
                                                    rows={3}
                                                    onChange={(event) => updateCharacter(character.id, 'rules', event.target.value)}
                                                />
                                                <p className={styles.helperText}>{character.rules.length}/500</p>
                                            </div>
                                        </div>
                                    )}
                                </article>
                            ))}
                        </div>
                    </section>
                    {submitError && <p className={styles.submitError} role="alert">{submitError}</p>}
                    {submitSuccess && <p className={styles.submitSuccess} role="status">{submitSuccess}</p>}
                    <div className={styles.actions}>
                        <div className={styles.groupOptions}>
                            <button
                                type="button"
                                className={styles.privacyToggle}
                                aria-pressed={isGroupPrivate}
                                onClick={() => setIsGroupPrivate((isPrivate) => !isPrivate)}
                            >
                                {isGroupPrivate ? <FiLock size={16} /> : <FiGlobe size={16} />}
                                <span>
                                    <strong>{isGroupPrivate ? 'Privado' : 'Público'}</strong>
                                </span>
                            </button>
                            <button
                                type="button"
                                className={styles.addCharacterButton}
                                onClick={addCharacter}
                            >
                                <FiPlus size={16} />
                                Novo Membro
                            </button>
                            <button
                                type="button"
                                className={styles.addCharacterButton}
                                onClick={openExistingCharacterPicker}
                            >
                                <FiUserPlus size={16} />
                                Adicionar existente
                            </button>
                        </div>
                        <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
                            {isSubmitting ? 'Criando...' : 'Criar Grupo'}
                        </button>
                    </div>
                </form>
            </section>
            <ExistingCharacterPicker
                isOpen={isExistingCharacterPickerOpen}
                characters={existingCharacters}
                loading={loadingExistingCharacters}
                atCapacity={characters.length >= MAX_CHARACTERS}
                onClose={() => setIsExistingCharacterPickerOpen(false)}
                onAddCharacter={addExistingCharacter}
                isCharacterAdded={(existingCharacter) => characters.some((character) =>
                    (existingCharacter.public_id && character.sourceCharacterPublicId === existingCharacter.public_id)
                )}
            />
            {isPremiumModalOpen && (
                <PremiumModal onClose={() => setIsPremiumModalOpen(false)} />
            )}
        </main>
    )
}

export default CreateGroup
