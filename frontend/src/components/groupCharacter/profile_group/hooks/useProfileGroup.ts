"use client";

import { type KeyboardEvent as ReactKeyboardEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext/AuthContext';
import { useGroupCharacter } from '@/hooks/useGroupCharacter/useGroupCharacter';
import { searchCharacterById } from '@/services/characters/characters';
import { getMiniProfileService } from '@/services/users/userService';
import type { ChatMessage, ReplyQuote } from '@/types/chat/chat';
import type { GroupCharacter, GroupChat } from '@/types/groupCharacter/groupCharacter';
import {
    clearStoredGroupQuotes,
    getErrorMessage,
    getStoredGroupQuotes,
    storeGroupQuote,
    toChatMessage,
    toChatMessages,
} from '../utils/profile_group.utils';

export function useProfileGroup(groupId: string | number) {
    const {
        getGroupCharacter,
        getGroupChatMessages,
        sendGroupChatMessage,
        deleteGroupChatMessage,
        clearGroupChatMessages,
        toggleGroupChatMessagePin,
        saveGroupConversationTime,
        getGroupConversationTime,
    } = useGroupCharacter();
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
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [message, setMessage] = useState('');
    const [replyTo, setReplyTo] = useState<ReplyQuote | null>(null);
    const [isLoadingMessages, setIsLoadingMessages] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const [isClearing, setIsClearing] = useState(false);
    const [messageError, setMessageError] = useState('');
    const [conversationSeconds, setConversationSeconds] = useState(0);
    const messageListRef = useRef<HTMLElement | null>(null);
    const requestedSourcePhotosRef = useRef(new Set<string>());
    const sendInFlightRef = useRef(false);
    const timerStartRef = useRef(0);
    const timerFlushedRef = useRef(false);

    useEffect(() => {
        let isCurrent = true;

        getGroupCharacter(groupId)
            .then((result) => {
                if (isCurrent) setGroup(result);
            })
            .catch((error: unknown) => {
                if (!isCurrent) return;
                console.error('[ProfileGroup] Erro ao carregar o grupo:', error);
                setLoadError(getErrorMessage(error, 'Could not load group data.'));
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
                        name: creator.nome || creator.username || 'Group user',
                        photo: creator.foto,
                    });
                }
            })
            .catch((error: unknown) => {
                console.error('[ProfileGroup] Erro ao carregar o criador do grupo:', error);
                if (isCurrent) setGroupCreator({ userId: group.create_user, name: 'Group user', photo: null });
            });

        return () => {
            isCurrent = false;
        };
    }, [group?.create_user, usuarioId]);

    useEffect(() => {
        let isCurrent = true;

        getGroupChatMessages(groupId)
            .then((result) => {
                if (isCurrent) {
                    const storedQuotes = getStoredGroupQuotes(groupId);
                    setMessages(
                        toChatMessages(result).map((message) =>
                            storedQuotes[message.id]
                                ? { ...message, quote: storedQuotes[message.id] }
                                : message
                        )
                    );
                }
            })
            .catch((error: unknown) => {
                if (!isCurrent) return;
                console.error('[ProfileGroup] Erro ao carregar mensagens:', error);
                setMessageError('Could not load group messages.');
            })
            .finally(() => {
                if (isCurrent) setIsLoadingMessages(false);
            });

        return () => {
            isCurrent = false;
        };
    }, [getGroupChatMessages, groupId]);

    useEffect(() => {
        let isCurrent = true;
        getGroupConversationTime(groupId)
            .then((seconds) => {
                if (isCurrent) setConversationSeconds(seconds);
            })
            .catch((error: unknown) => {
                console.error('[ProfileGroup] Erro ao carregar tempo da conversa:', error);
            });

        return () => {
            isCurrent = false;
        };
    }, [getGroupConversationTime, groupId]);

    useEffect(() => {
        if (!usuarioId) return;

        timerStartRef.current = Date.now();
        timerFlushedRef.current = false;

        const getElapsed = () => Math.floor((Date.now() - timerStartRef.current) / 1000);
        const flush = () => {
            if (timerFlushedRef.current) return;
            const seconds = getElapsed();
            if (seconds < 5) return;
            timerFlushedRef.current = true;
            void saveGroupConversationTime(groupId, seconds)
                .catch((error: unknown) =>
                    console.error('[ProfileGroup] Erro ao salvar tempo da conversa:', error)
                );
        };

        const handleVisibility = () => {
            if (document.visibilityState === 'hidden') flush();
        };

        document.addEventListener('visibilitychange', handleVisibility);
        return () => {
            flush();
            document.removeEventListener('visibilitychange', handleVisibility);
        };
    }, [groupId, saveGroupConversationTime, usuarioId]);

    useEffect(() => {
        messageListRef.current?.scrollTo({
            top: messageListRef.current.scrollHeight,
            behavior: 'smooth',
        });
    }, [messages.length, isLoadingMessages, isSending]);

    useEffect(() => {
        if (!isProfileOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && selectedCharacter) setSelectedCharacter(null);
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isProfileOpen, selectedCharacter]);

    const handleSendMessage = useCallback(async () => {
        const trimmedMessage = message.trim();
        if (!trimmedMessage || isSending || sendInFlightRef.current) return;

        sendInFlightRef.current = true;
        setIsSending(true);
        setMessageError('');
        try {
            const result = await sendGroupChatMessage(groupId, trimmedMessage, replyTo?.id);
            const userChatMessage = toChatMessage(result.userMessage);
            if (replyTo) {
                userChatMessage.quote = {
                    sender: replyTo.sender,
                    text: replyTo.text,
                    authorName: replyTo.authorName,
                };
                storeGroupQuote(groupId, userChatMessage.id, userChatMessage.quote);
            }
            const replyMessages = result.replies.map(toChatMessage);
            const messagesById = new Map<number, ChatMessage>(
                [userChatMessage, ...replyMessages].map((chatMessage) => [
                    chatMessage.id,
                    chatMessage,
                ])
            );
            replyMessages.forEach((replyMessage) => {
                const quotedMessage = replyMessage.reply_to_id == null
                    ? userChatMessage
                    : messagesById.get(replyMessage.reply_to_id);
                if (!quotedMessage) return;

                replyMessage.quote = {
                    sender: quotedMessage.sender,
                    text: quotedMessage.text,
                    authorName: quotedMessage.authorName,
                };
                storeGroupQuote(groupId, replyMessage.id, replyMessage.quote);
            });
            setMessages((current) => [
                ...current,
                userChatMessage,
                ...replyMessages,
            ]);
            setMessage('');
            setReplyTo(null);
        } catch (error) {
            console.error('[ProfileGroup] Erro ao enviar mensagem:', error);
            setMessageError(getErrorMessage(error, 'Could not send the message. Try again.'));
        } finally {
            sendInFlightRef.current = false;
            setIsSending(false);
        }
    }, [groupId, isSending, message, replyTo, sendGroupChatMessage]);

    const handleInputKeyPress = (event: ReactKeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            void handleSendMessage();
        }
    };

    const handleDeleteMessage = useCallback(async (message: ChatMessage) => {
        const messageIndex = messages.findIndex((item) => item.id === message.id);
        if (messageIndex < 0) return;

        setMessages((current) => current.filter((item) => item.id !== message.id));
        setMessageError('');
        try {
            await deleteGroupChatMessage(groupId, message.id);
        } catch (error) {
            console.error('[ProfileGroup] Erro ao excluir mensagem:', error);
            setMessages((current) => {
                if (current.some((item) => item.id === message.id)) return current;
                const restored = [...current];
                restored.splice(messageIndex, 0, message);
                return restored;
            });
            setMessageError(getErrorMessage(error, 'Could not delete the message.'));
        }
    }, [deleteGroupChatMessage, groupId, messages]);

    const handleClearConversation = useCallback(async () => {
        if (
            !group
            || Number(group.create_user) !== Number(usuarioId)
            || isLoadingMessages
            || isSending
            || isClearing
        ) return;

        const confirmed = window.confirm(
            'Tem certeza de que deseja apagar todas as mensagens deste grupo para todos os participantes? Esta ação não pode ser desfeita.'
        );
        if (!confirmed) return;

        setIsClearing(true);
        setMessageError('');
        try {
            await clearGroupChatMessages(groupId);
            setMessages([]);
            setReplyTo(null);
            clearStoredGroupQuotes(groupId);
        } catch (error) {
            console.error('[ProfileGroup] Erro ao limpar conversa:', error);
            setMessageError(getErrorMessage(error, 'Could not clear the group conversation.'));
        } finally {
            setIsClearing(false);
        }
    }, [
        clearGroupChatMessages,
        group,
        groupId,
        isClearing,
        isLoadingMessages,
        isSending,
        usuarioId,
    ]);

    const handleTogglePinMessage = useCallback(async (message: ChatMessage) => {
        const nextPinnedState = !message.pinned;
        setMessages((current) =>
            current.map((item) =>
                item.id === message.id ? { ...item, pinned: nextPinnedState } : item
            )
        );
        setMessageError('');
        try {
            await toggleGroupChatMessagePin(groupId, message.id, nextPinnedState);
        } catch (error) {
            console.error('[ProfileGroup] Erro ao fixar mensagem:', error);
            setMessages((current) =>
                current.map((item) =>
                    item.id === message.id ? { ...item, pinned: message.pinned } : item
                )
            );
            setMessageError(getErrorMessage(error, 'Could not change the message pin.'));
        }
    }, [groupId, toggleGroupChatMessagePin]);

    const getCharacterPhoto = useCallback((character: GroupCharacter | undefined) =>
        character?.profile_image?.trim() ||
        sourceCharacterPhotos[character?.source_character_public_id ?? ''] ||
        '/image/semPerfil.jpg',
    [sourceCharacterPhotos]);

    const loadedGroupCreator = groupCreator?.userId === group?.create_user ? groupCreator : null;
    const isCurrentUserCreator = group?.create_user === usuarioId && usuarioId !== null;
    const groupCreatorName = isCurrentUserCreator
        ? authenticatedUserName || username || loadedGroupCreator?.name || ''
        : loadedGroupCreator?.name ?? '';
    const groupCreatorPhoto = isCurrentUserCreator
        ? fotoPerfil || loadedGroupCreator?.photo
        : loadedGroupCreator?.photo;

    return {
        group,
        isLoading,
        loadError,
        messages,
        isLoadingMessages,
        messageError,
        conversationSeconds,
        message,
        setMessage,
        replyTo,
        setReplyTo,
        isSending,
        isProfileOpen,
        setIsProfileOpen,
        selectedCharacter,
        setSelectedCharacter,
        messageListRef,
        handleSendMessage,
        handleInputKeyPress,
        handleDeleteMessage,
        handleClearConversation,
        isClearing,
        isClearDisabled: isClearing || isLoadingMessages || isSending,
        canClearConversation: group?.create_user != null
            && Number(group.create_user) === Number(usuarioId),
        handleTogglePinMessage,
        getCharacterPhoto,
        groupCreatorName,
        groupCreatorPhoto,
    };
}
