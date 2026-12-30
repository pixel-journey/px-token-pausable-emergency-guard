/**
 * Educational pause / unpause action shapes for a pausable FT.
 * Does not broadcast. Does not call eosio.msig.
 *
 * Host should still run pure pause()/unpause() gates before packing.
 * Recovery unpause by the msig *account* usually arrives via eosio.msig::exec
 * after a proposal — see the msig simulator lab.
 */

import type { GuardState } from "./pause.ts";
import { assertName } from "./pause.ts";

export type Auth = { actor: string; permission: string };

export type ChainAction = {
  account: string;
  name: string;
  authorization: Auth[];
  data: Record<string, unknown>;
};

export function buildPauseAction(input: {
  contract: string;
  state: GuardState;
  caller: string;
  permission?: string;
}):
  | { ok: false; reason: string }
  | { ok: true; actions: ChainAction[]; executed: false; notes: string[] } {
  try {
    assertName(input.contract);
    assertName(input.caller);
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : "bad name" };
  }
  if (input.caller !== input.state.admin) {
    return { ok: false, reason: "only admin may pause" };
  }
  if (input.state.paused) {
    return { ok: false, reason: "already paused" };
  }
  if (input.caller === input.state.msig) {
    return { ok: false, reason: "recovery name cannot pause" };
  }

  return {
    ok: true,
    executed: false,
    notes: [
      "Only the admin account may authorize pause.",
      "msig string is a recovery actor name, not a live proposal.",
    ],
    actions: [
      {
        account: input.contract,
        name: "pause",
        authorization: [
          {
            actor: input.caller,
            permission: input.permission ?? "active",
          },
        ],
        data: {},
      },
    ],
  };
}

export function buildUnpauseAction(input: {
  contract: string;
  state: GuardState;
  caller: string;
  permission?: string;
}):
  | { ok: false; reason: string }
  | { ok: true; actions: ChainAction[]; executed: false; notes: string[] } {
  try {
    assertName(input.contract);
    assertName(input.caller);
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : "bad name" };
  }
  if (input.caller !== input.state.admin && input.caller !== input.state.msig) {
    return { ok: false, reason: "only admin or msig may unpause" };
  }
  if (!input.state.paused) {
    return { ok: false, reason: "not paused" };
  }

  const viaRecovery = input.caller === input.state.msig;

  return {
    ok: true,
    executed: false,
    notes: viaRecovery
      ? [
          "Recovery path: caller is the stored msig account name.",
          "In production this often arrives as the *inner* action of eosio.msig::exec.",
          "Build the outer propose/approve/exec in the msig simulator lab.",
        ]
      : ["Admin unpause path."],
    actions: [
      {
        account: input.contract,
        name: "unpause",
        authorization: [
          {
            actor: input.caller,
            permission: input.permission ?? "active",
          },
        ],
        data: {},
      },
    ],
  };
}

/** msig may unpause; msig may not pause. */
export function recoveryCannotPause(): true {
  return true;
}
