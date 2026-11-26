extern crate std;

use soroban_sdk::{
    testutils::{Address as _, Events as _},
    token::{StellarAssetClient, TokenClient},
    vec, Address, Env, Event, Vec,
};

use crate::{
    distribution::{self, MAX_MEMBERS, TOTAL_BPS},
    events::{DistributionUpdated, TipCredited, TipReceived, Withdrawn},
    storage::test_access,
    Error, Member, PropinaJusta, PropinaJustaClient,
};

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

    fn nuevo() -> Self {
        let r = Self::sin_reparto();
        r.bote.set_distribution(&r.reparto_base());
        r
    }

    fn reparto_base(&self) -> Vec<Member> {
        vec![
            &self.env,
            miembro(&self.salonera, 5_000),
            miembro(&self.cocinero, 3_000),
            miembro(&self.bartender, 2_000),
        ]
    }

    fn saldo_en_wallet(&self, quien: &Address) -> i128 {
        self.token.balance(quien)
    }

    fn saldo_del_contrato(&self) -> i128 {
        self.token.balance(&self.bote.address)
    }
}

fn miembro(address: &Address, share_bps: u32) -> Member {
    Member {
        address: address.clone(),
        share_bps,
    }
}

#[test]
fn el_constructor_guarda_admin_y_token() {
    let r = Restaurante::sin_reparto();

    assert_eq!(r.bote.admin(), r.admin);
    assert_eq!(r.bote.token(), r.token.address);
    assert_eq!(r.bote.distribution().len(), 0);
    assert_eq!(r.bote.total_tipped(), 0);
}

#[test]
fn el_constructor_renueva_el_ttl_de_la_configuracion() {
    let r = Restaurante::sin_reparto();

    let ttl = r
        .env
        .as_contract(&r.bote.address, || test_access::instance_ttl(&r.env));

    assert_eq!(ttl, test_access::EXPECTED_TTL);
}

#[test]
fn el_admin_define_el_reparto() {
    let r = Restaurante::sin_reparto();

    r.bote.set_distribution(&r.reparto_base());

    assert_eq!(r.bote.distribution(), r.reparto_base());
}

#[test]
fn definir_el_reparto_requiere_la_firma_del_admin() {
    let r = Restaurante::sin_reparto();

    r.bote.set_distribution(&r.reparto_base());

    assert_eq!(r.env.auths()[0].0, r.admin);
}

#[test]
#[should_panic]
fn sin_firma_del_admin_no_se_puede_cambiar_el_reparto() {
    let r = Restaurante::sin_reparto();
    r.env.mock_auths(&[]);

    r.bote.set_distribution(&r.reparto_base());
}

#[test]
fn un_nuevo_reparto_reemplaza_al_anterior() {
    let r = Restaurante::nuevo();
    let solo_salonera = vec![&r.env, miembro(&r.salonera, TOTAL_BPS)];

    r.bote.set_distribution(&solo_salonera);

    assert_eq!(r.bote.distribution(), solo_salonera);
}

#[test]
fn rechaza_un_reparto_vacio() {
    let r = Restaurante::sin_reparto();

    let resultado = r.bote.try_set_distribution(&Vec::new(&r.env));

    assert_eq!(resultado, Err(Ok(Error::EmptyDistribution)));
}

#[test]
fn rechaza_porcentajes_que_no_suman_100() {
    let r = Restaurante::sin_reparto();
    let suma_90 = vec![
        &r.env,
        miembro(&r.salonera, 5_000),
        miembro(&r.cocinero, 4_000),
    ];
    let suma_110 = vec![
        &r.env,
        miembro(&r.salonera, 6_000),
        miembro(&r.cocinero, 5_000),
    ];

    assert_eq!(
        r.bote.try_set_distribution(&suma_90),
        Err(Ok(Error::InvalidTotalShares))
    );
    assert_eq!(
        r.bote.try_set_distribution(&suma_110),
        Err(Ok(Error::InvalidTotalShares))
    );
}

#[test]
fn rechaza_un_trabajador_con_0_por_ciento() {
    let r = Restaurante::sin_reparto();
    let con_cero = vec![
        &r.env,
        miembro(&r.salonera, TOTAL_BPS),
        miembro(&r.cocinero, 0),
    ];

    assert_eq!(
        r.bote.try_set_distribution(&con_cero),
        Err(Ok(Error::InvalidShare))
    );
}

#[test]
fn rechaza_un_trabajador_repetido() {
    let r = Restaurante::sin_reparto();
    let repetido = vec![
        &r.env,
        miembro(&r.salonera, 5_000),
        miembro(&r.salonera, 5_000),
    ];

    assert_eq!(
        r.bote.try_set_distribution(&repetido),
        Err(Ok(Error::DuplicateMember))
    );
}

#[test]
fn acepta_hasta_el_maximo_de_trabajadores_y_rechaza_uno_mas() {
    let r = Restaurante::sin_reparto();
    let reparto_de = |cantidad: u32| {
        let mut members = Vec::new(&r.env);
        for _ in 0..cantidad {
            members.push_back(miembro(&Address::generate(&r.env), TOTAL_BPS / cantidad));
        }
        members
    };

    assert_eq!(
        r.bote.try_set_distribution(&reparto_de(MAX_MEMBERS)),
        Ok(Ok(()))
    );

    assert_eq!(
        r.bote.try_set_distribution(&reparto_de(MAX_MEMBERS + 1)),
        Err(Ok(Error::TooManyMembers))
    );
}

#[test]
fn un_reparto_invalido_no_borra_el_anterior() {
    let r = Restaurante::nuevo();

    let _ = r.bote.try_set_distribution(&Vec::new(&r.env));

    assert_eq!(r.bote.distribution(), r.reparto_base());
}

#[test]
fn una_propina_se_reparte_segun_los_porcentajes() {
    let r = Restaurante::nuevo();

    r.bote.tip(&r.cliente, &100);

    assert_eq!(r.bote.balance(&r.salonera), 50);
    assert_eq!(r.bote.balance(&r.cocinero), 30);
    assert_eq!(r.bote.balance(&r.bartender), 20);
}

#[test]
fn el_dinero_pasa_del_cliente_al_contrato() {
    let r = Restaurante::nuevo();

    r.bote.tip(&r.cliente, &100);

    assert_eq!(r.saldo_en_wallet(&r.cliente), SALDO_INICIAL_CLIENTE - 100);
    assert_eq!(r.saldo_del_contrato(), 100);
}

#[test]
fn varias_propinas_se_acumulan() {
    let r = Restaurante::nuevo();

    r.bote.tip(&r.cliente, &100);
    r.bote.tip(&r.cliente, &200);

    assert_eq!(r.bote.balance(&r.salonera), 150);
    assert_eq!(r.bote.balance(&r.cocinero), 90);
    assert_eq!(r.bote.balance(&r.bartender), 60);
    assert_eq!(r.bote.total_tipped(), 300);
}

#[test]
fn lo_que_sobra_por_redondeo_va_al_primer_trabajador() {
    let r = Restaurante::sin_reparto();
    r.bote.set_distribution(&vec![
        &r.env,
        miembro(&r.salonera, 3_334),
        miembro(&r.cocinero, 3_333),
        miembro(&r.bartender, 3_333),
    ]);

    r.bote.tip(&r.cliente, &10);

    assert_eq!(r.bote.balance(&r.salonera), 4);
    assert_eq!(r.bote.balance(&r.cocinero), 3);
    assert_eq!(r.bote.balance(&r.bartender), 3);
}

#[test]
fn nunca_se_pierde_ni_sobra_dinero() {
    let r = Restaurante::nuevo();
    let propinas = [1, 7, 13, 99, 101, 333];

    for monto in propinas {
        r.bote.tip(&r.cliente, &monto);
    }

    let total: i128 = propinas.iter().sum();
    let acreditado =
        r.bote.balance(&r.salonera) + r.bote.balance(&r.cocinero) + r.bote.balance(&r.bartender);
    assert_eq!(acreditado, total);
    assert_eq!(r.saldo_del_contrato(), total);
}

#[test]
fn rechaza_propinas_de_0_o_negativas() {
    let r = Restaurante::nuevo();

    assert_eq!(
        r.bote.try_tip(&r.cliente, &0),
        Err(Ok(Error::InvalidAmount))
    );
    assert_eq!(
        r.bote.try_tip(&r.cliente, &-5),
        Err(Ok(Error::InvalidAmount))
    );
}

#[test]
fn no_se_puede_dar_propina_sin_reparto_definido() {
    let r = Restaurante::sin_reparto();

    assert_eq!(
        r.bote.try_tip(&r.cliente, &100),
        Err(Ok(Error::DistributionNotSet))
    );
    assert_eq!(r.saldo_en_wallet(&r.cliente), SALDO_INICIAL_CLIENTE);
}

#[test]
#[should_panic]
fn el_cliente_no_puede_dar_mas_de_lo_que_tiene() {
    let r = Restaurante::nuevo();

    r.bote.tip(&r.cliente, &(SALDO_INICIAL_CLIENTE + 1));
}

#[test]
fn la_propina_requiere_la_firma_del_cliente() {
    let r = Restaurante::nuevo();

    r.bote.tip(&r.cliente, &100);

    assert_eq!(r.env.auths()[0].0, r.cliente);
}

#[test]
fn cambiar_el_reparto_no_toca_lo_ya_acreditado() {
    let r = Restaurante::nuevo();
    r.bote.tip(&r.cliente, &100);

    r.bote
        .set_distribution(&vec![&r.env, miembro(&r.salonera, TOTAL_BPS)]);
    r.bote.tip(&r.cliente, &100);

    assert_eq!(r.bote.balance(&r.salonera), 50 + 100);
    assert_eq!(r.bote.balance(&r.cocinero), 30);
    assert_eq!(r.bote.balance(&r.bartender), 20);
}

#[test]
fn el_trabajador_retira_su_saldo() {
    let r = Restaurante::nuevo();
    r.bote.tip(&r.cliente, &100);

    let retirado = r.bote.withdraw(&r.salonera);

    assert_eq!(retirado, 50);
    assert_eq!(r.saldo_en_wallet(&r.salonera), 50);
    assert_eq!(r.bote.balance(&r.salonera), 0);
    assert_eq!(r.saldo_del_contrato(), 50);
}

#[test]
fn no_se_puede_retirar_dos_veces() {
    let r = Restaurante::nuevo();
    r.bote.tip(&r.cliente, &100);
    r.bote.withdraw(&r.salonera);

    assert_eq!(
        r.bote.try_withdraw(&r.salonera),
        Err(Ok(Error::NothingToWithdraw))
    );
    assert_eq!(r.saldo_en_wallet(&r.salonera), 50);
}

#[test]
fn quien_nunca_recibio_propinas_no_puede_retirar() {
    let r = Restaurante::nuevo();
    let desconocido = Address::generate(&r.env);

    assert_eq!(
        r.bote.try_withdraw(&desconocido),
        Err(Ok(Error::NothingToWithdraw))
    );
}

#[test]
fn un_trabajador_sacado_del_reparto_igual_puede_retirar() {
    let r = Restaurante::nuevo();
    r.bote.tip(&r.cliente, &100);
    r.bote
        .set_distribution(&vec![&r.env, miembro(&r.salonera, TOTAL_BPS)]);

    assert_eq!(r.bote.withdraw(&r.bartender), 20);
    assert_eq!(r.saldo_en_wallet(&r.bartender), 20);
}

#[test]
fn el_retiro_requiere_la_firma_del_trabajador() {
    let r = Restaurante::nuevo();
    r.bote.tip(&r.cliente, &100);

    r.bote.withdraw(&r.salonera);

    assert_eq!(r.env.auths()[0].0, r.salonera);
}

#[test]
fn retirar_borra_la_entrada_del_storage() {
    let r = Restaurante::nuevo();
    r.bote.tip(&r.cliente, &100);

    r.bote.withdraw(&r.salonera);

    let existe = r.env.as_contract(&r.bote.address, || {
        test_access::has_balance_entry(&r.env, &r.salonera)
    });
    assert!(!existe);
}

#[test]
fn el_admin_no_tiene_saldo_que_retirar() {
    let r = Restaurante::nuevo();
    r.bote.tip(&r.cliente, &100);

    assert_eq!(
        r.bote.try_withdraw(&r.admin),
        Err(Ok(Error::NothingToWithdraw))
    );
    assert_eq!(r.saldo_del_contrato(), 100);
}

#[test]
#[should_panic]
fn nadie_puede_retirar_en_nombre_de_un_trabajador() {
    let r = Restaurante::nuevo();
    r.bote.tip(&r.cliente, &100);
    r.env.mock_auths(&[]);

    r.bote.withdraw(&r.salonera);
}

#[test]
fn los_saldos_quedan_vivos_unos_30_dias() {
    let r = Restaurante::nuevo();

    r.bote.tip(&r.cliente, &100);

    let ttl = r.env.as_contract(&r.bote.address, || {
        test_access::balance_ttl(&r.env, &r.salonera)
    });
    assert_eq!(ttl, test_access::EXPECTED_TTL);
}

#[test]
fn definir_el_reparto_publica_un_evento() {
    let r = Restaurante::sin_reparto();

    r.bote.set_distribution(&r.reparto_base());

    assert_eq!(
        r.env.events().all().filter_by_contract(&r.bote.address),
        std::vec![DistributionUpdated {
            members: r.reparto_base()
        }
        .to_xdr(&r.env, &r.bote.address)]
    );
}

#[test]
fn una_propina_publica_lo_que_se_acredito_a_cada_uno() {
    let r = Restaurante::nuevo();

    r.bote.tip(&r.cliente, &100);

    let id = &r.bote.address;
    assert_eq!(
        r.env.events().all().filter_by_contract(id),
        std::vec![
            TipCredited {
                member: r.salonera.clone(),
                amount: 50
            }
            .to_xdr(&r.env, id),
            TipCredited {
                member: r.cocinero.clone(),
                amount: 30
            }
            .to_xdr(&r.env, id),
            TipCredited {
                member: r.bartender.clone(),
                amount: 20
            }
            .to_xdr(&r.env, id),
            TipReceived {
                from: r.cliente.clone(),
                amount: 100
            }
            .to_xdr(&r.env, id),
        ]
    );
}

#[test]
fn un_retiro_publica_un_evento() {
    let r = Restaurante::nuevo();
    r.bote.tip(&r.cliente, &100);

    r.bote.withdraw(&r.salonera);

    let id = &r.bote.address;
    assert_eq!(
        r.env.events().all().filter_by_contract(id),
        std::vec![Withdrawn {
            member: r.salonera.clone(),
            amount: 50
        }
        .to_xdr(&r.env, id)]
    );
}

#[test]
fn split_divide_exacto_cuando_no_hay_redondeo() {
    let env = Env::default();
    let reparto = vec![
        &env,
        miembro(&Address::generate(&env), 7_500),
        miembro(&Address::generate(&env), 2_500),
    ];

    let partes = distribution::split(&env, &reparto, 1_000);

    assert_eq!(partes, Ok(vec![&env, 750, 250]));
}

#[test]
fn split_de_una_propina_minima_se_la_da_al_primero() {
    let env = Env::default();
    let reparto = vec![
        &env,
        miembro(&Address::generate(&env), 5_000),
        miembro(&Address::generate(&env), 5_000),
    ];

    let partes = distribution::split(&env, &reparto, 1);

    assert_eq!(partes, Ok(vec![&env, 1, 0]));
}

#[test]
fn split_detecta_desbordes() {
    let env = Env::default();
    let reparto = vec![&env, miembro(&Address::generate(&env), TOTAL_BPS)];

    assert_eq!(
        distribution::split(&env, &reparto, i128::MAX),
        Err(Error::Overflow)
    );
}

#[test]
fn validate_acepta_un_solo_trabajador_con_100_por_ciento() {
    let env = Env::default();
    let reparto = vec![&env, miembro(&Address::generate(&env), TOTAL_BPS)];

    assert_eq!(distribution::validate(&reparto), Ok(()));
}
