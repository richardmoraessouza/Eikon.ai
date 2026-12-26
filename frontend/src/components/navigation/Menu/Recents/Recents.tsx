"use client";

import { useEffect, useState } from 'react';
import axios from 'axios';
import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext/AuthContext';
import { useProfileCharacters } from '@/hooks/useCharacters/useProfileCharacters';
import { getProfileGroupsService } from '@/services/groupCharacter/groupCharacterService';
import type { ProfileGroup } from '@/types/groupCharacter/groupCharacter';
import styles from './Recents.module.css';

interface RecentsProps {
    searchTerm: string;
    onCharacterSelect: () => void;
}

function Recents({ searchTerm, onCharacterSelect }: RecentsProps) {
    const { usuarioId: userId, estaLogado: isLoggedIn } = useAuth();
    const [activeTab, setActiveTab] = useState<'characters' | 'groups'>('characters');
    const [groupResult, setGroupResult] = useState<{
        userId: number;
        groups: ProfileGroup[];
        error: boolean;
    } | null>(null);

    const { characters: recentCharacters, loading } = useProfileCharacters('recentes', userId);
    const filteredRecentCharacters = recentCharacters.filter((character) => {
        if (!character?.nome) return false;
        return character.nome.toLocaleLowerCase().includes(searchTerm.toLocaleLowerCase());
    });

    useEffect(() => {
        if (!userId) return;

        const controller = new AbortController();
        getProfileGroupsService(userId, 'recent', controller.signal)
            .then((groups) => setGroupResult({ userId, groups, error: false }))
            .catch((loadError: unknown) => {
                if (axios.isCancel(loadError) || controller.signal.aborted) return;
                setGroupResult({ userId, groups: [], error: true });
            });

        return () => controller.abort();
    }, [userId]);

    const hasCurrentGroupResult = groupResult?.userId === userId;
    const recentGroups = hasCurrentGroupResult ? groupResult.groups : [];
    const groupsLoading = Boolean(userId) && !hasCurrentGroupResult;
    const groupsError = hasCurrentGroupResult && groupResult.error;
    const filteredRecentGroups = recentGroups.filter((group) =>
        group.name_group.toLocaleLowerCase().includes(searchTerm.toLocaleLowerCase())
    );

    return (
        <section className={styles.sectionRecentes}>
            <h2 className={styles.subTitulo}>Recent</h2>

            <div className={styles.taps}>
                <button
                    className={`cursor-pointer ${activeTab === 'characters' ? styles.active : ''}`}
                    onClick={() => setActiveTab('characters')}
                >
                    Characters
                </button>
                <span aria-hidden="true">|</span>
                <button
                    className={`cursor-pointer ${activeTab === 'groups' ? styles.active : ''}`}
                    onClick={() => setActiveTab('groups')}
                >
                    Groups
                </button>
            </div>

            {activeTab === 'characters' && (
                <ul className={`${styles.menuItems} ${styles.containerPerson}`}>
                    {loading ? (
                        Array.from({ length: 4 }).map((_, index) => (
                            <li key={`recent-character-skeleton-${index}`} className={styles.skeletonItem}>
                                <div className={styles.skeletonCircle} />
                                <div
                                    className={styles.skeletonNameRow}
                                    style={{ width: index % 2 === 0 ? '60%' : '45%' }}
                                />
                            </li>
                        ))
                    ) : filteredRecentCharacters.length > 0 ? (
                        filteredRecentCharacters.map((character) => {
                            const publicId = character.public_id;
                            const name = character.nome || 'Character';
                            const photo = character.fotoia || '/image/semPerfil.jpg';

                            return (
                                <li key={publicId || character.id}>
                                    <Link
                                        href={`/chat/${publicId || character.id}`}
                                        className={styles.characterLink}
                                        onClick={onCharacterSelect}
                                    >
                                        <Image
                                            src={photo}
                                            alt={name}
                                            className={styles.avatarRecent}
                                            width={28}
                                            height={28}
                                        />
                                        <p className={styles.characterName}>{name}</p>
                                    </Link>
                                </li>
                            );
                        })
                    ) : (
                        <li>
                            <p className={styles.emptyMessage}>
                                {isLoggedIn
                                    ? 'No recent characters found.'
                                    : 'Sign in to see your recent characters.'}
                            </p>
                        </li>
                    )}
                </ul>
            )}

            {activeTab === 'groups' && (
                <ul className={`${styles.menuItems} ${styles.containerPerson}`}>
                    {groupsLoading ? (
                        Array.from({ length: 4 }).map((_, index) => (
                            <li key={`recent-group-skeleton-${index}`} className={styles.skeletonItem}>
                                <div className={styles.skeletonCircle} />
                                <div
                                    className={styles.skeletonNameRow}
                                    style={{ width: index % 2 === 0 ? '60%' : '45%' }}
                                />
                            </li>
                        ))
                    ) : groupsError ? (
                        <li>
                            <p className={styles.emptyMessage} role="alert">
                                Could not load recent groups. Please try again later.
                            </p>
                        </li>
                    ) : filteredRecentGroups.length > 0 ? (
                        filteredRecentGroups.map((group) => (
                            <li key={group.id}>
                                <Link
                                    href={`/group/${group.public_id}`}
                                    className={styles.characterLink}
                                    onClick={onCharacterSelect}
                                >
                                    <Image
                                        src={group.image_url || '/image/group_without_a_photo.jpg'}
                                        alt=""
                                        className={styles.avatarRecent}
                                        width={28}
                                        height={28}
                                    />
                                    <p className={styles.characterName}>{group.name_group}</p>
                                </Link>
                            </li>
                        ))
                    ) : (
                        <li>
                            <p className={styles.emptyMessage}>
                                {isLoggedIn
                                    ? 'No recent groups found.'
                                    : 'Sign in to see your recent groups.'}
                            </p>
                        </li>
                    )}
                </ul>
            )}
        </section>
    );
}

export default Recents;
