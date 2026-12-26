// hooks/characters/useProfileCharacters.tsx
import type { Character } from "../../types/characters/characters";
import {
  getCharactersByUserId,
  getRecentCharacters,
  enrichCharactersWithViewCounts,
} from "../../services/characters/characters";
import { SearchFavoritesUser } from "../../services/social/socialService";
import { useEffect, useState, useCallback } from "react";

export type ProfileCharacterType = "meus-personagens" | "favoritos" | "recentes";

export interface ProfileCharacter extends Character {
  tipo_personagem?: string;
}

function normalizeFavorites(
  favData: Array<string | number | Partial<ProfileCharacter>> | null | undefined
): ProfileCharacter[] {
  if (!Array.isArray(favData)) return [];

  return favData.map((item) => {
    if (typeof item === "string") {
      return { public_id: item, id: 0 } as ProfileCharacter;
    }

    if (typeof item === "number") {
      return { id: item } as ProfileCharacter;
    }

    const publicId = typeof item.public_id === "string" ? item.public_id : undefined;
    const id = typeof item.id === "number" ? item.id : 0;

    return {
      ...item,
      ...(publicId ? { public_id: publicId } : {}),
      ...(id ? { id } : {}),
    } as ProfileCharacter;
  });
}

export function useProfileCharacters(
  type: ProfileCharacterType,
  usuarioId: number | null,
  abaAtiva?: string
) {
  const [characters, setCharacters] = useState<ProfileCharacter[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!usuarioId) {
      setCharacters([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      let data: ProfileCharacter[] = [];

      if (type === "meus-personagens") {
        data = await getCharactersByUserId(usuarioId);
      } else if (type === "favoritos") {
        const favData = await SearchFavoritesUser(usuarioId);
        data = await enrichCharactersWithViewCounts(normalizeFavorites(favData));
      } else {
        data = await getRecentCharacters(usuarioId);
      }

      setCharacters(data);
    } catch (err) {
      console.error(`Erro ao carregar ${type}:`, err);
      setCharacters([]);
    } finally {
      setLoading(false);
    }
  }, [type, usuarioId]);

  useEffect(() => {
    load();
  }, [load, abaAtiva]);

  useEffect(() => {
    if (type !== "favoritos" || !usuarioId) return;

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "favoritos_updated") {
        setTimeout(() => load(), 300);
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [type, usuarioId, load]);

  const removeCharacter = useCallback((characterId: number | string) => {
    setCharacters(prev => prev.filter(c => c.id !== characterId && c.public_id !== characterId));
  }, []);

  return { characters, loading, load, removeCharacter };
}