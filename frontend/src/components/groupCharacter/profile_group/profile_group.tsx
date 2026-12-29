"use client";

import { useMenu } from '@/contexts/MenuContext/MenuContext';
import { ProfileGroupChat } from './components/ProfileGroupChat';
import { ProfileGroupHeader } from './components/ProfileGroupHeader';
import { ProfileGroupInfoPanel } from './components/ProfileGroupInfoPanel';
import styles from './profile_group.module.css';
import { useProfileGroup } from './hooks/useProfileGroup';

type ProfileGroupProps = {
    groupId: string | number;
};

function ProfileGroupContent({ groupId }: ProfileGroupProps) {
    const { menuOpen } = useMenu();
    const {
        group,
        isLoading,
        loadError,
        messages,
        isLoadingMessages,
        messageError,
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
        isClearDisabled,
        canClearConversation,
        handleTogglePinMessage,
        conversationSeconds,
        getCharacterPhoto,
        groupCreatorPhoto,
    } = useProfileGroup(groupId);

    const openDetails = () => {
        setSelectedCharacter(null);
        setIsProfileOpen(true);
    };

    return (
        <div
            className={`${styles.page} ${isProfileOpen ? styles.profileOpen : ''}`}
            data-chat-type="group"
        >
            <ProfileGroupHeader
                group={group}
                isLoading={isLoading}
                menuOpen={menuOpen}
                isProfileOpen={isProfileOpen}
                canClearConversation={canClearConversation}
                isClearing={isClearing}
                isClearDisabled={isClearDisabled}
                onOpen={openDetails}
                onClearConversation={handleClearConversation}
            />

            <main className={`${styles.content} ${menuOpen ? styles.menuOpen : ''} ${isProfileOpen ? styles.profileOpen : ''}`}>
                {isLoading ? null : loadError ? (
                    <div className={styles.stateCard} role="alert">{loadError}</div>
                ) : group ? (
                    <ProfileGroupChat
                        group={group}
                        menuOpen={menuOpen}
                        isProfileOpen={isProfileOpen}
                        isLoadingMessages={isLoadingMessages}
                        messageError={messageError}
                        messages={messages}
                        message={message}
                        replyTo={replyTo}
                        isSending={isSending}
                        messageListRef={messageListRef}
                        getCharacterPhoto={getCharacterPhoto}
                        onMessageChange={setMessage}
                        onSend={() => void handleSendMessage()}
                        onReply={(msg) => setReplyTo({
                            sender: msg.sender,
                            text: msg.text,
                            id: msg.id,
                            authorName: msg.authorName,
                        })}
                        onDelete={(msg) => void handleDeleteMessage(msg)}
                        onPin={(msg) => void handleTogglePinMessage(msg)}
                        onCancelReply={() => setReplyTo(null)}
                        onKeyPress={handleInputKeyPress}
                        onOpenDetails={openDetails}
                    />
                ) : null}
            </main>

            {isProfileOpen && group && (
                <ProfileGroupInfoPanel
                    group={group}
                    selectedCharacter={selectedCharacter}
                    groupCreatorPhoto={groupCreatorPhoto}
                    messages={messages}
                    isLoadingMessages={isLoadingMessages}
                    conversationSeconds={conversationSeconds}
                    getCharacterPhoto={getCharacterPhoto}
                    onSelectCharacter={setSelectedCharacter}
                    onClearSelectedCharacter={() => setSelectedCharacter(null)}
                    onUnpin={(message) => void handleTogglePinMessage(message)}
                    onClose={() => setIsProfileOpen(false)}
                />
            )}
        </div>
    );
}

export default function ProfileGroup({ groupId }: ProfileGroupProps) {
    // Remount on group changes so history and panel state cannot leak between group IDs.
    return <ProfileGroupContent key={String(groupId)} groupId={groupId} />;
}
