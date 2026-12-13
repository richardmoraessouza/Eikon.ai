"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { FiEdit2, FiGlobe, FiLock, FiMoreVertical, FiTrash2, FiUsers } from "react-icons/fi";
import { useAuth } from "@/contexts/AuthContext/AuthContext";
import {
  deleteGroupCharacterService,
  getProfileGroupsService,
  updateGroupCharacterVisibilityService,
} from "@/services/groupCharacter/groupCharacterService";
import type { ProfileGroup } from "@/types/groupCharacter/groupCharacter";
import styles from "./ProfileGroupList.module.css";

interface ProfileGroupListProps {
  userId?: number | null;
  kind: "created" | "recent";
}

const emptyMessages = {
  created: "Este usuário ainda não criou nenhum grupo.",
  recent: "Este usuário ainda não conversou em grupos.",
};

// Display groups from profile APIs and navigate to group chat rather than solo-character chat.
export default function ProfileGroupList({ userId, kind }: ProfileGroupListProps) {
  const { usuarioId, token } = useAuth();
  const router = useRouter();
  const [loadedResult, setLoadedResult] = useState<{
    key: string;
    groups: ProfileGroup[];
    error: boolean;
  } | null>(null);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [privacyOverrides, setPrivacyOverrides] = useState<Record<number, boolean>>({});
  const [deletedGroupIds, setDeletedGroupIds] = useState<number[]>([]);
  const [actionError, setActionError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const requestKey = `${userId ?? "none"}:${kind}`;
  const canManageGroups = kind === "created" && userId != null && userId === usuarioId;

  useEffect(() => {
    if (!userId) return;

    const controller = new AbortController();

    getProfileGroupsService(userId, kind, controller.signal)
      .then((groups) => setLoadedResult({ key: requestKey, groups, error: false }))
      .catch((loadError: unknown) => {
        if (axios.isCancel(loadError) || controller.signal.aborted) return;
        setLoadedResult({ key: requestKey, groups: [], error: true });
      });

    return () => controller.abort();
  }, [kind, requestKey, userId]);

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

  const hasCurrentResult = loadedResult?.key === requestKey;
  const groups = hasCurrentResult ? loadedResult.groups : [];
  const visibleGroups = groups.filter((group) => !deletedGroupIds.includes(group.id));
  const loading = Boolean(userId) && !hasCurrentResult;
  const error = hasCurrentResult && loadedResult.error;

  if (loading) {
    return <p className={styles.status} role="status">Carregando grupos...</p>;
  }

  if (error) {
    return <p className={styles.status} role="alert">Não foi possível carregar os grupos. Tente novamente mais tarde.</p>;
  }

  if (visibleGroups.length === 0) {
    return (
      <>
        {actionError && <p className={styles.actionError} role="alert">{actionError}</p>}
        <div className={styles.emptyState}>
          <FiUsers size={30} aria-hidden="true" />
          <p>{emptyMessages[kind]}</p>
        </div>
      </>
    );
  }

  const handleTogglePrivacy = async (groupId: number) => {
    if (!token || !usuarioId) {
      router.replace("/login");
      return;
    }

    const currentPrivacy = privacyOverrides[groupId] ?? groups.find((group) => group.id === groupId)?.is_private ?? false;
    setActionError("");
    try {
      await updateGroupCharacterVisibilityService(groupId, !currentPrivacy);
      setPrivacyOverrides((current) => ({ ...current, [groupId]: !currentPrivacy }));
      setOpenMenuId(null);
    } catch (actionError) {
      console.error("Falha ao alterar privacidade do grupo:", actionError);
      setActionError("Não foi possível alterar a privacidade do grupo. Tente novamente.");
    }
  };

  const handleDelete = async (groupId: number, groupName: string) => {
    if (!token || !usuarioId) {
      router.replace("/login");
      return;
    }
    if (!window.confirm(`Tem certeza que deseja excluir "${groupName}"? As conversas desse grupo também serão removidas.`)) return;

    setActionError("");
    try {
      await deleteGroupCharacterService(groupId);
      setDeletedGroupIds((current) => [...current, groupId]);
      setOpenMenuId(null);
    } catch (actionError) {
      console.error("Falha ao excluir grupo:", actionError);
      setActionError("Não foi possível excluir o grupo. Tente novamente.");
    }
  };

  return (
    <>
      {actionError && <p className={styles.actionError} role="alert">{actionError}</p>}
      <div className={styles.list}>
        {visibleGroups.map((group) => {
          const menuOpen = openMenuId === group.id;
          const isPrivate = privacyOverrides[group.id] ?? group.is_private;

          return (
            <article className={styles.group} key={group.id}>
              <Link className={styles.groupLink} href={`/group/${group.id}`}>
                <div className={styles.avatar}>
                  <Image
                    src={group.image_url || "/image/group_without_a_photo.jpg"}
                    alt=""
                    width={56}
                    height={56}
                    unoptimized
                  />
                </div>
                <div className={styles.details}>
                  <strong className={styles.name}>{group.name_group}</strong>
                  {group.describe_group && <span className={styles.description}>{group.describe_group}</span>}
                </div>
                {kind === "created" && isPrivate && (
                  <span className={styles.private} aria-label="Grupo privado" title="Grupo privado">
                    <FiLock size={14} aria-hidden="true" />
                  </span>
                )}
              </Link>
              {canManageGroups && (
                <div className={styles.menuWrapper} ref={menuOpen ? menuRef : undefined}>
                  <button
                    type="button"
                    className={styles.actionButton}
                    aria-label={`Opções de ${group.name_group}`}
                    aria-expanded={menuOpen}
                    onClick={() => setOpenMenuId(menuOpen ? null : group.id)}
                  >
                    <FiMoreVertical size={17} />
                  </button>
                  {menuOpen && (
                    <div className={styles.menuDropdown} role="menu">
                      <button
                        type="button"
                        className={styles.menuItem}
                        role="menuitem"
                        onClick={() => {
                          setOpenMenuId(null);
                          router.push(`/create_group?edit=${group.id}`);
                        }}
                      >
                        <FiEdit2 size={14} />
                        Editar
                      </button>
                      <button
                        type="button"
                        className={styles.menuItem}
                        role="menuitem"
                        onClick={() => handleTogglePrivacy(group.id)}
                      >
                        {isPrivate ? <FiGlobe size={14} /> : <FiLock size={14} />}
                        {isPrivate ? "Tornar público" : "Tornar privado"}
                      </button>
                      <button
                        type="button"
                        className={`${styles.menuItem} ${styles.menuItemDanger}`}
                        role="menuitem"
                        onClick={() => handleDelete(group.id, group.name_group)}
                      >
                        <FiTrash2 size={14} />
                        Excluir
                      </button>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
