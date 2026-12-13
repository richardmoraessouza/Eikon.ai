"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { FiMessageSquare, FiEdit2, FiUsers, FiMoreVertical, FiGlobe, FiLock, FiTrash2 } from "react-icons/fi";
import { useAuth } from "@/contexts/AuthContext/AuthContext";
import { useProfileCharacters, type ProfileCharacter } from "@/hooks/useCharacters/useProfileCharacters";
import { useCharacters } from "@/hooks/useCharacters/useCharacters";
import styles from "./CharacterCard.module.css";

interface CharacterCardProps {
  type: "meus-personagens" | "favoritos" | "recentes";
  abaAtiva?: string;
  usuarioId?: number | null;
  hideFavoriteCharacter?: boolean;
  hideRecentCharacter?: boolean;
}

type CharacterComVisibilidade = ProfileCharacter & { publico?: boolean; is_public?: boolean };

const EMPTY_MESSAGES: Record<CharacterCardProps["type"], string> = {
  "meus-personagens": "Você ainda não criou nenhum personagem.",
  favoritos: "Nenhum personagem favoritado.",
  recentes: "Nenhum personagem visualizado recentemente."
};

const SKELETON_COUNT = 4;

function formatInteractions(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(count);
}

function CharacterCard({ type, abaAtiva, usuarioId: externalUsuarioId, hideFavoriteCharacter, hideRecentCharacter }: CharacterCardProps) {
  const {
    usuarioId: loggedUsuarioId,
    token,
    hideFavoriteCharacter: ctxHideFavorite,
    hideRecentCharacter: ctxHideRecent,
    estaLogado,
    loading: authLoading,
  } = useAuth();
  const router = useRouter();

  const usuarioIdFinal =
    externalUsuarioId !== undefined ? externalUsuarioId : loggedUsuarioId;

  const resolvedHideFavorite = hideFavoriteCharacter === undefined ? ctxHideFavorite : hideFavoriteCharacter;
  const resolvedHideRecent = hideRecentCharacter === undefined ? ctxHideRecent : hideRecentCharacter;
  
  const isOwnProfile =
    loggedUsuarioId != null && usuarioIdFinal === loggedUsuarioId;

  const isHidden =
    !isOwnProfile && (
      (type === "favoritos" && Boolean(resolvedHideFavorite)) ||
      (type === "recentes" && Boolean(resolvedHideRecent))
    );

  const { characters, loading, removeCharacter: removeProfileCharacter } = useProfileCharacters(
    type,
    usuarioIdFinal,
    abaAtiva
  );

  const { updateVisibility, deleteCharacter } = useCharacters();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [publicoOverride, setPublicoOverride] = useState<Record<string, boolean>>({});
  const [actionError, setActionError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (openMenuId === null) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openMenuId]);

  if (isHidden) {
    return null;
  }

  const requireAuth = () => {
    if (authLoading) {
      return false;
    }

    if (!estaLogado || !loggedUsuarioId) {
      router.replace("/login");
      return false;
    }

    return true;
  };

  const handleEdit = (p: ProfileCharacter) => {
    const identifier = p.public_id || p.id;
    if (!identifier) return;

    const editPayload = {
      editar: true,
      personagem: {
        ...p,
        public_id: p.public_id || p.id,
        id: p.id,
        tipo_personagem: p.tipo_personagem,
        is_public: p.is_public ?? p.publico ?? true
      },
      tipo: p.tipo_personagem
    };

    localStorage.setItem("editarPersonagem", JSON.stringify(editPayload));
    router.push(`/character/${encodeURIComponent(String(identifier))}`);
  };

  const isPublicoPersonagem = (p: CharacterComVisibilidade) => {
    const key = p.public_id || String(p.id);
    const valorExplicito = p.is_public ?? p.publico;
    return publicoOverride[key] ?? valorExplicito ?? true;
  };

  const handleTogglePublico = async (p: CharacterComVisibilidade) => {
    if (!requireAuth()) return;

    setActionError("");
    const atual = isPublicoPersonagem(p);
    const novoValor = !atual;

    // Atualização otimista na UI
    const key = p.public_id || String(p.id);
    setPublicoOverride(prev => ({ ...prev, [key]: novoValor }));

    try {
      // Usando a função correta do hook passando public_id, boolean e token
      await updateVisibility(p.public_id, novoValor, token);
    } catch (err: unknown) {
      // Reverte o estado caso dê erro
      setPublicoOverride(prev => ({ ...prev, [key]: atual }));
      if (
        typeof err === "object" &&
        err !== null &&
        "response" in err &&
        typeof err.response === "object" &&
        err.response !== null &&
        "status" in err.response &&
        err.response.status === 401
      ) router.replace("/login");
      setActionError("Não foi possível alterar a privacidade do personagem. Tente novamente.");
    }
  };

  const handleDelete = async (p: CharacterComVisibilidade) => {
    if (!requireAuth()) return;
    if (!window.confirm(`Tem certeza que deseja excluir "${p.nome}"? Essa ação não pode ser desfeita.`)) return;
    if (!p.public_id) {
      setActionError("Não foi possível identificar o personagem para exclusão.");
      return;
    }

    setActionError("");
    try {
      await deleteCharacter(p.public_id, token);
      removeProfileCharacter(p.public_id);
      setOpenMenuId(null);
    } catch (error) {
      console.error("Falha ao excluir personagem:", error);
      setActionError("Não foi possível excluir o personagem. Tente novamente.");
    }
  };

  const handleCardClick = (personagemPublicId: string) => {
    router.push(`/chat/${personagemPublicId}`);
  };

  if (loading) {
    return (
      <article className={styles.loadingWrapper} aria-busy="true" aria-label="Carregando personagens">
        {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
          <div key={index} className={styles.skeletonCard}>
            <div className={styles.skeletonAvatar} />
            <div className={styles.skeletonLines}>
              <div className={styles.skeletonLine} />
              <div className={`${styles.skeletonLine} ${styles.skeletonLineShort}`} />
            </div>
          </div>
        ))}
      </article>
    );
  }

  if (characters.length === 0) {
    return (
      <article className={styles.textSemPersonagens}>
        <span className={styles.emptyIcon} aria-hidden="true">
          <FiUsers size={32} />
        </span>
        <p>{EMPTY_MESSAGES[type]}</p>
      </article>
    );
  }

  return (
    <article className={styles.cardsPersonagens}>
      {actionError && <p className={styles.actionError} role="alert">{actionError}</p>}
      {characters.map((p: CharacterComVisibilidade, idx: number) => {
        const interactions = p.visualizacoes ?? 0;
        const menuKey = p.public_id ?? String(p.id ?? `char-${idx}`);
        const menuOpen = openMenuId === menuKey;
        const canEdit = isOwnProfile && type === "meus-personagens";
        const publico = isPublicoPersonagem(p);
        const characterName = typeof p.nome === "string" && p.nome.trim() ? p.nome.trim() : "Foto do personagem";

        return (
          <div
            key={p.public_id ?? p.id ?? `char-${idx}`}
            className={styles.character}
            onClick={(e) => {
              const isInteractive = (e.target as HTMLElement).closest("button");
              if (!isInteractive) handleCardClick(p.public_id);
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleCardClick(p.public_id);
              }
            }}
          >
            <div className={styles.avatarWrapper}>
              <Image
                src={p.fotoia || "/image/semPerfil.jpg"}
                alt={characterName}
                className={styles.cardImg}
                width={100}
                height={100}
                draggable={false}
              />
            </div>

            <div className={styles.content}>
              <h3 className={styles.cardTitle}>{p.nome}</h3>
              <p className={styles.cardBio}>{p.bio || "Sem bio para este personagem."}</p>
              <div className={styles.metadata}>
                <span className={styles.metadataItem}>
                  <FiMessageSquare size={12} aria-hidden="true" />
                  {formatInteractions(interactions)}
                </span>
              </div>
            </div>

            <div className={styles.actions}>
              {!publico && (
                <span
                  className={styles.visibilityBadge}
                  aria-label="Private character"
                  title="Private"
                >
                  <FiLock size={14} aria-hidden="true" />
                </span>
              )}
              {canEdit && (
                <div className={styles.menuWrapper} ref={menuOpen ? menuRef : undefined}>
                  <button
                    type="button"
                    className={styles.actionBtn}
                    aria-label={`Opções de ${p.nome}`}
                    aria-expanded={menuOpen}
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenuId(menuOpen ? null : menuKey);
                    }}
                  >
                    <FiMoreVertical size={16} />
                  </button>

                  {menuOpen && (
                    <div className={styles.menuDropdown} role="menu">
                      <button
                        type="button"
                        className={styles.menuItem}
                        role="menuitem"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(null);
                          handleEdit(p);
                        }}
                      >
                        <FiEdit2 size={14} />
                        Editar
                      </button>

                      <button
                        type="button"
                        className={styles.menuItem}
                        role="menuitem"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(null);
                          handleTogglePublico(p);
                        }}
                      >
                        {publico ? <FiLock size={14} /> : <FiGlobe size={14} />}
                        {publico ? "Tornar privado" : "Tornar público"}
                      </button>
                      <button
                        type="button"
                        className={`${styles.menuItem} ${styles.menuItemActive}`}
                        role="menuitem"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(p);
                        }}
                      >
                        <FiTrash2 size={14} />
                        Excluir
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </article>
  );
}

export default CharacterCard;