"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode, UIEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FiMessageSquare } from "react-icons/fi";
import { useDragScroll } from "../../../hooks/useDragScroll/useDragScroll";
import { searchCreatorNameService } from "../../../services/users/userService";
import type { Character } from "../../../types/characters/characters";
import styles from "../CardExplore/CardExplore.module.css";

interface DiscoveryCharacter extends Omit<Character, "public_id"> {
  public_id?: string;
  username?: string | null;
  quantidade_favoritos?: number;
}

interface DiscoveryCardsProps {
  title: string;
  icon: ReactNode;
  characters: DiscoveryCharacter[];
  loading: boolean;
  error: string | null;
  emptyMessage?: string;
  onLoadMore?: () => void;
  hasMore?: boolean;
}

const DiscoveryCards = ({
  title,
  icon,
  characters,
  loading,
  error,
  emptyMessage = "Nenhum personagem encontrado.",
  onLoadMore,
  hasMore = false,
}: DiscoveryCardsProps) => {
  const router = useRouter();
  const { carouselRef, hasDragged, dragProps } = useDragScroll();
  const loadMoreRequestedRef = useRef(false);
  const fetchedCreatorIdsRef = useRef(new Set<number>());
  const [creatorNames, setCreatorNames] = useState<Record<number, string>>({});
  const [creatorUsernames, setCreatorUsernames] = useState<Record<number, string | null>>({});
  const [scrollFade, setScrollFade] = useState({ left: false, right: false });

  const getCharacterId = (character: DiscoveryCharacter) =>
    character.public_id ?? String(character.id);

  useEffect(() => {
    loadMoreRequestedRef.current = false;
  }, [characters, loading]);

  useEffect(() => {
    let cancelled = false;

    async function loadCreatorNames() {
      const idsToFetch = Array.from(
        new Set(characters.map(({ usuario_id }) => usuario_id).filter((id): id is number => !!id))
      ).filter((id) => !fetchedCreatorIdsRef.current.has(id));

      if (idsToFetch.length === 0) return;
      idsToFetch.forEach((id) => fetchedCreatorIdsRef.current.add(id));

      const results = await Promise.all(
        idsToFetch.map(async (id) => {
          try {
            const creator = await searchCreatorNameService(id);
            return { id, name: creator.nome, username: creator.username ?? null };
          } catch {
            return { id, name: "Desconhecido", username: null };
          }
        })
      );

      if (cancelled) return;
      setCreatorNames((previous) => ({
        ...previous,
        ...Object.fromEntries(results.map(({ id, name }) => [id, name])),
      }));
      setCreatorUsernames((previous) => ({
        ...previous,
        ...Object.fromEntries(results.map(({ id, username }) => [id, username])),
      }));
    }

    if (characters.length > 0) void loadCreatorNames();
    return () => {
      cancelled = true;
    };
  }, [characters]);

  const updateScrollFade = (target: HTMLDivElement) => {
    setScrollFade({
      left: target.scrollLeft > 4,
      right: target.scrollWidth - (target.scrollLeft + target.clientWidth) > 4,
    });
  };

  useEffect(() => {
    if (carouselRef.current) updateScrollFade(carouselRef.current);
  }, [carouselRef, characters]);

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const target = event.currentTarget;
    updateScrollFade(target);

    if (!onLoadMore || !hasMore || loading || loadMoreRequestedRef.current) return;
    if (target.scrollWidth - (target.scrollLeft + target.clientWidth) < 300) {
      loadMoreRequestedRef.current = true;
      onLoadMore();
    }
  };

  const normalizeTags = (tags: DiscoveryCharacter["tags"]) =>
    (tags ?? [])
      .map((tag) => (typeof tag === "string" ? tag : tag?.nome || tag?.name || ""))
      .filter(Boolean);

  if (error) {
    return (
      <article className={styles.container}>
        <div className={styles.header}>
          <h2><span className={styles.headerIcon}>{icon}</span>{title}</h2>
        </div>
        <div className={styles.error}>{error}</div>
      </article>
    );
  }

  if (loading && characters.length === 0) {
    return (
      <article className={styles.container}>
        <div className={styles.header}>
          <h2><span className={styles.headerIcon}>{icon}</span>{title}</h2>
        </div>
        <div className={styles.loading}>Carregando personagens...</div>
      </article>
    );
  }

  if (characters.length === 0) {
    return (
      <article className={styles.container}>
        <div className={styles.header}>
          <h2><span className={styles.headerIcon}>{icon}</span>{title}</h2>
        </div>
        <div className={styles.empty}>{emptyMessage}</div>
      </article>
    );
  }

  return (
    <article className={styles.container}>
      <div className={styles.header}>
        <h2><span className={styles.headerIcon}>{icon}</span>{title}</h2>
      </div>

      <div className={styles.carouselWrapper}>
        <div
          className={`${styles.scrollFade} ${styles.scrollFadeLeft} ${scrollFade.left ? styles.visible : ""}`}
          aria-hidden="true"
        />
        <div
          className={`${styles.scrollFade} ${styles.scrollFadeRight} ${scrollFade.right ? styles.visible : ""}`}
          aria-hidden="true"
        />

        <div
          className={styles.carouselTrack}
          ref={carouselRef}
          onScroll={handleScroll}
          {...dragProps}
        >
          {characters.map((character) => {
            const characterId = getCharacterId(character);
            const tags = normalizeTags(character.tags);

            return (
              <div
                key={characterId}
                className={styles.card}
                onClick={() => {
                  if (!hasDragged) router.push(`/chat/${characterId}`);
                }}
              >
                <div className={styles.imageWrapper}>
                  <Image
                    src={character.fotoia || "/image/semPerfil.jpg"}
                    alt={character.nome}
                    fill
                    sizes="(max-width: 768px) 100vw, 240px"
                    className={styles.image}
                    draggable={false}
                    unoptimized
                  />
                </div>

                <div className={styles.info}>
                  <p className={styles.name}>{character.nome}</p>
                  <div
                    className={styles.authorContainer}
                    onClick={(event) => {
                      event.stopPropagation();
                      if (hasDragged || !character.usuario_id) return;
                      const username = creatorUsernames[character.usuario_id];
                      if (username) router.push(`/profile/${username}`);
                    }}
                  >
                    <p className={styles.author}>
                      @{character.usuario_id
                        ? creatorUsernames[character.usuario_id] ||
                          creatorNames[character.usuario_id] ||
                          "Desconhecido"
                        : character.username || "Desconhecido"}
                    </p>
                  </div>
                  <p className={styles.bio}>
                    {character.bio || `${character.nome} ainda não tem bio.`}
                  </p>
                  {tags.length > 0 && (
                    <div className={styles.tagsContainer}>
                      {tags.map((tag, index) => (
                        <span key={`${tag}-${index}`} className={styles.tagItem}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className={styles.stats}>
                  <div className={styles.stat}>
                    <FiMessageSquare size={12} />
                    <span>{character.visualizacoes ?? 0}</span>
                  </div>
                </div>
              </div>
            );
          })}
          {loading && (
            <div className={`${styles.card} ${styles.cardLoadingIndicator}`}>
              <div className={styles.spinner} />
              <p>Buscando mais...</p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

export { DiscoveryCards };
