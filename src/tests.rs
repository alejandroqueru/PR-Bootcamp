use soroban_sdk::{
    testutils::Address as _,
    token::{StellarAssetClient, TokenClient},
    Address, Env,
};

use crate::{PropinaJusta, PropinaJustaClient};

struct Restaurante {
    env: Env,
    bote: PropinaJustaClient<'static>,
    token: TokenClient<'static>,
    admin: Address,
    cliente: Address,
    salonera: Address,
    cocinero: Address,
    bartender: Address,
}

const SALDO_INICIAL_CLIENTE: i128 = 1_000;

impl Restaurante {
    fn sin_reparto() -> Self {
        let env = Env::default();
        env.mock_all_auths();

        let admin = Address::generate(&env);
        let token_admin = Address::generate(&env);
        let token_address = env
            .register_stellar_asset_contract_v2(token_admin)
            .address();

        let bote_address = env.register(PropinaJusta, (&admin, &token_address));
        let cliente = Address::generate(&env);
        StellarAssetClient::new(&env, &token_address).mint(&cliente, &SALDO_INICIAL_CLIENTE);

        Restaurante {
            bote: PropinaJustaClient::new(&env, &bote_address),
            token: TokenClient::new(&env, &token_address),
            admin,
            cliente,
            salonera: Address::generate(&env),
            cocinero: Address::generate(&env),
            bartender: Address::generate(&env),
            env,
        }
    }
}

#[test]
fn el_constructor_guarda_admin_y_token() {
    let r = Restaurante::sin_reparto();

    assert_eq!(r.bote.admin(), r.admin);
    assert_eq!(r.bote.token(), r.token.address);
}
