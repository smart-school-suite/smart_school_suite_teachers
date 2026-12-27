import { useQuery } from "@tanstack/react-query";
import { getAccountActivation } from "../../../services/account";

/** The teacher's account activation, for the card in Settings. */
export const useAccountActivation = (teacherId) =>
  useQuery({
    queryKey: ["account-activation", teacherId],
    queryFn: getAccountActivation,
    enabled: !!teacherId,
    staleTime: 5 * 60 * 1000,
  });
