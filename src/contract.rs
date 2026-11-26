use soroban_sdk::{contract, contractimpl, Address, Env, Vec};

use crate::{distribution, errors::Error, events::DistributionUpdated, storage, types::Member};

#[contract]
pub struct PropinaJusta;

#[contractimpl]
impl PropinaJusta {
    pub fn __constructor(env: Env, admin: Address, token: Address) {
        storage::set_admin(&env, &admin);
        storage::set_token(&env, &token);
    }

    pub fn set_distribution(env: Env, members: Vec<Member>) -> Result<(), Error> {
        storage::get_admin(&env).require_auth();
        distribution::validate(&members)?;

        storage::set_distribution(&env, &members);
        storage::extend_instance_ttl(&env);

        DistributionUpdated { members }.publish(&env);
        Ok(())
    }

    pub fn distribution(env: Env) -> Vec<Member> {
        storage::get_distribution(&env).unwrap_or_else(|| Vec::new(&env))
    }

    pub fn admin(env: Env) -> Address {
        storage::get_admin(&env)
    }

    pub fn token(env: Env) -> Address {
        storage::get_token(&env)
    }
}
