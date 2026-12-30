# pause / unpause (unsigned)

> **Trust:** `educational-reference`. `invariants/pauseActions.ts` does not broadcast.

| Pure engine | Wire shape |
| --- | --- |
| `pause` | `buildPauseAction` (admin only) |
| `unpause` | `buildUnpauseAction` (admin **or** recovery name) |

**Recovery path**

- Stored name defaults to `eosio.msig` (customizable, must differ from admin).
- Recovery **cannot** pause.
- Production recovery often wraps `unpause` as the **inner** action of `eosio.msig::exec` after propose/approve — see [wax-multi-sig-proposal-builder-and-simulator](https://github.com/pixel-journey/wax-multi-sig-proposal-builder-and-simulator).

```ts
const built = buildPauseAction({
  contract: "token.pxj",
  state,
  caller: "tokenadmin",
});
```

## What this page will not claim

- That the recovery string is a live proposal.
- Automatic msig threshold math (use the msig lab).
- A broadcast from this repository.
