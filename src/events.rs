use soroban_sdk::{contractevent, Vec};

use crate::types::Member;

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct DistributionUpdated {
    pub members: Vec<Member>,
}
