import { useState, useEffect, useCallback } from "react";
import { getDailyMissions, claimMissionService, getUserXpService, getUserLevelService } from "@/services/missions/missionsService";
import { useAuth } from "@/contexts/AuthContext/AuthContext";
import type { DailyMission } from "../../types/missions/missions";

export function useMissions(usuarioId: number | undefined) {
  const { token } = useAuth();
  const [missionState, setMissionState] = useState<{
    usuarioId: number | undefined;
    missions: DailyMission[];
    loading: boolean;
    error: string | null;
  }>(() => ({
    usuarioId,
    missions: [],
    loading: usuarioId != null,
    error: null,
  }));

  const hasValidUserId = usuarioId != null && !Number.isNaN(usuarioId);
  const missions = hasValidUserId && missionState.usuarioId === usuarioId
    ? missionState.missions
    : [];
  const loading = hasValidUserId &&
    (missionState.usuarioId !== usuarioId || missionState.loading);
  const error = hasValidUserId && missionState.usuarioId === usuarioId
    ? missionState.error
    : null;

  useEffect(() => {
    if (usuarioId == null || Number.isNaN(usuarioId)) return;

    let active = true;
    const id = usuarioId;

    getDailyMissions(id, token ?? undefined).then((data) => {
      if (active) {
        setMissionState({ usuarioId: id, missions: data, loading: false, error: null });
      }
    }).catch((err) => {
      console.error("Error loading daily missions hook:", err);
      if (active) {
        setMissionState({
          usuarioId: id,
          missions: [],
          loading: false,
          error: "Could not load daily missions.",
        });
      }
    });

    return () => {
      active = false;
    };
  }, [usuarioId, token]);

  const refreshMissions = useCallback(async () => {
    if (usuarioId == null || Number.isNaN(usuarioId)) return;

    const id = usuarioId;
    try {
      const data = await getDailyMissions(id, token ?? undefined);
      setMissionState({ usuarioId: id, missions: data, loading: false, error: null });
    } catch (err) {
      console.error("Error refreshing daily missions hook:", err);
      setMissionState({
        usuarioId: id,
        missions: [],
        loading: false,
        error: "Could not load daily missions.",
      });
    }
  }, [usuarioId, token]);

  // Fetch current level of a user by ID
  const getUserLevel = useCallback(async (usuarioId: number) => {
    return await getUserLevelService(usuarioId, token ?? undefined);
  }, [token]);

  // Fetch current total XP of a user by ID
  const getUserXp = useCallback(async (usuarioId: number) => {
    return await getUserXpService(usuarioId, token ?? undefined);
  }, [token]);

  const claimMission = useCallback(
    async (missionId: number) => {
      return await claimMissionService(missionId, token ?? undefined);
    },
    [token]
  );

  return { missions, loading, error, getUserLevel, getUserXp, claimMission, refreshMissions };
}
