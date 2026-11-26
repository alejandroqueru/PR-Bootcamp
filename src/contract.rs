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
}
