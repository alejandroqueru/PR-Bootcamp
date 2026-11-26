> 🌐 **Sitio en vivo: [propina-justa-rho.vercel.app](https://propina-justa-rho.vercel.app)**

# Propina Justa 🇨🇷

Un contrato inteligente en Stellar que funciona como un **bote de propinas transparente**. El cliente deja la propina, el contrato la reparte en el momento según porcentajes públicos y cada trabajador la retira cuando quiere. **Nadie más puede tocar ese dinero, ni siquiera el dueño del negocio.**

| | |
|---|---|
| **Sitio** | [propina-justa-rho.vercel.app](https://propina-justa-rho.vercel.app) |
| **Red** | Stellar Testnet |
| **Contrato** | [`CBQGKWLBNYAGV2UILPPTI3ADE7N2E7BIXA33OTVFGIZRGKLNZYA6RQ5A`](https://stellar.expert/explorer/testnet/contract/CBQGKWLBNYAGV2UILPPTI3ADE7N2E7BIXA33OTVFGIZRGKLNZYA6RQ5A) |
| **Token de las propinas** | XLM nativo (`CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`) |

---

## El problema

**En Costa Rica, quien trabaja en un restaurante, un hotel o un tour no tiene forma de comprobar que le llega completa la propina o el 10 % de servicio que pagó el cliente.**

- **A quién le pasa:** saloneros, cocineros, bartenders, guías turísticos, choferes y personal de hotel.
- **Cuándo:** todos los días. El cliente paga el 10 % de servicio, que según la ley es para los trabajadores, o deja una propina, y esa plata pasa primero por el negocio.
- **Por qué duele:** para muchas de estas personas la propina es una parte importante del ingreso del mes.

### Pain points

| # | Pain point | Quién lo sufre |
|---|---|---|
| 1 | **No se sabe cuánto entró.** El trabajador ve lo que le dan, no lo que pagaron los clientes. | Trabajador |
| 2 | **El reparto es opaco.** No hay reglas escritas de cuánto le toca a cocina, salón o bar, y a veces cambian sin aviso. | Trabajador |
| 3 | **El pago se atrasa o "se pierde".** El dinero queda en la caja o en la cuenta del negocio hasta que alguien decide repartirlo. | Trabajador |
| 4 | **El turista no anda colones** y no tiene forma de dejarle la propina directamente a quien lo atendió. | Cliente y trabajador |
| 5 | **El dueño honesto no puede demostrar que lo es.** Aunque reparta bien, no tiene cómo probarlo y siempre queda la sospecha. | Negocio |

## Por qué elegí este problema

- **Es muy tico.** El 10 % de servicio y la propina son parte del día a día del turismo y la gastronomía en Costa Rica.
- **Es pequeño y concreto:** un monto, unos porcentajes y unas personas.
- **El problema de fondo es la custodia del dinero:** quien lo tiene decide. Un contrato elimina a ese intermediario. La plata la guarda un código que nadie puede cambiar a escondidas.
- **Escala a otros países.** Las propinas existen en todo el mundo, y con stablecoins en Stellar un turista puede dejar propina en USDC desde cualquier país, con comisiones mínimas.

## La solución

```
  Cliente                 Contrato "Propina Justa"                Trabajadores
 ─────────               ────────────────────────────            ──────────────
                          Reparto público:
                            salonera  50 %
  tip(100) ───────────►     cocinero  30 %   ──── saldo ────►  salonera  50
                            bartender 20 %                      cocinero  30
                                                                bartender 20
                                                                   │
                                                        withdraw() │ (solo cada uno,
                                                                   ▼  con su firma)
                                                               su wallet
```

1. El **negocio** (admin) despliega el contrato y define el reparto: quién recibe y qué porcentaje.
2. El **cliente** llama a `tip`. El dinero va directo al contrato, no al negocio.
3. El contrato **acredita en ese momento** a cada trabajador su parte.
4. Cada **trabajador** llama a `withdraw` cuando quiere y recibe su saldo en su wallet.
5. Todo queda registrado en **eventos** que cualquiera puede consultar.

### Cómo ataca cada pain point

| Pain point | Qué hace el contrato |
|---|---|
| 1. No se sabe cuánto entró | `total_tipped` y el evento `tip_received` muestran cada propina. |
| 2. Reparto opaco | El reparto es público (`distribution`) y cada cambio publica un evento `distribution_updated`. |
| 3. Pago atrasado | La parte de cada uno se acredita en el mismo instante de la propina. |
| 4. El turista no anda colones | Paga con el token configurado (USDC o XLM) desde cualquier wallet. |
| 5. El dueño no puede probar que es honesto | El contrato **no tiene ninguna función** para que el admin saque dinero. |

---

## Cómo funciona el contrato

### Funciones

| Función | Quién firma | Qué hace |
|---|---|---|
| `__constructor(admin, token)` | — | Guarda el negocio y el token de las propinas. |
| `set_distribution(members)` | Admin | Reemplaza el reparto completo. Solo afecta propinas futuras. |
| `tip(from, amount)` | Cliente | Transfiere `amount` al contrato y lo acredita según el reparto. |
| `withdraw(member)` | Trabajador | Le transfiere todo su saldo. Devuelve el monto retirado. |
| `balance(member)` | — | Saldo pendiente de un trabajador. |
| `distribution()` | — | Reparto actual. |
| `total_tipped()` | — | Total histórico de propinas. |
| `admin()` / `token()` | — | Configuración. |

Los porcentajes se expresan en **basis points**, porque los contratos no tienen decimales: `10 000 = 100 %` y `2 500 = 25 %`.

### Reglas

- El reparto tiene que **sumar exactamente 100 %**, tener entre 1 y 20 trabajadores, nadie puede tener 0 % y nadie puede repetirse.
- El reparto se reemplaza **completo y de una vez**, para que nunca existan porcentajes a medias.
- Cambiar el reparto **no toca lo ya acreditado**. Si sacan a alguien, igual puede retirar lo suyo.
- Al redondear, lo que sobra (unas pocas unidades mínimas) va al primer trabajador de la lista. **La suma de las partes siempre es igual a la propina:** no se pierde nada ni se queda nada en el contrato.
- `withdraw` pone el saldo en 0 **antes** de transferir (*checks → effects → interactions*), así que no se puede retirar dos veces.

### Errores

| Código | Error | Cuándo pasa |
|---|---|---|
| 1 | `InvalidAmount` | La propina es 0 o negativa. |
| 2 | `DistributionNotSet` | Se intenta dar propina antes de definir el reparto. |
| 3 | `EmptyDistribution` | El reparto no tiene trabajadores. |
| 4 | `TooManyMembers` | Hay más de 20 trabajadores. |
| 5 | `InvalidShare` | Alguien tiene 0 %. |
| 6 | `InvalidTotalShares` | Los porcentajes no suman 100 %. |
| 7 | `DuplicateMember` | Alguien aparece dos veces. |
| 8 | `NothingToWithdraw` | No hay saldo para retirar. |
| 9 | `Overflow` | Un cálculo se desbordó. |
| 10 | `NotInitialized` | Falta el admin o el token del constructor. |

### Eventos

| Evento | Topics | Data |
|---|---|---|
| `distribution_updated` | — | `members` |
| `tip_received` | `from` | `amount` |
| `tip_credited` | `member` | `amount` |
| `withdrawn` | `member` | `amount` |

### Estructura del código

Una responsabilidad por archivo, como en la clase de módulos:

```
src/
├── lib.rs           ← declara los módulos y qué se expone
├── contract.rs      ← #[contract] y las funciones públicas
├── distribution.rs  ← reglas del reparto (funciones puras: validar y dividir)
├── storage.rs       ← DataKey, lectura/escritura y TTL
├── types.rs         ← Member
├── errors.rs        ← #[contracterror]
├── events.rs        ← #[contractevent]
└── tests.rs         ← 38 tests
```

| Concepto de clase | Dónde se usa |
|---|---|
| `__constructor` | Admin y token. |
| `#[contracttype]` + `DataKey` | `Member`, y claves privadas en `storage.rs`. |
| Storage + TTL | `instance` para la configuración y `persistent` para los saldos (se renuevan a unos 30 días). |
| `require_auth()` | Admin en `set_distribution`, cliente en `tip`, trabajador en `withdraw`. |
| Errores | `Result<_, Error>` en todas las funciones que pueden fallar. |
| Eventos | Historial auditable. |
| Cross-contract calls | `token::TokenClient::transfer` para mover las propinas. |
| Basis points | Porcentajes sin decimales. |

### Buenas prácticas aplicadas

| # | Práctica | Cómo se cumple |
|---|---|---|
| 1 | Importar explícitamente, nunca `soroban_sdk::*` | Cada archivo importa solo lo que usa, por ejemplo `use soroban_sdk::{contract, contractimpl, token::TokenClient, Address, Env, Vec};`. |
| 2 | Todas las claves del storage en un `DataKey` | `Admin`, `Token`, `Distribution`, `TotalTipped` y `Balance(Address)` están en un único enum privado de `storage.rs`. |
| 3 | Elegir bien el tipo de storage y renovar su TTL | `instance` guarda la configuración y se renueva en el constructor y en cada escritura. `persistent` guarda los saldos y se renueva una sola vez cada vez que el saldo cambia (al acreditar una propina). Leer no renueva, porque las consultas se simulan y no guardan nada en la red. Los saldos en 0 se borran. |
| 4 | `require_auth()` de quien pierde algo | Firma el cliente en `tip` (pierde su dinero), el trabajador en `withdraw` (se vacía su saldo) y el admin en `set_distribution` (cambia lo que reciben los demás). |
| 5 | Leer el storage con `unwrap_or`, nunca `unwrap()` | Lo opcional usa `unwrap_or(0)`. Lo obligatorio usa `ok_or(Error::NotInitialized)`. No hay ningún `unwrap()` ni `expect()` en el código. |
| 6 | Probar con `cargo test` y después en testnet | Pasan 38 tests, y después se corrió el flujo completo en testnet (ver la sección de abajo). |

---

## Cómo correrlo

Necesitás el entorno de la clase: Rust, el target `wasm32v1-none` y Stellar CLI.

### Tests

```bash
cargo test
```

### Compilar

```bash
stellar contract build
# → target/wasm32v1-none/release/propina_justa.wasm
```

### Desplegar y probar en testnet

Con XLM de prueba como token de las propinas:

```bash
# 1. identidades con XLM de prueba
stellar keys generate negocio   --network testnet --fund
stellar keys generate cliente   --network testnet --fund
stellar keys generate salonera  --network testnet --fund
stellar keys generate cocinero  --network testnet --fund

# 2. dirección del contrato de XLM en testnet
XLM=$(stellar contract id asset --asset native --network testnet)

# 3. desplegar (lo que va después de -- es para el constructor)
stellar contract deploy --wasm target/wasm32v1-none/release/propina_justa.wasm \
  --source negocio --network testnet -- --admin negocio --token $XLM
```

El último comando devuelve la dirección `C…` del contrato:

```bash
BOTE=C...   # la dirección que devolvió el deploy

# 4. el negocio define el reparto: salonera 70 %, cocinero 30 %
stellar contract invoke --id $BOTE --source negocio --network testnet -- \
  set_distribution --members "[
    {\"address\":\"$(stellar keys address salonera)\",\"share_bps\":7000},
    {\"address\":\"$(stellar keys address cocinero)\",\"share_bps\":3000}
  ]"

# 5. el cliente deja 1 XLM de propina (1 XLM = 10 000 000 stroops)
stellar contract invoke --id $BOTE --source cliente --network testnet -- \
  tip --from cliente --amount 10000000

# 6. ver el saldo de la salonera: 7000000
stellar contract invoke --id $BOTE --source cliente --network testnet -- \
  balance --member salonera

# 7. la salonera retira
stellar contract invoke --id $BOTE --source salonera --network testnet -- \
  withdraw --member salonera
```

### Ya desplegado en testnet

| | |
|---|---|
| Contrato | [`CBQGKWLBNYAGV2UILPPTI3ADE7N2E7BIXA33OTVFGIZRGKLNZYA6RQ5A`](https://stellar.expert/explorer/testnet/contract/CBQGKWLBNYAGV2UILPPTI3ADE7N2E7BIXA33OTVFGIZRGKLNZYA6RQ5A) |
| Token | XLM nativo (`CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`) |

En ese contrato se corrieron los pasos 4 a 7 de arriba:

- El reparto quedó en salonera 70 % y cocinero 30 %.
- El cliente dejó 1 XLM de propina: la salonera recibió 0,7 XLM y el cocinero 0,3 XLM.
- La salonera retiró y su saldo quedó en 0.
- Un segundo retiro de la salonera falla con `Error(Contract, #8)`.
- Un retiro del negocio también falla con `Error(Contract, #8)`.
- Una propina repartida entre 20 trabajadores (el máximo) también entra en los límites de una transacción.

#### Probar el contrato desplegado sin desplegar nada

Cualquiera puede consultar el contrato y dejar propinas con su propia identidad. Cambiar el reparto o retirar no se puede: eso solo lo hacen el negocio y cada trabajador con su firma.

```bash
BOTE=CBQGKWLBNYAGV2UILPPTI3ADE7N2E7BIXA33OTVFGIZRGKLNZYA6RQ5A
stellar keys generate visitante --network testnet --fund

# ver el reparto y el total de propinas
stellar contract invoke --id $BOTE --source visitante --network testnet -- distribution
stellar contract invoke --id $BOTE --source visitante --network testnet -- total_tipped

# dejar 0,5 XLM de propina y ver que el total sube
stellar contract invoke --id $BOTE --source visitante --network testnet -- \
  tip --from visitante --amount 5000000
stellar contract invoke --id $BOTE --source visitante --network testnet -- total_tipped
```

Para probar todo el flujo, incluidos el reparto y los retiros, desplegá tu propia copia con los pasos 1 a 7.

---

## Frontend

La página [propina-justa-rho.vercel.app](https://propina-justa-rho.vercel.app) está en la carpeta [`frontend/`](frontend), hecha con Next.js, Tailwind y Motion. Lee el contrato en vivo y usa la wallet [Freighter](https://www.freighter.app/) (en Testnet) para dejar propinas y retirar.

```bash
cd frontend
npm install
npm run dev   # http://localhost:3000
```

---

## Pruebas

Las 38 pruebas de [`src/tests.rs`](src/tests.rs), agrupadas por lo que el contrato promete:

**Configuración**

- ✅ El constructor guarda el admin y el token.
- ✅ El admin define el reparto, y hace falta su firma.
- ✅ Sin la firma del admin, nadie cambia el reparto.
- ✅ Un reparto nuevo reemplaza al anterior.

**Validación del reparto**

- ✅ Rechaza un reparto vacío, porcentajes que no suman 100 % (ni 90 % ni 110 %), trabajadores con 0 % y trabajadores repetidos.
- ✅ Acepta 20 trabajadores y rechaza 21.
- ✅ Un reparto inválido no borra el anterior.

**Propinas**

- ✅ Una propina de 100 se reparte en 50 / 30 / 20.
- ✅ El dinero pasa del cliente al contrato.
- ✅ Varias propinas se acumulan y `total_tipped` las suma.
- ✅ El sobrante por redondeo va al primer trabajador.
- ✅ **Nunca se pierde ni sobra dinero:** la suma de los saldos es igual al total de propinas y al saldo del contrato.
- ✅ Rechaza propinas de 0 o negativas, y propinas sin reparto definido.
- ✅ Un cliente no puede dar más de lo que tiene.
- ✅ La propina requiere la firma del cliente.
- ✅ Cambiar el reparto no toca lo ya acreditado.

**Retiros**

- ✅ El trabajador retira su saldo y recibe los tokens.
- ✅ No se puede retirar dos veces.
- ✅ Quien nunca recibió propinas no puede retirar.
- ✅ Un trabajador sacado del reparto igual puede retirar lo suyo.
- ✅ El retiro requiere la firma del trabajador.
- ✅ Retirar borra la entrada del storage (no se paga renta por saldos en 0).

**Seguridad**

- ✅ El admin no tiene saldo que retirar: el dinero de las propinas no es suyo.
- ✅ Nadie puede retirar en nombre de un trabajador.
- ✅ El constructor deja la configuración viva unos 30 días.
- ✅ Los saldos quedan vivos unos 30 días y se renuevan cada vez que cambian.

**Eventos**

- ✅ Definir el reparto, dar propina y retirar publican los eventos correctos.

**Unidad (**`distribution.rs`**)**

- ✅ `split` divide exacto, maneja la propina mínima y detecta desbordes.
- ✅ `validate` acepta un solo trabajador con 100 %.

---

## Limitaciones (y está bien, es una práctica)

- **El admin decide el reparto.** No puede tocar lo ya acreditado, pero sí podría cambiar los porcentajes de las propinas futuras. Lo compensa que cada cambio queda público en un evento. Una mejora sería que los trabajadores tengan que aprobar los cambios.
- **No maneja colones.** Usa XLM o USDC. En la vida real haría falta una rampa con SINPE.
- **El contrato no sabe quién atendió a quién.** Reparte el bote del negocio, no la propina de una mesa específica. Una versión 2 podría permitir propinas directas a un trabajador.
- **Máximo 20 trabajadores por bote**, para que el costo de cada propina sea bajo y predecible. Un negocio más grande puede tener un bote por área.
