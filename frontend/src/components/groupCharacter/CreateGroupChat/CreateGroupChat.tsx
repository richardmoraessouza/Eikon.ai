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
import ExistingCharacterPicker from './ExistingCharacterPicker/ExistingCharacterPicker';
import PremiumModal from '@/components/payments/PaymentModal/PaymentModal';
import styles from './CreateGroupChat.module.css';
import { useRouter, useSearchParams } from 'next/navigation';

const MAX_CHARACTERS = 3;

const getCreateGroupErrorMessage = (error: unknown) => {
    if (typeof error === 'object' && error !== null && 'response' in error) {
        const response = (error as { response?: { data?: { message?: unknown } } }).response;
        if (typeof response?.data?.message === 'string') return response.data.message;
    }

    return error instanceof Error ? error.message : 'Could not create the group. Try again.';
};

// Tracks the editable form fields for one character in the group.
type GroupCharacter = {
    id: number;
    name: string;
    gender: string;
    description: string;
    bio: string;
    personality: string;
    backstory: string;
    rules: string;
    sourceCharacterPublicId?: string;
    profileImage?: string;
    profileImageFile?: File;
    profileImagePreview?: string;
    profileImageIsGroupCopy?: boolean;
};

type GroupCharacterField = 'name' | 'gender' | 'description' | 'bio' | 'personality' | 'backstory' | 'rules';

const createEmptyCharacter = (id: number): GroupCharacter => ({
    id,
    name: '',
    gender: '',
    description: '',
    bio: '',
    personality: '',
    backstory: '',
    rules: '',
});

function CreateGroupForm({ editGroupId }: { editGroupId: string | null }) {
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
    const [loadedGroupId, setLoadedGroupId] = useState<string | null>(null);
    const [groupImageUrl, setGroupImageUrl] = useState<string | undefined>();
    const [groupTags, setGroupTags] = useState<string[]>([]);
    const router = useRouter();

    const [previewFoto, setPreviewFoto] = useState<string | null>(null);
    const [characters, setCharacters] = useState<GroupCharacter[]>([
        createEmptyCharacter(1),
    ]);
    const [expandedCharacterId, setExpandedCharacterId] = useState<number | null>(1);
    const nextCharacterId = useRef(2);
    const { usuarioId, estaLogado, loading: authLoading } = useAuth();
    const { postGroupCharacter, getGroupCharacter, updateGroupCharacter } = useGroupCharacter();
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

    useEffect(() => {
        if (!authLoading && (!estaLogado || !usuarioId)) {
            router.replace('/login');
        }
    }, [authLoading, estaLogado, usuarioId, router]);

    useEffect(() => {
        if (!editGroupId || authLoading || !usuarioId) return;

        let isCurrentRequest = true;
        getGroupCharacter(editGroupId)
            .then((group) => {
                if (!isCurrentRequest) return;
                if (Number(group.create_user) !== Number(usuarioId)) {
                    setSubmitError('You do not have permission to edit this group.');
                    return;
                }

                setGroupName(group.name_group);
                setGroupDescription(group.describe_group ?? '');
                setConversationStyle(group.style_group ?? 'Modo Direto');
                setIsGroupPrivate(group.is_private);
                setPreviewFoto(group.image_url ?? null);
                setGroupImageUrl(group.image_url ?? undefined);
                setGroupTags(group.tags_group ?? []);
                const loadedCharacters = group.personagens.map((character, index) => ({
                    id: index + 1,
                    name: character.name,
                    gender: character.gender ?? '',
                    description: character.description ?? '',
                    bio: character.bio ?? '',
                    personality: character.personality ?? '',
                    backstory: character.backstory ?? '',
                    rules: character.rules ?? '',
                    sourceCharacterPublicId: character.source_character_public_id,
                    profileImage: character.profile_image ?? undefined,
                    profileImageIsGroupCopy: true,
                }));
                setCharacters(loadedCharacters.length ? loadedCharacters : [createEmptyCharacter(1)]);
                nextCharacterId.current = loadedCharacters.length + 1;
                setExpandedCharacterId(loadedCharacters[0]?.id ?? 1);
                setLoadedGroupId(editGroupId);
            })
            .catch((error: unknown) => {
                if (!isCurrentRequest) return;
                console.error('[CreateGroupChat] Erro ao carregar grupo para edição:', error);
                setSubmitError(getCreateGroupErrorMessage(error));
            });
        return () => {
            isCurrentRequest = false;
        };
    }, [authLoading, editGroupId, getGroupCharacter, usuarioId]);

    // Validate the selected file and create a local preview before uploading it.
    const handleFotoUpload = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setSubmitError('Select a valid image file.');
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

    const handleCharacterFotoUpload = (
        characterId: number,
        event: ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setSubmitError('Select a valid image file.');
            event.target.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            setCharacters((current) =>
                current.map((character) =>
                    character.id === characterId
                        ? {
                            ...character,
                            profileImageFile: file,
                            profileImagePreview: typeof reader.result === 'string'
                                ? reader.result
                                : undefined,
                        }
                        : character
                )
            );
        };
        reader.readAsDataURL(file);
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
                gender: existingCharacter.genero?.trim() || '',
                description: existingCharacter.descricao?.trim() || '',
                bio: existingCharacter.bio?.trim() || '',
                personality: existingCharacter.personalidade?.trim() || '',
                backstory: existingCharacter.historia?.trim() || '',
                rules: existingCharacter.regras?.trim() || '',
                sourceCharacterPublicId: existingCharacter.public_id,
                profileImage: existingCharacter.fotoia,
                profileImageIsGroupCopy: false,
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

    // Validate the form, upload optional media, and create or update the group through the API.
    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSubmitError('');
        setSubmitSuccess('');

        if (!estaLogado || !usuarioId) {
            router.replace('/login');
            return;
        }
        if (editGroupId && !groupLoaded) {
            setSubmitError('Unable to load the group for editing.');
            return;
        }

        const charactersToAdd = characters.filter((character) => character.name.trim());

        if (!groupName.trim()) {
            setSubmitError('Enter a name for the group.');
            return;
        }

        if (charactersToAdd.length === 0) {
            setSubmitError('Add at least one member to the group.');
            return;
        }

        setIsSubmitting(true);
        try {
            const [uploadedImage, groupCharacters] = await Promise.all([
                groupFoto ? uploadMidia(groupFoto, 'grupo') : Promise.resolve(null),
                Promise.all(charactersToAdd.map(async (character) => ({
                    name: character.name.trim(),
                    gender: character.gender.trim() || undefined,
                    description: character.description.trim() || undefined,
                    bio: character.bio.trim() || undefined,
                    personality: character.personality.trim() || undefined,
                    backstory: character.backstory.trim() || undefined,
                    rules: character.rules.trim() || undefined,
                    profile_image: character.profileImageFile
                        ? (await uploadMidia(character.profileImageFile, 'grupo')).publicUrl
                        : character.sourceCharacterPublicId && character.profileImage
                            ? character.profileImageIsGroupCopy
                                ? character.profileImage
                                : (await copyMidiaToGroup(character.profileImage)).publicUrl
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
                tags_group: groupTags,
                personagens: groupCharacters,
            };
            const groupPayload: CreateGroupPayload = {
                ...payload,
                image_url: uploadedImage?.publicUrl ?? groupImageUrl,
            };
            const savedGroup = editGroupId
                ? await updateGroupCharacter(editGroupId, groupPayload)
                : await postGroupCharacter(groupPayload);
            setSubmitSuccess(
                editGroupId
                    ? `The group "${savedGroup.name_group}" was updated successfully.`
                    : `The group "${savedGroup.name_group}" was created successfully.`
            );
            router.push(`/group/${savedGroup.public_id}`);
        } catch (error) {
            console.error('[CreateGroupChat] Erro ao criar grupo:', error);
            setSubmitError(getCreateGroupErrorMessage(error));
        } finally {
            setIsSubmitting(false);
        }
    };

    const groupLoaded = Boolean(editGroupId && loadedGroupId === editGroupId);
    const loadingGroup = Boolean(editGroupId && !groupLoaded && !submitError && !authLoading && usuarioId);

    if (authLoading || !estaLogado || !usuarioId) {
        return <main className={styles.criacaoGrupo} role="status">Redirecting to sign in...</main>;
    }

    if (loadingGroup) {
        return <main className={styles.criacaoGrupo} role="status">Loading group...</main>;
    }

    // The form is divided into group details, editable character cards, and submit actions.
    return (
        <main className={styles.criacaoGrupo}>
            <section className={styles.containerCriacaoGrupo}>
                <header className={styles.header}>
                    <div className={styles.avatarWrap}>
                        <img
                            src={previewFoto || '/image/group_without_a_photo.jpg'}
                            alt="Group photo preview"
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
                            aria-label="Change group photo"
                        >
                            <FiEdit2 size={16} />
                        </button>
                    </div>
                    <h1>{editGroupId ? 'Edit Group' : 'Create Group'}</h1>
                </header>
                <form className={styles.form} onSubmit={handleSubmit}>
                    <div className={styles.formGroup}>
                        <label htmlFor="group-name">Name</label>
                        <input id="group-name" type="text" maxLength={30} placeholder="Group name" value={groupName} onChange={(e) => setGroupName(e.target.value)} required />
                        <p className={styles.helperText}>{groupName.length}/30</p>
                    </div>
                    <div className={styles.formGroup}>
                        <label htmlFor="group-description">Description</label>
                        <input id="group-description" type="text" maxLength={500} placeholder="Group description" value={groupDescription} onChange={(e) => setGroupDescription(e.target.value)} />
                        <p className={styles.helperText}>{groupDescription.length}/500</p>
                    </div>
                    <div className={styles.formGroup}>
                        <label htmlFor="group-conversation-style">How does the group speak?</label>
                        <select
                            id="group-conversation-style"
                            name="conversation_style"
                            value={conversationStyle}
                            onChange={(event) => setConversationStyle(event.target.value)}
                        >
                            <option value="Modo Direto">Direct / Casual</option>
                            <option value="narrativo">Immersive / Narrative</option>
                            <option value="robotico">Robotic / Logical</option>
                            <option value="dinamico">Dynamic / Hybrid</option>
                            <option value="assistente">Assistant / Formal</option>
                        </select>
                        <p className={styles.helperText}>This style will be applied to every character in the group.</p>
                    </div>
                    <section className={styles.charactersSection} aria-labelledby="characters-title">
                        <div className={styles.charactersHeader}>
                            <div>
                                <h2 id="characters-title">Characters</h2>
                                <p>Use short descriptions to keep the conversation focused. Up to {MAX_CHARACTERS} characters on the free plan; more require Premium.</p>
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
                                                src={character.profileImagePreview || character.profileImage || '/image/semPerfil.jpg'}
                                                alt={`Photo of ${character.name || 'member'}`}
                                                width={42}
                                                height={42}
                                                unoptimized
                                            />
                                            <span className={styles.characterToggleContent}>
                                                <span>{character.name.trim() || `Member`}</span>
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
                                                aria-label={`Remove member ${index + 1}`}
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
                                            <div className={`${styles.formGroup} ${styles.characterPhotoGroup}`}>
                                                <label htmlFor={`character-${character.id}-photo`}>Profile photo</label>
                                                <div className={styles.characterPhotoRow}>
                                                    <Image
                                                        className={styles.characterPhotoPreview}
                                                        src={character.profileImagePreview || character.profileImage || '/image/semPerfil.jpg'}
                                                        alt={`Profile photo of ${character.name || 'member'}`}
                                                        width={72}
                                                        height={72}
                                                        unoptimized
                                                    />
                                                    <input
                                                        id={`character-${character.id}-photo`}
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={(event) => handleCharacterFotoUpload(character.id, event)}
                                                        className={styles.hiddenInput}
                                                    />
                                                    <button
                                                        type="button"
                                                        className={styles.characterPhotoButton}
                                                        onClick={() => document.getElementById(`character-${character.id}-photo`)?.click()}
                                                    >
                                                        <FiEdit2 size={15} />
                                                        Change photo
                                                    </button>
                                                </div>
                                            </div>
                                            <div className={styles.formGroup}>
                                                <label htmlFor={`character-${character.id}-name`}>Name</label>
                                                <input
                                                    id={`character-${character.id}-name`}
                                                    name={`characters[${index}][name]`}
                                                    type="text"
                                                    placeholder="Example: Luna"
                                                    value={character.name}
                                                    maxLength={30}
                                                    required
                                                    onChange={(event) => updateCharacter(character.id, 'name', event.target.value)}
                                                />
                                                <p className={styles.helperText}>{character.name.length}/30</p>
                                            </div>
                                            <div className={styles.formGroup}>
                                                <label htmlFor={`character-${character.id}-gender`}>Gender</label>
                                                <input
                                                    id={`character-${character.id}-gender`}
                                                    name={`characters[${index}][gender]`}
                                                    type="text"
                                                    placeholder="Character's gender"
                                                    value={character.gender}
                                                    maxLength={50}
                                                    onChange={(event) => updateCharacter(character.id, 'gender', event.target.value)}
                                                />
                                                <p className={styles.helperText}>{character.gender.length}/50</p>
                                            </div>
                                            <div className={styles.formGroup}>
                                                <label htmlFor={`character-${character.id}-description`}>Description</label>
                                                <textarea
                                                    id={`character-${character.id}-description`}
                                                    name={`characters[${index}][description]`}
                                                    placeholder="Describe the character in a few words"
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
                                                    placeholder="Tell us a little about the character"
                                                    value={character.bio}
                                                    maxLength={500}
                                                    rows={3}
                                                    onChange={(event) => updateCharacter(character.id, 'bio', event.target.value)}
                                                />
                                                <p className={styles.helperText}>{character.bio.length}/500</p>
                                            </div>
                                            <div className={styles.formGroup}>
                                                <label htmlFor={`character-${character.id}-personality`}>Personality</label>
                                                <textarea
                                                    id={`character-${character.id}-personality`}
                                                    name={`characters[${index}][personality]`}
                                                    placeholder="Describe the personality and behavior"
                                                    value={character.personality}
                                                    maxLength={500}
                                                    rows={3}
                                                    onChange={(event) => updateCharacter(character.id, 'personality', event.target.value)}
                                                />
                                                <p className={styles.helperText}>{character.personality.length}/500</p>
                                            </div>
                                            <div className={styles.formGroup}>
                                                <label htmlFor={`character-${character.id}-backstory`}>Story / Backstory</label>
                                                <textarea
                                                    id={`character-${character.id}-backstory`}
                                                    name={`characters[${index}][backstory]`}
                                                    placeholder="Tell the character's story and past"
                                                    value={character.backstory}
                                                    maxLength={1000}
                                                    rows={3}
                                                    onChange={(event) => updateCharacter(character.id, 'backstory', event.target.value)}
                                                />
                                                <p className={styles.helperText}>{character.backstory.length}/1000</p>
                                            </div>
                                            <div className={styles.formGroup}>
                                                <label htmlFor={`character-${character.id}-rules`}>Rules</label>
                                                <textarea
                                                    id={`character-${character.id}-rules`}
                                                    name={`characters[${index}][rules]`}
                                                    placeholder="Set specific rules for role-playing the character"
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
                                    <strong>{isGroupPrivate ? 'Private' : 'Public'}</strong>
                                </span>
                            </button>
                            <button
                                type="button"
                                className={styles.addCharacterButton}
                                onClick={addCharacter}
                            >
                                <FiPlus size={16} />
                                New Member
                            </button>
                            <button
                                type="button"
                                className={styles.addCharacterButton}
                                onClick={openExistingCharacterPicker}
                            >
                                <FiUserPlus size={16} />
                                Add Existing
                            </button>
                        </div>
                        <button type="submit" className={styles.submitButton} disabled={isSubmitting || (Boolean(editGroupId) && !groupLoaded)}>
                            {isSubmitting ? 'Saving...' : editGroupId ? 'Save Changes' : 'Create Group'}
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

function CreateGroup() {
    const searchParams = useSearchParams();
    const editGroupId = searchParams.get('edit');

    return <CreateGroupForm key={editGroupId ?? 'create'} editGroupId={editGroupId} />;
}

export default CreateGroup
