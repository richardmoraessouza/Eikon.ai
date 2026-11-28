"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import axios from "axios";
import { FiLock, FiUsers } from "react-icons/fi";
import { getProfileGroupsService } from "@/services/groupCharacter/groupCharacterService";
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
  const [loadedResult, setLoadedResult] = useState<{
    key: string;
    groups: ProfileGroup[];
    error: boolean;
  } | null>(null);
  const requestKey = `${userId ?? "none"}:${kind}`;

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

  const hasCurrentResult = loadedResult?.key === requestKey;
  const groups = hasCurrentResult ? loadedResult.groups : [];
  const loading = Boolean(userId) && !hasCurrentResult;
  const error = hasCurrentResult && loadedResult.error;

  if (loading) {
    return <p className={styles.status} role="status">Carregando grupos...</p>;
  }

  if (error) {
    return <p className={styles.status} role="alert">Não foi possível carregar os grupos. Tente novamente mais tarde.</p>;
  }

  if (groups.length === 0) {
    return (
      <div className={styles.emptyState}>
        <FiUsers size={30} aria-hidden="true" />
        <p>{emptyMessages[kind]}</p>
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {groups.map((group) => (
        <Link className={styles.group} href={`/group/${group.id}`} key={group.id}>
          <div className={styles.avatar}>
            <Image
              src={group.image_url || "/image/semPerfil.jpg"}
              alt=""
              width={56}
              height={56}
              unoptimized
            />
          </div>
          <div className={styles.details}>
          </div>
          {group.is_private && (
            <span className={styles.private} aria-label="Grupo privado" title="Grupo privado">
              <FiLock size={14} aria-hidden="true" />
            </span>
          )}
        </Link>
      ))}
    </div>
  );
}
