use soroban_sdk::{contract, contractimpl, token::TokenClient, Address, Env, Vec};

use crate::{
    distribution,
    errors::Error,
    events::{DistributionUpdated, TipCredited, TipReceived, Withdrawn},
    storage,
    types::Member,
};

#[contract]
pub struct PropinaJusta;

#[contractimpl]
impl PropinaJusta {
    pub fn __constructor(env: Env, admin: Address, token: Address) {
        storage::set_admin(&env, &admin);
        storage::set_token(&env, &token);
        storage::extend_instance_ttl(&env);
    }

    pub fn set_distribution(env: Env, members: Vec<Member>) -> Result<(), Error> {
        storage::get_admin(&env)?.require_auth();
        distribution::validate(&members)?;

        storage::set_distribution(&env, &members);
        storage::extend_instance_ttl(&env);

        DistributionUpdated { members }.publish(&env);
        Ok(())
    }

    pub fn tip(env: Env, from: Address, amount: i128) -> Result<(), Error> {
        from.require_auth();
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        let members = storage::get_distribution(&env).ok_or(Error::DistributionNotSet)?;
        let shares = distribution::split(&env, &members, amount)?;

        token_client(&env)?.transfer(&from, env.current_contract_address(), &amount);

        for (member, share) in members.iter().zip(shares.iter()) {
            credit(&env, &member.address, share)?;
        }

        let total = storage::get_total_tipped(&env)
            .checked_add(amount)
            .ok_or(Error::Overflow)?;
        storage::set_total_tipped(&env, total);
        storage::extend_instance_ttl(&env);

        TipReceived { from, amount }.publish(&env);
        Ok(())
    }

    pub fn withdraw(env: Env, member: Address) -> Result<i128, Error> {
        member.require_auth();

        let amount = storage::get_balance(&env, &member);
        if amount == 0 {
            return Err(Error::NothingToWithdraw);
        }

        storage::set_balance(&env, &member, 0);
        token_client(&env)?.transfer(&env.current_contract_address(), &member, &amount);
        storage::extend_instance_ttl(&env);

        Withdrawn { member, amount }.publish(&env);
        Ok(amount)
    }

    pub fn balance(env: Env, member: Address) -> i128 {
        storage::get_balance(&env, &member)
    }

    pub fn distribution(env: Env) -> Vec<Member> {
        storage::get_distribution(&env).unwrap_or_else(|| Vec::new(&env))
    }

    pub fn total_tipped(env: Env) -> i128 {
        storage::get_total_tipped(&env)
    }

    pub fn admin(env: Env) -> Result<Address, Error> {
        storage::get_admin(&env)
    }

    pub fn token(env: Env) -> Result<Address, Error> {
        storage::get_token(&env)
    }
}

fn token_client(env: &Env) -> Result<TokenClient<'_>, Error> {
    Ok(TokenClient::new(env, &storage::get_token(env)?))
}

fn credit(env: &Env, member: &Address, amount: i128) -> Result<(), Error> {
    if amount == 0 {
        return Ok(());
    }
    let balance = storage::get_balance(env, member)
        .checked_add(amount)
        .ok_or(Error::Overflow)?;
    storage::set_balance(env, member, balance);

    TipCredited {
        member: member.clone(),
        amount,
    }
    .publish(env);
    Ok(())
}
