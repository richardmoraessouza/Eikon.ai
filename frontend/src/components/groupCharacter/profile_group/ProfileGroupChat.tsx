import type { KeyboardEvent as ReactKeyboardEvent, RefObject } from 'react';
import Image from 'next/image';
import { FiUsers } from 'react-icons/fi';
import { ChatInput } from '@/components/chats/ChatInput/ChatInput';
import { ChatMessage } from '@/components/chats/ChatMessage/ChatMessage';
import { ChatMessageSkeleton } from '@/components/chats/ChatMessage/ChatMessageSkeleton/ChatMessageSkeleton';
import type { ChatMessage as ChatMessageType, ReplyQuote } from '@/types/chat/chat';
import type { GroupCharacter, GroupChat } from '@/types/groupCharacter/groupCharacter';
import styles from './profile_group.module.css';

type ProfileGroupChatProps = {
    group: GroupChat;
    menuOpen: boolean;
    isProfileOpen: boolean;
    isLoadingMessages: boolean;
    messageError: string;
    messages: ChatMessageType[];
    message: string;
    replyTo: ReplyQuote | null;
    isSending: boolean;
    messageListRef: RefObject<HTMLElement | null>;
    getCharacterPhoto: (character: GroupCharacter | undefined) => string;
    onMessageChange: (message: string) => void;
    onSend: () => void;
    onReply: (message: ChatMessageType) => void;
    onDelete: (message: ChatMessageType) => void;
    onPin: (message: ChatMessageType) => void;
    onCancelReply: () => void;
    onKeyPress: (event: ReactKeyboardEvent<HTMLInputElement>) => void;
    onOpenDetails: () => void;
};

export function ProfileGroupChat({
    group,
    menuOpen,
    isProfileOpen,
    isLoadingMessages,
    messageError,
    messages,
    message,
    replyTo,
    isSending,
    messageListRef,
    getCharacterPhoto,
    onMessageChange,
    onSend,
    onReply,
    onDelete,
    onPin,
    onCancelReply,
    onKeyPress,
    onOpenDetails,
}: ProfileGroupChatProps) {
    return (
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
                            src={group.image_url || '/image/group_without_a_photo.jpg'}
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
                        <button type="button" className={styles.detailsButton} onClick={onOpenDetails}>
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
                                onReply={onReply}
                                onDelete={onDelete}
                                onPin={onPin}
                                enableActions
                            />
                        );
                    })
                )}
                {isSending && (
                    <article className={styles.typingMessage} aria-label="Personagens estão respondendo" aria-live="polite">
                        <div className={styles.typingBubble}>
                            <span />
                            <span />
                            <span />
                        </div>
                    </article>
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
                replyTo={replyTo}
                placeholder=" Digite uma mensagem"
                onChange={onMessageChange}
                onSend={onSend}
                onKeyPress={onKeyPress}
                onCancelReply={onCancelReply}
            />
        </>
    );
}
