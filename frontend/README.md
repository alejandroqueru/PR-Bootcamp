# Propina Justa · Frontend

Sitio en vivo: **[propina-justa-rho.vercel.app](https://propina-justa-rho.vercel.app)**

La página del bote de propinas. Muestra en tiempo real el total, el reparto y los saldos del contrato en Stellar Testnet, y con la wallet [Freighter](https://www.freighter.app/) permite dejar una propina o retirar el saldo.

## Correrlo

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # build de producción
```

Por defecto apunta al contrato del README principal. Para usar otro:

```bash
NEXT_PUBLIC_CONTRACT_ID=C... npm run dev
```

## Estructura

```
src/
├── app/            ← layout, estilos globales y la página
├── components/     ← Nav, Hero, HowItWorks, Pool, Toast, Footer…
├── hooks/          ← useWallet (Freighter) y usePool (lecturas en vivo)
└── lib/            ← config, contract (stellar-sdk), format y motion
```

- **Lecturas:** se simulan con `stellar-sdk`, sin wallet y sin costo.
- **Escrituras** (`tip`, `withdraw`): se simulan, se firman en Freighter y se envían a la red.
- **Errores del contrato** (`Error(Contract, #n)`): se muestran en español.
