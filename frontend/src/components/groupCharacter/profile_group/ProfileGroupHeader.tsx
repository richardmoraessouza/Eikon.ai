import Image from 'next/image';
import { FiInfo } from 'react-icons/fi';
import type { GroupChat } from '@/types/groupCharacter/groupCharacter';
import styles from './profile_group.module.css';

type ProfileGroupHeaderProps = {
    group: GroupChat | null;
    isLoading: boolean;
    menuOpen: boolean;
    isProfileOpen: boolean;
    onOpen: () => void;
};

export function ProfileGroupHeader({
    group,
    isLoading,
    menuOpen,
    isProfileOpen,
    onOpen,
}: ProfileGroupHeaderProps) {
    return (
        <header className={`${styles.topBar} ${menuOpen ? styles.menuOpen : ''}`}>
            <button
                type="button"
                className={styles.groupButton}
                onClick={onOpen}
                aria-label="Abrir informações do grupo"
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
                        {isLoading ? 'Carregando grupo...' : group?.name_group || 'Grupo'}
                    </span>
                    <span className={styles.groupSubtitle}>Clique para ver os dados do grupo</span>
                </span>
                <FiInfo className={styles.headerInfoIcon} aria-hidden="true" />
            </button>
        </header>
    );
}
