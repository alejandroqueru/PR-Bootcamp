use soroban_sdk::{contract, contractimpl, Address, Env};

use crate::storage;

#[contract]
pub struct PropinaJusta;

#[contractimpl]
impl PropinaJusta {
    pub fn __constructor(env: Env, admin: Address, token: Address) {
        storage::set_admin(&env, &admin);
        storage::set_token(&env, &token);
    }

    pub fn admin(env: Env) -> Address {
        storage::get_admin(&env)
    }

    pub fn token(env: Env) -> Address {
        storage::get_token(&env)
    }
}
