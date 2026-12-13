'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { FiUsers } from 'react-icons/fi';
import { getAllGroupsService } from '@/services/groupCharacter/groupCharacterService';
import type { GroupChat } from '@/types/groupCharacter/groupCharacter';
import { useDragScroll } from '@/hooks/useDragScroll/useDragScroll';
import styles from './CardsGroup.module.css';

const PAGE_SIZE = 10;

export const CardsGroup = () => {
    const [groups, setGroups] = useState<GroupChat[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [error, setError] = useState(false);
    const [loadMoreError, setLoadMoreError] = useState(false);
    const { carouselRef, dragProps, hasDragged } = useDragScroll();
    const loadingMoreRef = useRef(false);

    useEffect(() => {
        const controller = new AbortController();

        getAllGroupsService(0, PAGE_SIZE, controller.signal)
            .then((groupData) => {
                setGroups(groupData);
                setHasMore(groupData.length === PAGE_SIZE);
            })
            .catch((loadError: unknown) => {
                if (controller.signal.aborted) return;
                console.error('Error fetching groups:', loadError);
                setError(true);
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });

        return () => controller.abort();
    }, []);

    const loadMoreGroups = useCallback(async () => {
        if (!hasMore || loading || loadingMoreRef.current || loadMoreError) return;

        loadingMoreRef.current = true;
        setLoadingMore(true);
        setLoadMoreError(false);

        try {
            const nextGroups = await getAllGroupsService(groups.length, PAGE_SIZE);
            setGroups((currentGroups) => [...currentGroups, ...nextGroups]);
            setHasMore(nextGroups.length === PAGE_SIZE);
        } catch (loadError: unknown) {
            console.error('Error fetching more groups:', loadError);
            setLoadMoreError(true);
        } finally {
            loadingMoreRef.current = false;
            setLoadingMore(false);
        }
    }, [groups.length, hasMore, loadMoreError, loading]);

    const handleScroll = () => {
        const track = carouselRef.current;
        if (!track || track.scrollWidth - track.scrollLeft - track.clientWidth > 300) return;
        void loadMoreGroups();
    };

    return (
        <section className={styles.cardsGroup} aria-labelledby="group-cards-title">
            <header className={styles.header}>
                <h2 id="group-cards-title">
                    <FiUsers aria-hidden="true" />
                    Grupos
                </h2>
            </header>

            {loading ? (
                <div className={styles.carousel} aria-busy="true" aria-label="Carregando grupos">
                    {Array.from({ length: PAGE_SIZE }, (_, index) => (
                        <div className={styles.skeletonCard} key={index}>
                            <div className={styles.skeletonImage} />
                            <div className={styles.skeletonContent}>
                                <span />
                                <span />
                            </div>
                        </div>
                    ))}
                </div>
            ) : error ? (
                <p className={styles.status} role="alert">
                    Não foi possível carregar os grupos. Tente novamente mais tarde.
                </p>
            ) : groups.length === 0 ? (
                <p className={styles.status}>Nenhum grupo disponível no momento.</p>
            ) : (
                <>
                    <div
                        className={styles.carousel}
                        ref={carouselRef}
                        onScroll={handleScroll}
                        tabIndex={0}
                        role="region"
                        aria-label="Grupos disponíveis"
                        {...dragProps}
                    >
                        {groups.map((group) => (
                            <Link
                                className={styles.card}
                                href={`/group/${group.id}`}
                                key={group.id}
                                onClick={(event) => {
                                    if (hasDragged) {
                                        event.preventDefault();
                                        event.stopPropagation();
                                    }
                                }}
                            >
                                <div className={styles.imageWrapper}>
                                    <Image
                                        src={group.image_url || '/image/group_without_a_photo.jpg'}
                                        alt=""
                                        fill
                                        sizes="(max-width: 500px) 38vw, 142px"
                                        className={styles.image}
                                        unoptimized
                                    />
                                    <span className={styles.groupBadge} aria-hidden="true">
                                        <FiUsers />
                                    </span>
                                    <div className={styles.cardContent}>
                                        <Image
                                            src={group.image_url || '/image/group_without_a_photo.jpg'}
                                            alt=""
                                            width={36}
                                            height={36}
                                            className={styles.characterImage}
                                            unoptimized
                                        />
                                        <div className={styles.textContent}>
                                            <h3 className={styles.name}>{group.name_group}</h3>
                                            <p className={styles.description}>
                                                {group.describe_group?.trim() || 'No description'}
                                            </p>
                                        </div>
                                    </div>
                                    <p className={styles.hoverDescription}>
                                        {group.describe_group?.trim() || 'No description'}
                                    </p>
                                </div>
                            </Link>
                        ))}
                        {loadingMore && (
                            <div className={styles.skeletonCard} aria-label="Carregando mais grupos">
                                <div className={styles.skeletonImage} />
                                <div className={styles.skeletonContent}>
                                    <span />
                                    <span />
                                </div>
                            </div>
                        )}
                    </div>
                    {loadMoreError && (
                        <p className={styles.status} role="alert">
                            Não foi possível carregar mais grupos.{' '}
                            <button className={styles.retry} onClick={() => void loadMoreGroups()}>
                                Tentar novamente
                            </button>
                        </p>
                    )}
                </>
            )}
        </section>
    );
};