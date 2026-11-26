use soroban_sdk::contracterror;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    InvalidAmount = 1,
    DistributionNotSet = 2,
    EmptyDistribution = 3,
    TooManyMembers = 4,
    InvalidShare = 5,
    InvalidTotalShares = 6,
    DuplicateMember = 7,
    NothingToWithdraw = 8,
    Overflow = 9,
    NotInitialized = 10,
}
