"use client";

import { type RefObject, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import { FiArrowLeft, FiLock, FiMessageCircle, FiShare2, FiX } from 'react-icons/fi';
import { BsPin } from 'react-icons/bs';
import type { ChatMessage } from '@/types/chat/chat';
import type { GroupCharacter, GroupChat } from '@/types/groupCharacter/groupCharacter';
import styles from '../profile_group.module.css';
import { formatCreatedAt } from '../utils/profile_group.utils';

type ProfileGroupInfoPanelProps = {
    group: GroupChat;
    selectedCharacter: GroupCharacter | null;
    groupCreatorPhoto?: string | null;
    messages: ChatMessage[];
    isLoadingMessages: boolean;
    conversationSeconds: number;
    getCharacterPhoto: (character: GroupCharacter | undefined) => string;
    onSelectCharacter: (character: GroupCharacter) => void;
    onClearSelectedCharacter: () => void;
    onUnpin: (message: ChatMessage) => void;
    onClose: () => void;
};

export function ProfileGroupInfoPanel({
    group,
    selectedCharacter,
    groupCreatorPhoto,
    messages,
    isLoadingMessages,
    conversationSeconds,
    getCharacterPhoto,
    onSelectCharacter,
    onClearSelectedCharacter,
    onUnpin,
    onClose,
}: ProfileGroupInfoPanelProps) {
    const [activeTab, setActiveTab] = useState<'Perfil' | 'histórico'>('Perfil');
    const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
    const [isDescriptionOverflowing, setIsDescriptionOverflowing] = useState(false);
    const descriptionRef = useRef<HTMLParagraphElement | null>(null);

    useEffect(() => {
        if (selectedCharacter || !group.describe_group?.trim()) return;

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
    }, [group.describe_group, selectedCharacter]);

    const closePanel = () => {
        setIsDescriptionExpanded(false);
        onClose();
    };

    const clearCharacterAndClose = () => {
        setIsDescriptionExpanded(false);
        onClearSelectedCharacter();
        onClose();
    };

    return (
        <>
            <div className={styles.backdrop} aria-hidden="true" />
            <aside
                className={styles.profilePanel}
                aria-label={selectedCharacter ? `Profile of ${selectedCharacter.name}` : 'Group data'}
                aria-modal="true"
                role="dialog"
            >
                <div className={styles.panelTopBar}>
                    {selectedCharacter ? (
                        <button
                            type="button"
                            className={styles.closeButton}
                            onClick={onClearSelectedCharacter}
                            aria-label="Back to group data"
                        >
                            <FiArrowLeft size={20} />
                        </button>
                    ) : (
                        <button
                            type="button"
                            className={styles.closeButton}
                            onClick={closePanel}
                            aria-label="Close"
                        >
                            <FiX size={20} />
                        </button>
                    )}
                    <h2>{selectedCharacter?.name || 'Group data'}</h2>
                    {selectedCharacter && (
                        <button
                            type="button"
                            className={styles.closeButton}
                            onClick={clearCharacterAndClose}
                            aria-label="Close character profile"
                        >
                            <FiX size={20} />
                        </button>
                    )}
                </div>

                <div className={styles.panelContent}>
                    {selectedCharacter ? (
                        <CharacterProfile
                            character={selectedCharacter}
                            getCharacterPhoto={getCharacterPhoto}
                        />
                    ) : (
                        <>
                            <div className={styles.panelTabs}>
                                <button
                                    type="button"
                                    className={`${styles.panelTab} ${activeTab === 'Perfil' ? styles.panelTabActive : ''}`}
                                    onClick={() => setActiveTab('Perfil')}
                                >
                                    Profile
                                </button>
                                <button
                                    type="button"
                                    className={`${styles.panelTab} ${activeTab === 'histórico' ? styles.panelTabActive : ''}`}
                                    onClick={() => setActiveTab('histórico')}
                                >
                                    History
                                </button>
                            </div>

                            {activeTab === 'Perfil' ? (
                                <GroupProfile
                                    group={group}
                                    groupCreatorPhoto={groupCreatorPhoto}
                                    getCharacterPhoto={getCharacterPhoto}
                                    isDescriptionExpanded={isDescriptionExpanded}
                                    isDescriptionOverflowing={isDescriptionOverflowing}
                                    descriptionRef={descriptionRef}
                                    onToggleDescription={() => setIsDescriptionExpanded((expanded) => !expanded)}
                                    onSelectCharacter={onSelectCharacter}
                                />
                            ) : (
                                <GroupHistory
                                    messages={messages}
                                    isLoadingMessages={isLoadingMessages}
                                    conversationSeconds={conversationSeconds}
                                    onUnpin={onUnpin}
                                />
                            )}
                        </>
                    )}
                </div>
            </aside>
        </>
    );
}

const formatConversationTime = (seconds: number): string => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}min`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}min` : `${hours}h`;
};

function GroupHistory({
    messages,
    isLoadingMessages,
    conversationSeconds,
    onUnpin,
}: {
    messages: ChatMessage[];
    isLoadingMessages: boolean;
    conversationSeconds: number;
    onUnpin: (message: ChatMessage) => void;
}) {
    const pinnedMessages = messages.filter((message) => message.pinned);
    return (
        <div className={styles.historyContent}>
            <section className={styles.historySection}>
                <h3>Conversation time</h3>
                <p>
                    {conversationSeconds > 0
                        ? formatConversationTime(conversationSeconds)
                        : 'No conversations recorded yet.'}
                </p>
            </section>

            <section className={styles.historySection}>
                <h3>Pinned messages</h3>
                {isLoadingMessages ? (
                    <p>Loading pinned messages...</p>
                ) : pinnedMessages.length > 0 ? (
                    <div className={styles.pinnedMessageList}>
                        {pinnedMessages.map((message) => {
                            const isUser = message.sender === 'user';
                            return (
                                <div
                                    key={message.id}
                                    className={`${styles.pinnedMessageItem} ${
                                        isUser ? styles.pinnedMessageUser : styles.pinnedMessageBot
                                    }`}
                                >
                                    <div className={styles.pinnedMessageMeta}>
                                        <span>{isUser ? 'You' : message.authorName || 'Character'}</span>
                                        <button
                                            type="button"
                                            className={styles.unpinButton}
                                            onClick={() => onUnpin(message)}
                                            title="Unpin"
                                            aria-label="Unpin message"
                                        >
                                            <BsPin size={13} />
                                        </button>
                                    </div>
                                    <div className={styles.pinnedMessageBubble}>
                                        <ReactMarkdown
                                            components={{
                                                p: (props) => <p {...props} />,
                                            }}
                                        >
                                            {message.text}
                                        </ReactMarkdown>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <p>No pinned messages.</p>
                )}
            </section>
        </div>
    );
}

type CharacterProfileProps = {
    character: GroupCharacter;
    getCharacterPhoto: (character: GroupCharacter | undefined) => string;
};

function CharacterProfile({ character, getCharacterPhoto }: CharacterProfileProps) {
    const sourceCharacterId = character.source_character_public_id?.trim();
    const details = [
        { label: 'Bio', value: character.bio },
        { label: 'Description', value: character.description },
    ].filter((detail) => detail.value?.trim());

    const shareCharacter = async () => {
        if (!sourceCharacterId) return;

        const url = `${window.location.origin}/character/${encodeURIComponent(sourceCharacterId)}`;
        const shareData = {
            title: character.name,
            text: `Meet ${character.name}`,
            url,
        };

        if (navigator.share) {
            try {
                await navigator.share(shareData);
                return;
            } catch (error) {
                if (error instanceof DOMException && error.name === 'AbortError') return;
            }
        }

        try {
            await navigator.clipboard.writeText(url);
        } catch (error) {
            console.error('[ProfileGroup] Erro ao copiar o link do personagem:', error);
        }
    };

    return (
        <>
            <section className={`${styles.groupSummary} ${styles.characterProfileSummary}`}>
                <Image
                    className={`${styles.profileAvatar} ${styles.characterProfileAvatar}`}
                    src={getCharacterPhoto(character)}
                    alt={`Photo of ${character.name}`}
                    width={112}
                    height={112}
                    unoptimized
                />
                <h3 className={styles.characterProfileName}>{character.name}</h3>
                {sourceCharacterId && (
                    <div className={styles.characterProfileActions}>
                        <Link
                            href={`/chat/${encodeURIComponent(sourceCharacterId)}`}
                            className={styles.characterProfileAction}
                        >
                            <FiMessageCircle size={17} aria-hidden="true" />
                            Chat
                        </Link>
                        <button
                            type="button"
                            className={styles.characterProfileAction}
                            onClick={() => void shareCharacter()}
                        >
                            <FiShare2 size={17} aria-hidden="true" />
                            Share
                        </button>
                    </div>
                )}
            </section>
            <section className={`${styles.infoSection} ${styles.characterProfileDetails}`}>
                {details.length > 0 ? (
                    <dl className={styles.groupFacts}>
                        {details.map((detail) => (
                            <div className={styles.characterDetailCard} key={detail.label}>
                                <dt>{detail.label}</dt>
                                <dd className={styles.characterFactValue}>{detail.value}</dd>
                            </div>
                        ))}
                    </dl>
                ) : (
                    <p>This character doesn't have any registered details yet.</p>
                )}
            </section>
        </>
    );
}

type GroupProfileProps = {
    group: GroupChat;
    groupCreatorPhoto?: string | null;
    getCharacterPhoto: (character: GroupCharacter | undefined) => string;
    isDescriptionExpanded: boolean;
    isDescriptionOverflowing: boolean;
    descriptionRef: RefObject<HTMLParagraphElement | null>;
    onToggleDescription: () => void;
    onSelectCharacter: (character: GroupCharacter) => void;
};

function GroupProfile({
    group,
    groupCreatorPhoto,
    getCharacterPhoto,
    isDescriptionExpanded,
    isDescriptionOverflowing,
    descriptionRef,
    onToggleDescription,
    onSelectCharacter,
}: GroupProfileProps) {
    return (
        <>
            <section className={styles.groupSummary}>
                <Image
                    className={styles.profileAvatar}
                    src={group.image_url || '/image/group_without_a_photo.jpg'}
                    alt={`Photo of the group ${group.name_group}`}
                    width={112}
                    height={112}
                    unoptimized
                />
                <h3>{group.name_group}</h3>
                <p className={styles.memberCount}>
                    Group · members: {(group.personagens?.length ?? 0) + 1}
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
                        {group.describe_group?.trim() || 'No description'}
                    </p>
                    {group.describe_group?.trim() && isDescriptionOverflowing && (
                        <button
                            type="button"
                            className={styles.descriptionToggle}
                            aria-expanded={isDescriptionExpanded}
                            onClick={onToggleDescription}
                        >
                            {isDescriptionExpanded ? 'See less' : 'See more'}
                        </button>
                    )}
                </div>
            </section>

            <section className={styles.infoSection}>
                <h3>Members · {(group.personagens?.length ?? 0) + 1}</h3>
                <ul className={styles.characterList}>
                    <li className={styles.characterItem}>
                        <Image
                            className={styles.characterAvatarImage}
                            src={groupCreatorPhoto || '/image/semPerfil.jpg'}
                            alt=""
                            width={42}
                            height={42}
                            unoptimized
                        />
                        <span className={styles.characterDetails}>
                            <strong>You</strong>
                        </span>
                    </li>
                    {(group.personagens ?? []).map((character, index) => (
                        <li key={`${character.name}-${index}`}>
                            <button
                                type="button"
                                className={`${styles.characterItem} ${styles.characterSelectButton}`}
                                onClick={() => onSelectCharacter(character)}
                                aria-haspopup="dialog"
                                aria-label={`View ${character.name}'s profile`}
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
                <h3>Information</h3>
                <dl className={styles.groupFacts}>
                    <div>
                        <dt><FiLock aria-hidden="true" /> Privacy</dt>
                        <dd>{group.is_private ? 'Private' : 'Public'}</dd>
                    </div>
                    {group.style_group && (
                        <div>
                            <dt>Conversation style</dt>
                            <dd>{group.style_group}</dd>
                        </div>
                    )}
                    {group.create_time_group && (
                        <div>
                            <dt>Created on</dt>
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
    );
}
