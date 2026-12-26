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
  created: "This user hasn't created any groups yet.",
  recent: "This user hasn't chatted in any groups yet.",
};

// Display groups from profile APIs and navigate to group chat rather than solo-character chat.
export default function ProfileGroupList({ userId, kind }: ProfileGroupListProps) {
  const { usuarioId } = useAuth();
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
    return <p className={styles.status} role="alert">Could not load groups. Try again later.</p>;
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

  const handleTogglePrivacy = async (groupId: number, groupPublicId: string) => {
    if (!canManageGroups) {
      router.replace("/login");
      return;
    }

    const currentPrivacy = privacyOverrides[groupId] ?? groups.find((group) => group.id === groupId)?.is_private ?? false;
    setActionError("");
    try {
      await updateGroupCharacterVisibilityService(groupPublicId, !currentPrivacy);
      setPrivacyOverrides((current) => ({ ...current, [groupId]: !currentPrivacy }));
      setOpenMenuId(null);
    } catch (actionError) {
      console.error("Falha ao alterar privacidade do grupo:", actionError);
      setActionError("Could not change the group's privacy. Try again.");
    }
  };

  const handleDelete = async (groupId: number, groupPublicId: string, groupName: string) => {
    if (!canManageGroups) {
      router.replace("/login");
      return;
    }
    if (!window.confirm(`Are you sure you want to delete "${groupName}"? This group's conversations will also be removed.`)) return;

    setActionError("");
    try {
      await deleteGroupCharacterService(groupPublicId);
      setDeletedGroupIds((current) => [...current, groupId]);
      setOpenMenuId(null);
    } catch (actionError) {
      console.error("Falha ao excluir grupo:", actionError);
      setActionError("Could not delete the group. Try again.");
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
              <Link className={styles.groupLink} href={`/group/${group.public_id}`}>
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
                  <span className={styles.private} aria-label="Private group" title="Private group">
                    <FiLock size={14} aria-hidden="true" />
                  </span>
                )}
              </Link>
              {canManageGroups && (
                <div className={styles.menuWrapper} ref={menuOpen ? menuRef : undefined}>
                  <button
                    type="button"
                    className={styles.actionButton}
                    aria-label={`Options for ${group.name_group}`}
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
                          router.push(`/create_group?edit=${group.public_id}`);
                        }}
                      >
                        <FiEdit2 size={14} />
                        Editar
                      </button>
                      <button
                        type="button"
                        className={styles.menuItem}
                        role="menuitem"
                        onClick={() => handleTogglePrivacy(group.id, group.public_id)}
                      >
                        {isPrivate ? <FiGlobe size={14} /> : <FiLock size={14} />}
                        {isPrivate ? "Make public" : "Make private"}
                      </button>
                      <button
                        type="button"
                        className={`${styles.menuItem} ${styles.menuItemDanger}`}
                        role="menuitem"
                        onClick={() => handleDelete(group.id, group.public_id, group.name_group)}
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
