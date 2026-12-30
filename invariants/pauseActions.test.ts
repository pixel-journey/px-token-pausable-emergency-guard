import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createGuard, pause } from "./pause.ts";
import {
  buildPauseAction,
  buildUnpauseAction,
  recoveryCannotPause,
} from "./pauseActions.ts";

describe("pauseActions", () => {
  it("allows admin pause and admin/msig unpause", () => {
    const state = createGuard("tokenadmin", "eosio.msig");

    const p = buildPauseAction({
      contract: "token.pxj",
      state,
      caller: "tokenadmin",
    });
    assert.equal(p.ok, true);
    if (p.ok) {
      assert.equal(p.actions[0].name, "pause");
      assert.equal(p.executed, false);
    }

    assert.equal(
      buildPauseAction({
        contract: "token.pxj",
        state,
        caller: "eosio.msig",
      }).ok
    , false);

    const paused = pause(state, "tokenadmin");
    const u = buildUnpauseAction({
      contract: "token.pxj",
      state: paused,
      caller: "eosio.msig",
    });
    assert.equal(u.ok, true);
    if (u.ok) {
      assert.equal(u.actions[0].name, "unpause");
      assert.equal(u.notes.some((n) => n.includes("msig")), true);
    }

    assert.equal(recoveryCannotPause(), true);
  });
});
