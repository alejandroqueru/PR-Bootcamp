use soroban_sdk::{contractevent, Address, Vec};

use crate::types::Member;

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct DistributionUpdated {
    pub members: Vec<Member>,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TipReceived {
    #[topic]
    pub from: Address,
    pub amount: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TipCredited {
    #[topic]
    pub member: Address,
    pub amount: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Withdrawn {
    #[topic]
    pub member: Address,
    pub amount: i128,
}
