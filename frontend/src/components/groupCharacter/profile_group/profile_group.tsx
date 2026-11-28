"use client";

import { type KeyboardEvent as ReactKeyboardEvent, useCallback, useEffect, useRef, useState } from 'react';
import { FiArrowLeft, FiInfo, FiLock, FiUsers, FiX } from 'react-icons/fi';
import Image from 'next/image';
import { ChatInput } from '@/components/chats/ChatInput/ChatInput';
import { ChatMessage } from '@/components/chats/ChatMessage/ChatMessage';
import { ChatMessageSkeleton } from '@/components/chats/ChatMessage/ChatMessageSkeleton/ChatMessageSkeleton';
import { useGroupCharacter } from '@/hooks/useGroupCharacter/useGroupCharacter';
import { getGroupChatMessagesService, sendGroupChatMessageService, } from '@/services/groupCharacter/groupCharacterService';
import { searchCharacterById } from '@/services/characters/characters';
import { getMiniProfileService } from '@/services/users/userService';
import { useMenu } from '@/contexts/MenuContext/MenuContext';
import { useAuth } from '@/contexts/AuthContext/AuthContext';
import type { ChatMessage as ChatMessageType } from '@/types/chat/chat';
import type { GroupCharacter, GroupChat, GroupChatMessage } from '@/types/groupCharacter/groupCharacter';
import styles from './profile_group.module.css';

type ProfileGroupProps = {
    groupId: string | number;
};

// Format the database timestamp for the group details panel.
const formatCreatedAt = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? 'Data indisponível'
        : date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
};

// Prefer a readable API error message and use the provided fallback for unknown failures.
const getErrorMessage = (error: unknown, fallback: string) => {
    if (typeof error === 'object' && error !== null && 'response' in error) {
        const response = (error as { response?: { data?: { message?: string } } }).response;
        if (response?.data?.message) return response.data.message;
    }
    return error instanceof Error ? error.message : fallback;
};

// Owns the group chat view, its messages, and the WhatsApp-style group information panel.
function ProfileGroupContent({ groupId }: ProfileGroupProps) {
    const { getGroupCharacter } = useGroupCharacter();
    const { menuOpen } = useMenu();
    const { usuario: authenticatedUserName, usuarioId, username, fotoPerfil } = useAuth();
    const [group, setGroup] = useState<GroupChat | null>(null);
    const [sourceCharacterPhotos, setSourceCharacterPhotos] = useState<Record<string, string>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [selectedCharacter, setSelectedCharacter] = useState<GroupCharacter | null>(null);
    const [groupCreator, setGroupCreator] = useState<{
        userId: number;
        name: string;
        photo?: string | null;
    } | null>(null);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessageType[]>([]);
    const [message, setMessage] = useState('');
    const [isLoadingMessages, setIsLoadingMessages] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const [messageError, setMessageError] = useState('');
    const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
    const [isDescriptionOverflowing, setIsDescriptionOverflowing] = useState(false);
    const messageListRef = useRef<HTMLElement | null>(null);
    const descriptionRef = useRef<HTMLParagraphElement | null>(null);
    const requestedSourcePhotosRef = useRef(new Set<string>());

    // Adapt group-message records to the shared message component's data shape.
    const toChatMessage = useCallback((entry: GroupChatMessage): ChatMessageType => ({
        id: entry.id,
        sender: entry.role,
        text: entry.content,
        pinned: false,
        isError: false,
        authorName: entry.sender_name || undefined,
    }), []);

    // Load group metadata for the header and information panel.
    useEffect(() => {
        let isCurrent = true;

        getGroupCharacter(groupId)
            .then((result) => {
                if (isCurrent) setGroup(result);
            })
            .catch((error: unknown) => {
                if (!isCurrent) return;
                console.error('[ProfileGroup] Erro ao carregar o grupo:', error);
                setLoadError(getErrorMessage(error, 'Não foi possível carregar os dados do grupo.'));
            })
            .finally(() => {
                if (isCurrent) setIsLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, [getGroupCharacter, groupId]);

    useEffect(() => {
        let isCurrent = true;
        const charactersWithoutPhoto = (group?.personagens ?? []).filter((character) => {
            const sourceId = character.source_character_public_id;
            if (!sourceId || character.profile_image?.trim()) return false;
            if (requestedSourcePhotosRef.current.has(sourceId)) return false;
            requestedSourcePhotosRef.current.add(sourceId);
            return true;
        });

        if (charactersWithoutPhoto.length === 0) return;

        void Promise.all(
            charactersWithoutPhoto.map(async (character) => {
                const sourceId = character.source_character_public_id!;
                try {
                    const sourceCharacter = await searchCharacterById(sourceId);
                    return { sourceId, photo: sourceCharacter.fotoia };
                } catch (error) {
                    console.error(`[ProfileGroup] Erro ao carregar a foto do personagem ${sourceId}:`, error);
                    return { sourceId, photo: undefined };
                }
            })
        ).then((results) => {
            if (!isCurrent) return;
            setSourceCharacterPhotos((current) => ({
                ...current,
                ...Object.fromEntries(
                    results
                        .filter((result): result is { sourceId: string; photo: string } => Boolean(result.photo))
                        .map(({ sourceId, photo }) => [sourceId, photo])
                ),
            }));
        });

        return () => {
            isCurrent = false;
        };
    }, [group?.personagens]);

    useEffect(() => {
        if (!group?.create_user || group.create_user === usuarioId) return;

        let isCurrent = true;
        getMiniProfileService(group.create_user)
            .then((creator) => {
                if (isCurrent) {
                    setGroupCreator({
                        userId: group.create_user,
                        name: creator.nome || creator.username || 'Usuário do grupo',
                        photo: creator.foto,
                    });
                }
            })
            .catch((error: unknown) => {
                console.error('[ProfileGroup] Erro ao carregar o criador do grupo:', error);
                if (isCurrent) setGroupCreator({ userId: group.create_user, name: 'Usuário do grupo', photo: null });
            });

        return () => {
            isCurrent = false;
        };
    }, [group?.create_user, usuarioId]);

    // Load this group's own history; group messages never use the solo-character chat endpoint.
    useEffect(() => {
        let isCurrent = true;

        getGroupChatMessagesService(groupId)
            .then((result) => {
                if (isCurrent) setMessages(result.map(toChatMessage));
            })
            .catch((error: unknown) => {
                if (!isCurrent) return;
                console.error('[ProfileGroup] Erro ao carregar mensagens:', error);
                setMessageError('Não foi possível carregar as mensagens do grupo.');
            })
            .finally(() => {
                if (isCurrent) setIsLoadingMessages(false);
            });

        return () => {
            isCurrent = false;
        };
    }, [groupId, toChatMessage]);

    // Keep the newest message visible after history loads or a reply is added.
    useEffect(() => {
        messageListRef.current?.scrollTo({
            top: messageListRef.current.scrollHeight,
            behavior: 'smooth',
        });
    }, [messages.length, isLoadingMessages]);

    // Escape returns from a member profile without closing the group information panel.
    useEffect(() => {
        if (!isProfileOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && selectedCharacter) setSelectedCharacter(null);
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isProfileOpen, selectedCharacter]);

    useEffect(() => {
        if (!isProfileOpen || selectedCharacter || !group?.describe_group?.trim()) {
            return;
        }

        const description = descriptionRef.current;
        if (!description) return;

        const detectOverflow = () => {
            setIsDescriptionOverflowing(description.scrollHeight > description.clientHeight);
        };

        const animationFrame = window.requestAnimationFrame(detectOverflow);
        const resizeObserver = new ResizeObserver(detectOverflow);
        resizeObserver.observe(description);

        return () => {
            window.cancelAnimationFrame(animationFrame);
            resizeObserver.disconnect();
        };
    }, [group?.describe_group, isProfileOpen, selectedCharacter]);

    // Send one user message and append the group characters' generated replies.
    const handleSendMessage = async () => {
        const trimmedMessage = message.trim();
        if (!trimmedMessage || isSending) return;

        setIsSending(true);
        setMessageError('');
        try {
            const result = await sendGroupChatMessageService(groupId, trimmedMessage);
            setMessages((current) => [
                ...current,
                toChatMessage(result.userMessage),
                ...result.replies.map(toChatMessage),
            ]);
            setMessage('');
        } catch (error) {
            console.error('[ProfileGroup] Erro ao enviar mensagem:', error);
            setMessageError(getErrorMessage(error, 'Não foi possível enviar a mensagem. Tente novamente.'));
        } finally {
            setIsSending(false);
        }
    };

    // Send on Enter while preserving Shift+Enter as an input editing gesture.
    const handleInputKeyPress = (event: ReactKeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            void handleSendMessage();
        }
    };

    const loadedGroupCreator = groupCreator?.userId === group?.create_user ? groupCreator : null;
    const isCurrentUserCreator = group?.create_user === usuarioId && usuarioId !== null;
    const groupCreatorName = isCurrentUserCreator
        ? authenticatedUserName || username || loadedGroupCreator?.name || ''
        : loadedGroupCreator?.name ?? '';
    const groupCreatorPhoto = isCurrentUserCreator
        ? fotoPerfil || loadedGroupCreator?.photo
        : loadedGroupCreator?.photo;
    const getCharacterPhoto = (character: GroupCharacter | undefined) =>
        character?.profile_image?.trim() ||
        sourceCharacterPhotos[character?.source_character_public_id ?? ''] ||
        '/image/semPerfil.jpg';

    // Render the group header, conversation area, shared message input, and group details panel.
    return (
        <div
            className={`${styles.page} ${isProfileOpen ? styles.profileOpen : ''}`}
            data-chat-type="group"
        >
            <header className={`${styles.topBar} ${menuOpen ? styles.menuOpen : ''}`}>
                <button
                    type="button"
                    className={styles.groupButton}
                    onClick={() => {
                        setIsDescriptionExpanded(false);
                        setSelectedCharacter(null);
                        setIsProfileOpen(true);
                    }}
                    aria-label="Abrir informações do grupo"
                    aria-expanded={isProfileOpen}
                    disabled={!group}
                >
                    <Image
                        className={styles.avatar}
                        src={group?.image_url || '/image/group_without_a_photo.png'}
                        alt=""
                        width={40}
                        height={40}
                        unoptimized
                    />
                    <span className={styles.groupHeading}>
                        <span className={styles.groupName}>
                            {isLoading ? 'Carregando grupo...' : group?.name_group || 'Grupo'}
                        </span>
                        <span className={styles.groupSubtitle}>
                            Clique para ver os dados do grupo
                        </span>
                    </span>
                    <FiInfo className={styles.headerInfoIcon} aria-hidden="true" />
                </button>
            </header>

            <main className={`${styles.content} ${menuOpen ? styles.menuOpen : ''} ${isProfileOpen ? styles.profileOpen : ''}`}>
                {isLoading ? (
                    null
                ) : loadError ? (
                    <div className={styles.stateCard} role="alert">{loadError}</div>
                ) : group ? (
                    <>
                        <section className={styles.messageList} aria-label="Conversa do grupo" ref={messageListRef}>
                            {isLoadingMessages ? (
                                <div className={styles.loadingMessages} role="status" aria-label="Carregando mensagens">
                                    {Array.from({ length: 5 }).map((_, index) => (
                                        <ChatMessageSkeleton
                                            key={index}
                                            isUser={index % 3 === 0}
                                            bubbleWidth={50 + (index % 3) * 15}
                                        />
                                    ))}
                                </div>
                            ) : messageError && messages.length === 0 ? (
                                <div className={styles.emptyState} role="alert">{messageError}</div>
                            ) : messages.length === 0 ? (
                                <div className={styles.emptyState}>
                                    <Image
                                        className={styles.emptyAvatar}
                                        src={group.image_url || '/image/group_without_a_photo.png'}
                                        alt=""
                                        width={104}
                                        height={104}
                                        unoptimized
                                    />
                                    <h1>{group.name_group}</h1>
                                    <p>
                                        {group.describe_group?.trim() ||
                                            'Este é o início da conversa. Envie uma mensagem para conversar com os membros do grupo.'}
                                    </p>
                                    <button
                                        type="button"
                                        className={styles.detailsButton}
                                        onClick={() => {
                                            setIsDescriptionExpanded(false);
                                            setSelectedCharacter(null);
                                            setIsProfileOpen(true);
                                        }}
                                    >
                                        <FiUsers aria-hidden="true" />
                                        Ver dados do grupo
                                    </button>
                                </div>
                            ) : (
                                messages.map((msg) => {
                                    const messageCharacter = group.personagens.find(
                                        (character) =>
                                            character.name.trim().toLocaleLowerCase() ===
                                            msg.authorName?.trim().toLocaleLowerCase()
                                    );
                                    return (
                                        <ChatMessage
                                            key={msg.id}
                                            msg={msg}
                                            characterName={messageCharacter?.name || group.name_group}
                                            characterPhoto={getCharacterPhoto(messageCharacter)}
                                            onReply={() => undefined}
                                            onDelete={() => undefined}
                                            onPin={() => undefined}
                                            enableActions={false}
                                        />
                                    );
                                })
                            )}
                        </section>

                        {messageError && messages.length > 0 && (
                            <p className={styles.messageError} role="alert">{messageError}</p>
                        )}

                        <ChatInput
                            message={message}
                            characterName={group.name_group}
                            menuOpen={menuOpen}
                            perfilAberto={isProfileOpen}
                            groupChat
                            isLoading={isSending}
                            replyTo={null}
                            placeholder={` Digite uma mensagem`}
                            onChange={setMessage}
                            onSend={() => void handleSendMessage()}
                            onKeyPress={handleInputKeyPress}
                            onCancelReply={() => undefined}
                        />
                    </>
                ) : null}
            </main>

            {isProfileOpen && group && (
                <>
                    <div className={styles.backdrop} aria-hidden="true" />
                    <aside
                        className={styles.profilePanel}
                        aria-label={selectedCharacter ? `Perfil de ${selectedCharacter.name}` : 'Dados do grupo'}
                        aria-modal="true"
                        role="dialog"
                    >
                        <div className={styles.panelTopBar}>
                            {selectedCharacter ? (
                                <button
                                    type="button"
                                    className={styles.closeButton}
                                    onClick={() => setSelectedCharacter(null)}
                                    aria-label="Voltar para dados do grupo"
                                >
                                    <FiArrowLeft size={20} />
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className={styles.closeButton}
                                    onClick={() => {
                                        setIsDescriptionExpanded(false);
                                        setIsProfileOpen(false);
                                    }}
                                    aria-label="Fechar"
                                >
                                    <FiX size={20} />
                                </button>
                            )}
                            <h2>{selectedCharacter?.name || 'Dados do grupo'}</h2>
                            {selectedCharacter && (
                                <button
                                    type="button"
                                    className={styles.closeButton}
                                    onClick={() => {
                                        setSelectedCharacter(null);
                                        setIsProfileOpen(false);
                                    }}
                                    aria-label="Fechar perfil do personagem"
                                >
                                    <FiX size={20} />
                                </button>
                            )}
                        </div>

                        <div className={styles.panelContent}>
                            {selectedCharacter ? (
                                <>
                                    <section className={styles.groupSummary}>
                                        <Image
                                            className={styles.profileAvatar}
                                            src={getCharacterPhoto(selectedCharacter)}
                                            alt={`Foto de ${selectedCharacter.name}`}
                                            width={112}
                                            height={112}
                                            unoptimized
                                        />
                                        <h3>{selectedCharacter.name}</h3>
                                    </section>
                                    <section className={styles.infoSection}>
                                        <dl className={styles.groupFacts}>
                                            {[
                                                { label: 'Bio', value: selectedCharacter.bio },
                                                { label: 'Descrição', value: selectedCharacter.description },
                                                { label: 'Personalidade', value: selectedCharacter.personality },
                                                { label: 'História / Backstory', value: selectedCharacter.backstory },
                                                { label: 'Regras', value: selectedCharacter.rules },
                                            ]
                                                .filter((detail) => detail.value?.trim())
                                                .map((detail) => (
                                                    <div key={detail.label}>
                                                        <dt>{detail.label}</dt>
                                                        <dd className={styles.characterFactValue}>{detail.value}</dd>
                                                    </div>
                                                ))}
                                        </dl>
                                        {!selectedCharacter.bio?.trim() &&
                                            !selectedCharacter.description?.trim() &&
                                            !selectedCharacter.personality?.trim() &&
                                            !selectedCharacter.backstory?.trim() &&
                                            !selectedCharacter.rules?.trim() && (
                                                <p>Este personagem ainda não tem detalhes cadastrados.</p>
                                            )}
                                    </section>
                                </>
                            ) : (
                                <>
                                    <section className={styles.groupSummary}>
                                        <Image
                                            className={styles.profileAvatar}
                                            src={group.image_url || '/image/group_without_a_photo.png'}
                                            alt={`Foto do grupo ${group.name_group}`}
                                            width={112}
                                            height={112}
                                            unoptimized
                                        />
                                        <h3>{group.name_group}</h3>
                                        <p className={styles.memberCount}>
                                            Grupo · membros: {(group.personagens?.length ?? 0) + 1}
                                        </p>

                                        <div className={styles.groupDescription}>
                                            <p
                                                ref={descriptionRef}
                                                className={
                                                    isDescriptionExpanded
                                                        ? styles.descriptionExpanded
                                                        : styles.descriptionClamped
                                                }
                                            >
                                                {group.describe_group?.trim() || 'Não tem descrição'}
                                            </p>
                                            {group.describe_group?.trim() && isDescriptionOverflowing && (
                                                <button
                                                    type="button"
                                                    className={styles.descriptionToggle}
                                                    aria-expanded={isDescriptionExpanded}
                                                    onClick={() => setIsDescriptionExpanded((expanded) => !expanded)}
                                                >
                                                    {isDescriptionExpanded ? 'Ver menos' : 'Ver mais'}
                                                </button>
                                            )}
                                        </div>
                                    </section>

                                    <section className={styles.infoSection}>
                                        <h3>Membros · {(group.personagens?.length ?? 0) + 1}</h3>
                                        <ul className={styles.characterList}>
                                            <li className={styles.characterItem} key="group-creator">
                                                <Image
                                                    className={styles.characterAvatarImage}
                                                    src={groupCreatorPhoto || '/image/semPerfil.jpg'}
                                                    alt=""
                                                    width={42}
                                                    height={42}
                                                    unoptimized
                                                />
                                                <span className={styles.characterDetails}>
                                                    <strong>Você</strong>
                                                </span>
                                            </li>
                                            {(group.personagens ?? []).map((character, index) => (
                                                <li key={`${character.name}-${index}`}>
                                                    <button
                                                        type="button"
                                                        className={`${styles.characterItem} ${styles.characterSelectButton}`}
                                                        onClick={() => setSelectedCharacter(character)}
                                                        aria-haspopup="dialog"
                                                        aria-label={`Ver perfil de ${character.name}`}
                                                    >
                                                        <Image
                                                            className={styles.characterAvatarImage}
                                                            src={getCharacterPhoto(character)}
                                                            alt=""
                                                            width={42}
                                                            height={42}
                                                            unoptimized
                                                        />
                                                        <span className={styles.characterDetails}>
                                                            <strong>{character.name}</strong>
                                                        </span>
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    </section>

                                    <section className={styles.infoSection}>
                                        <h3>Informações</h3>
                                        <dl className={styles.groupFacts}>
                                            <div>
                                                <dt><FiLock aria-hidden="true" /> Privacidade</dt>
                                                <dd>{group.is_private ? 'Privado' : 'Público'}</dd>
                                            </div>
                                            {group.style_group && (
                                                <div>
                                                    <dt>Estilo da conversa</dt>
                                                    <dd>{group.style_group}</dd>
                                                </div>
                                            )}
                                            {group.create_time_group && (
                                                <div>
                                                    <dt>Criado em</dt>
                                                    <dd>{formatCreatedAt(group.create_time_group)}</dd>
                                                </div>
                                            )}
                                            {!!group.tags_group?.length && (
                                                <div>
                                                    <dt>Tags</dt>
                                                    <dd>{group.tags_group.join(', ')}</dd>
                                                </div>
                                            )}
                                        </dl>
                                    </section>
                                </>
                            )}
                        </div>
                    </aside>
                </>
            )}
        </div>
    );
}

export default function ProfileGroup({ groupId }: ProfileGroupProps) {
    // Remount on group changes so history and panel state cannot leak between group IDs.
    return <ProfileGroupContent key={String(groupId)} groupId={groupId} />;
}
