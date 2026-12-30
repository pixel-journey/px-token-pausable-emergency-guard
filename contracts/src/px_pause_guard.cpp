#include <eosio/asset.hpp>
#include <eosio/eosio.hpp>
#include <eosio/singleton.hpp>
#include <string>

using namespace eosio;

/**
 * Educational pausable emergency guard contract for WAX / Antelope.
 *
 * Teaches:
 * - Singleton pause state (admin, msig recovery account, custom guardian permission)
 * - Custom permission authorization via require_auth(permission_level{admin, guardian_perm})
 *   so an automated watchtower can call pause() via linkauth without holding full active authority
 * - eosio.msig recovery path on unpause() so losing the admin key cannot permanently brick the contract
 * - Strict get_first_receiver() verification in [[eosio::on_notify("*::transfer")]]
 *
 * Educational example — not deployed on mainnet and not audited.
 */
CONTRACT px_pause_guard : public contract {
public:
    using contract::contract;

    struct [[eosio::table]] guard_config {
        name admin;
        name msig;
        name guardian_perm; // e.g. "pause"_n linked via eosio::linkauth
        name token_contract;
        symbol token_symbol;
        bool paused = false;
        uint64_t accepted_count = 0;
    };

    using config_singleton = singleton<"guard"_n, guard_config>;

    [[eosio::action]]
    void init(
        const name& admin,
        const name& msig,
        const name& guardian_perm,
        const name& token_contract,
        const symbol& token_symbol
    ) {
        require_auth(get_self());
        check(is_account(admin), "admin account does not exist");
        check(is_account(msig), "msig account does not exist");
        check(admin != msig, "admin and msig must differ");
        check(guardian_perm.value != 0, "guardian_perm must be non-empty");
        check(is_account(token_contract), "token contract does not exist");
        check(token_symbol.is_valid(), "invalid token symbol");

        config_singleton cs(get_self(), get_self().value);
        check(!cs.exists(), "guard already initialized");

        guard_config cfg{};
        cfg.admin = admin;
        cfg.msig = msig;
        cfg.guardian_perm = guardian_perm;
        cfg.token_contract = token_contract;
        cfg.token_symbol = token_symbol;
        cfg.paused = false;
        cs.set(cfg, get_self());
    }

    // Fast emergency pause: accepts either admin's full active authority OR the custom linked guardian permission.
    [[eosio::action]]
    void pause(const std::string& reason) {
        check(reason.size() <= 128, "reason too long");
        config_singleton cs(get_self(), get_self().value);
        check(cs.exists(), "guard not initialized");
        auto cfg = cs.get();

        if (!has_auth(cfg.admin)) {
            require_auth(permission_level{cfg.admin, cfg.guardian_perm});
        }
        check(!cfg.paused, "already paused");

        cfg.paused = true;
        cs.set(cfg, get_self());
    }

    // Recovery-safe unpause: admin OR msig (e.g. eosio.msig-governed council account) may unpause.
    // Prevents single-key deadlock if the admin key is rotated or lost.
    [[eosio::action]]
    void unpause() {
        config_singleton cs(get_self(), get_self().value);
        check(cs.exists(), "guard not initialized");
        auto cfg = cs.get();

        check(has_auth(cfg.admin) || has_auth(cfg.msig), "requires admin or msig authority");
        check(cfg.paused, "not paused");

        cfg.paused = false;
        cs.set(cfg, get_self());
    }

    // Incoming transfer gate: rejects deposits while paused and verifies token contract origin.
    [[eosio::on_notify("*::transfer")]]
    void on_transfer(const name& from, const name& to, const asset& quantity, const std::string& memo) {
        if (from == get_self() || to != get_self()) return;

        config_singleton cs(get_self(), get_self().value);
        check(cs.exists(), "guard not initialized");
        auto cfg = cs.get();

        check(get_first_receiver() == cfg.token_contract, "unexpected token contract");
        check(quantity.symbol == cfg.token_symbol, "symbol mismatch");
        check(quantity.amount > 0, "amount must be positive");
        check(!cfg.paused, "transfers are paused by emergency guard");

        cfg.accepted_count += 1;
        cs.set(cfg, get_self());
    }
};
