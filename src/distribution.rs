use soroban_sdk::Vec;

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
    for member in members.iter() {
        if member.share_bps == 0 {
            return Err(Error::InvalidShare);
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
