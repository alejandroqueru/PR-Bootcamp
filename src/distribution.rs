use soroban_sdk::{Env, Vec};

use crate::{errors::Error, types::Member};

pub const TOTAL_BPS: u32 = 10_000;

pub const MAX_MEMBERS: u32 = 20;

pub fn validate(members: &Vec<Member>) -> Result<(), Error> {
    if members.is_empty() {
        return Err(Error::EmptyDistribution);
    }
    if members.len() > MAX_MEMBERS {
        return Err(Error::TooManyMembers);
    }

    let mut total_bps: u32 = 0;
    for (index, member) in members.iter().enumerate() {
        if member.share_bps == 0 {
            return Err(Error::InvalidShare);
        }
        if appears_before(members, index as u32, &member) {
            return Err(Error::DuplicateMember);
        }
        total_bps = total_bps
            .checked_add(member.share_bps)
            .ok_or(Error::InvalidTotalShares)?;
    }

    if total_bps != TOTAL_BPS {
        return Err(Error::InvalidTotalShares);
    }
    Ok(())
}

pub fn split(env: &Env, members: &Vec<Member>, amount: i128) -> Result<Vec<i128>, Error> {
    let mut shares = Vec::new(env);
    let mut assigned: i128 = 0;

    for member in members.iter() {
        let share = amount
            .checked_mul(member.share_bps as i128)
            .ok_or(Error::Overflow)?
            / TOTAL_BPS as i128;
        assigned = assigned.checked_add(share).ok_or(Error::Overflow)?;
        shares.push_back(share);
    }

    let remainder = amount - assigned;
    if remainder > 0 {
        let first = shares.get(0).unwrap_or(0);
        shares.set(0, first + remainder);
    }
    Ok(shares)
}

fn appears_before(members: &Vec<Member>, index: u32, member: &Member) -> bool {
    members
        .iter()
        .take(index as usize)
        .any(|previous| previous.address == member.address)
}
