# Pause with an msig recovery path

Educational guard: admin pauses user transfers; admin **or** the stored recovery name unpauses. The default name is `eosio.msig`. A custom name replaces it. The recovery name cannot pause. The string is not a live multisig. No balances move.

| Doc | Role |
| --- | --- |
| [EDUCATION.md](EDUCATION.md) | Beginner → masterclass |
| [WORKED-EXAMPLES.md](WORKED-EXAMPLES.md) | Pause / unpause tables |
| [TIPS.md](TIPS.md) | Deadlock and coverage |
| [SECURITY.md](SECURITY.md) | Gaps |
| [SOURCES.md](SOURCES.md) | eosio.msig |

```bash
npm test
```

MIT — Pixel Journey


## C++ Smart Contract (`contracts/src/px_pause_guard.cpp`)

This repository now includes a compiling Antelope / WAX C++17 contract (`px_pause_guard`) built deterministically in CI via `waxteam/cdt:v5.0.3wax02-v4.1.0`.

- **Status**: Educational example — not deployed on WAX mainnet and not audited.

### Actions & Permission Design

- `init(admin, msig, guardian_perm, token_contract, token_symbol)`: Stores the singleton guard config, enforcing `admin != msig`.
- `pause(reason)`: Demonstrates Antelope **custom permissions** via `require_auth(permission_level{cfg.admin, cfg.guardian_perm})`. You can link a dedicated low-privilege key to `pause` using `eosio::linkauth` so an incident watchtower can halt deposits without holding full `active` authority.
- `unpause()`: Accepts either `admin` or `msig` (e.g., an `eosio.msig`-governed multisig account) so a compromised or lost admin key cannot permanently deadlock recovery.
- `on_transfer`: Verifies `get_first_receiver() == cfg.token_contract` and rejects incoming transfers while `paused == true`.

### Common Misconceptions

- **"A pause button should also block user withdrawals."** Usually dangerous. Pausing *new deposits/swaps* while keeping emergency withdrawals open reduces blast radius without trapping user funds.
- **"A guardian watchtower needs the `active` key to call `pause`."** False. Antelope's native `updateauth` + `linkauth` lets you scope a key to a single action (`pause`) and nothing else.

### Read More

- [WAX Developer Docs — Permissions & `linkauth`](https://docs.wax.io/build/dapp-development/smart-contract-quickstart/)
- [Antelope `eosio.msig` & Authorization](https://docs.antelope.io/)
