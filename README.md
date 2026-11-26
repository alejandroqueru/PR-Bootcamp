# Propina Justa 🇨🇷

Un contrato inteligente en Stellar que funciona como un **bote de propinas transparente**. El cliente deja la propina, el contrato la reparte en el momento según porcentajes públicos y cada trabajador la retira cuando quiere. **Nadie más puede tocar ese dinero, ni siquiera el dueño del negocio.**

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
