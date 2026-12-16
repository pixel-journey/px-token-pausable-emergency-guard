# Worked examples — pausable transfer gate

Admin `tokenadmin`, default msig `eosio.msig`. Admin and msig **must differ** on create.

## Pause / unpause

| Actor | Action | Result |
| --- | --- | --- |
| tokenadmin | pause | paused true |
| eosio.msig | unpause | paused false |
| tokenadmin | unpause | also allowed |
| alice | pause | only admin may pause |
| eosio.msig | pause | only admin may pause |
| alice | unpause | admin or msig |
| tokenadmin | pause twice | already paused |
| tokenadmin | unpause while live | not paused |

`createGuard("eosio.msig")` throws. The default second name is already `eosio.msig`.

## A different recovery name

`createGuard("tokenadmin", "recover.msig")` then pause. `eosio.msig` cannot unpause. `recover.msig` can. The string in the default is not special once you pass another name.

`pause` returns a new object. The one you passed in stays unpaused.

## transferGate

Live: alice→bob amount 1 ok. Paused: throws `paused`. Amount 0 → positive. Amount -1 → positive. Self-transfer → must differ.

Paused and amount 0 still throws `positive`. The amount check runs before the flag. A paused self-transfer throws `must differ` for the same reason.

`Tokenadmin` is not an account name in this lab. The charset is `a-z`, `1-5`, and `.`, length 1–12, and it cannot start or end with a dot.

## Composition timeline

1. Two live transfers → `okTransfers` 2.
2. Pause → further transfer refused; count stays 2.
3. Alice cannot unpause; **eosio.msig** unpauses.
4. Third transfer succeeds; paused false.

Admin-only pause/unpause path also works without msig. Failed pauses never increment `okTransfers`.

No token balances in this lab — only the emergency gate. Calling `unpause` with the string `eosio.msig` is not a multisig proposal.
