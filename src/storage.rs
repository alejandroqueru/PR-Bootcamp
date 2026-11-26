use soroban_sdk::{contracttype, Address, Env, Vec};

use crate::{errors::Error, types::Member};

const DAY_IN_LEDGERS: u32 = 17_280;
const TTL_THRESHOLD: u32 = 7 * DAY_IN_LEDGERS;
const TTL_EXTEND_TO: u32 = 30 * DAY_IN_LEDGERS;

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Admin,
    Token,
    Distribution,
    TotalTipped,
    Balance(Address),
}

pub fn extend_instance_ttl(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
}

pub fn set_admin(env: &Env, admin: &Address) {
    env.storage().instance().set(&DataKey::Admin, admin);
}

pub fn get_admin(env: &Env) -> Result<Address, Error> {
    env.storage()
        .instance()
        .get(&DataKey::Admin)
        .ok_or(Error::NotInitialized)
}

pub fn set_token(env: &Env, token: &Address) {
    env.storage().instance().set(&DataKey::Token, token);
}

pub fn get_token(env: &Env) -> Result<Address, Error> {
    env.storage()
        .instance()
        .get(&DataKey::Token)
        .ok_or(Error::NotInitialized)
}

pub fn set_distribution(env: &Env, members: &Vec<Member>) {
    env.storage()
        .instance()
        .set(&DataKey::Distribution, members);
}

pub fn get_distribution(env: &Env) -> Option<Vec<Member>> {
    env.storage().instance().get(&DataKey::Distribution)
}

pub fn set_total_tipped(env: &Env, total: i128) {
    env.storage().instance().set(&DataKey::TotalTipped, &total);
}

pub fn get_total_tipped(env: &Env) -> i128 {
    env.storage()
        .instance()
        .get(&DataKey::TotalTipped)
        .unwrap_or(0)
}

pub fn get_balance(env: &Env, member: &Address) -> i128 {
    let key = DataKey::Balance(member.clone());
    let storage = env.storage().persistent();
    let balance = storage.get(&key).unwrap_or(0);
    if balance > 0 {
        storage.extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND_TO);
    }
    balance
}

pub fn set_balance(env: &Env, member: &Address, balance: i128) {
    let key = DataKey::Balance(member.clone());
    let storage = env.storage().persistent();
    if balance == 0 {
        storage.remove(&key);
    } else {
        storage.set(&key, &balance);
        storage.extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND_TO);
    }
}

#[cfg(test)]
pub(crate) mod test_access {
    use soroban_sdk::{
        testutils::storage::{Instance as _, Persistent as _},
        Address, Env,
    };

    use super::{DataKey, TTL_EXTEND_TO};

    pub fn instance_ttl(env: &Env) -> u32 {
        env.storage().instance().get_ttl()
    }

    pub fn balance_ttl(env: &Env, member: &Address) -> u32 {
        env.storage()
            .persistent()
            .get_ttl(&DataKey::Balance(member.clone()))
    }

    pub fn has_balance_entry(env: &Env, member: &Address) -> bool {
        env.storage()
            .persistent()
            .has(&DataKey::Balance(member.clone()))
    }

    pub const EXPECTED_TTL: u32 = TTL_EXTEND_TO;
}
