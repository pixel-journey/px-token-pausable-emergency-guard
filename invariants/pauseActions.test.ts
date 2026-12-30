import { describe, expect, it } from "vitest";
import { createGuard, pause } from "./pause";
import {
  buildPauseAction,
  buildUnpauseAction,
  recoveryCannotPause,
} from "./pauseActions";

describe("pauseActions", () => {
  it("allows admin pause and admin/msig unpause", () => {
    const state = createGuard("tokenadmin", "eosio.msig");

    const p = buildPauseAction({
      contract: "token.pxj",
      state,
      caller: "tokenadmin",
    });
    expect(p.ok).toBe(true);
    if (p.ok) {
      expect(p.actions[0].name).toBe("pause");
      expect(p.executed).toBe(false);
    }

    expect(
      buildPauseAction({
        contract: "token.pxj",
        state,
        caller: "eosio.msig",
      }).ok
    ).toBe(false);

    const paused = pause(state, "tokenadmin");
    const u = buildUnpauseAction({
      contract: "token.pxj",
      state: paused,
      caller: "eosio.msig",
    });
    expect(u.ok).toBe(true);
    if (u.ok) {
      expect(u.actions[0].name).toBe("unpause");
      expect(u.notes.some((n) => n.includes("msig"))).toBe(true);
    }

    expect(recoveryCannotPause()).toBe(true);
  });
});
