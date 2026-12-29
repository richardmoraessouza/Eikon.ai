import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { FiMoreVertical, FiShare2, FiTrash2, FiUsers } from 'react-icons/fi';
import type { GroupChat } from '@/types/groupCharacter/groupCharacter';
import styles from '../profile_group.module.css';
import actionStyles from '@/components/character/CharacteProfile/ChatHeaderActions/ChatHeaderActions.module.css';

type ProfileGroupHeaderProps = {
    group: GroupChat | null;
    isLoading: boolean;
    menuOpen: boolean;
    isProfileOpen: boolean;
    canClearConversation: boolean;
    isClearing: boolean;
    isClearDisabled: boolean;
    onOpen: () => void;
    onClearConversation: () => void | Promise<void>;
};

export function ProfileGroupHeader({
    group,
    isLoading,
    menuOpen,
    isProfileOpen,
    canClearConversation,
    isClearing,
    isClearDisabled,
    onOpen,
    onClearConversation,
}: ProfileGroupHeaderProps) {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const shareGroup = async () => {
        if (!group) return;
        const url = `${window.location.origin}/group/${encodeURIComponent(group.public_id)}`;

        setIsMenuOpen(false);
        if (navigator.share) {
            try {
                await navigator.share({
                    title: group.name_group,
                    text: `Join ${group.name_group}`,
                    url,
                });
                return;
            } catch (error) {
                if (error instanceof DOMException && error.name === 'AbortError') return;
                console.error('[ProfileGroup] Could not share group:', error);
            }
        }

        try {
            await navigator.clipboard.writeText(url);
        } catch (error) {
            console.error('[ProfileGroup] Could not copy group link:', error);
        }
    };

    return (
        <header className={`${styles.topBar} ${menuOpen ? styles.menuOpen : ''}`}>
            <div className={styles.groupHeaderContent}>
                <button
                    type="button"
                    className={styles.groupButton}
                    onClick={onOpen}
                    aria-label="Open group information"
                    aria-expanded={isProfileOpen}
                    disabled={!group}
                >
                    <Image
                        className={styles.avatar}
                        src={group?.image_url || '/image/group_without_a_photo.jpg'}
                        alt=""
                        width={40}
                        height={40}
                        unoptimized
                    />
                    <span className={styles.groupHeading}>
                        <span className={styles.groupName}>
                            {isLoading ? 'Loading group...' : group?.name_group || 'Group'}
                        </span>
                        <span className={styles.groupSubtitle}>Clique para ver os dados do grupo</span>
                    </span>
                </button>

                <div className="relative" ref={menuRef}>
                    <button
                        type="button"
                        className={`${actionStyles.menuButton} flex items-center justify-center p-2 rounded-full transition-colors cursor-pointer`}
                        title="More group options"
                        aria-label="More group options"
                        aria-haspopup="menu"
                        aria-expanded={isMenuOpen}
                        disabled={!group}
                        onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
                    >
                        <FiMoreVertical size={18} />
                    </button>

                    {isMenuOpen && group && (
                        <div className={`${actionStyles.dropdown} absolute right-0 top-full mt-2 w-56 rounded-xl z-50`} role="menu">
                            <button
                                type="button"
                                role="menuitem"
                                className={`${actionStyles.dropdownItem} w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors cursor-pointer`}
                                onClick={() => {
                                    setIsMenuOpen(false);
                                    onOpen();
                                }}
                            >
                                <FiUsers size={16} />
                                View group info
                            </button>
                            <button
                                type="button"
                                role="menuitem"
                                className={`${actionStyles.dropdownItem} w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors cursor-pointer`}
                                onClick={() => void shareGroup()}
                            >
                                <FiShare2 size={16} />
                                Share group
                            </button>
                            {canClearConversation && (
                                <button
                                    type="button"
                                    role="menuitem"
                                    className={`${actionStyles.dropdownItemDanger} w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors cursor-pointer`}
                                    disabled={isClearDisabled}
                                    onClick={async () => {
                                        await onClearConversation();
                                        setIsMenuOpen(false);
                                    }}
                                >
                                    <FiTrash2 size={16} />
                                    {isClearing ? 'Limpando...' : 'Limpar conversa'}
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
