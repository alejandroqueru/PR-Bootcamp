"use client";

import { useCallback, useEffect, useState } from "react";

import { POLL_INTERVAL_MS } from "@/lib/config";
import { getBalance, getDistribution, getTotalTipped, type Member } from "@/lib/contract";

export type MemberWithBalance = Member & { balance: bigint };

export type PoolState = {
  members: MemberWithBalance[];
  total: bigint;
  myBalance: bigint;
  loading: boolean;
  error: boolean;
};

const INITIAL: PoolState = { members: [], total: 0n, myBalance: 0n, loading: true, error: false };

function fingerprint(state: PoolState): string {
  const members = state.members.map((m) => `${m.address}:${m.shareBps}:${m.balance}`).join("|");
  return `${members}#${state.total}#${state.myBalance}#${state.loading}#${state.error}`;
}

export function usePool(myAddress: string | null) {
  const [state, setState] = useState<PoolState>(INITIAL);

  const refresh = useCallback(async () => {
    try {
      const [distribution, total] = await Promise.all([getDistribution(), getTotalTipped()]);
      const balances = await Promise.all(distribution.map((m) => getBalance(m.address)));
      const myBalance = myAddress ? await getBalance(myAddress) : 0n;
      const next: PoolState = {
        members: distribution.map((m, i) => ({ ...m, balance: balances[i] })),
        total,
        myBalance,
        loading: false,
        error: false,
      };
      setState((prev) => (fingerprint(prev) === fingerprint(next) ? prev : next));
    } catch {
      setState((prev) => ({ ...prev, loading: false, error: true }));
    }
  }, [myAddress]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first fetch on mount
    refresh();
    const id = setInterval(refresh, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [refresh]);

  return { ...state, refresh };
}
