import { useQuery } from "@tanstack/react-query";
import { getGame, listGames } from "@/lib/appData";

export function useGames() {
  return useQuery({
    queryKey: ["games"],
    queryFn: listGames,
  });
}

export function useGame(gameId) {
  return useQuery({
    queryKey: ["game", gameId],
    queryFn: () => getGame(gameId),
    enabled: Boolean(gameId),
  });
}