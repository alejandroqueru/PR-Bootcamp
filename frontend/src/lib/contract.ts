import {
  Account,
  BASE_FEE,
  Contract,
  Keypair,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  type xdr,
} from "@stellar/stellar-sdk";

import { CONTRACT_ID, NETWORK_PASSPHRASE, RPC_URL } from "./config";

export type Member = { address: string; shareBps: number };

export type SignTransaction = (xdr: string) => Promise<string>;

const CONTRACT_ERRORS: Record<number, string> = {
  1: "El monto tiene que ser mayor a 0.",
  2: "El negocio todavía no definió el reparto.",
  3: "El reparto necesita al menos un trabajador.",
  4: "El reparto tiene demasiados trabajadores.",
  5: "Cada trabajador tiene que recibir más de 0 %.",
  6: "Los porcentajes tienen que sumar 100 %.",
  7: "Hay un trabajador repetido en el reparto.",
  8: "No tenés saldo para retirar.",
  9: "El monto es demasiado grande.",
  10: "El contrato no está configurado.",
};

export class ContractError extends Error {}

const server = new rpc.Server(RPC_URL);
const contract = new Contract(CONTRACT_ID);

function toFriendlyError(raw: unknown): ContractError {
  const message = raw instanceof Error ? raw.message : String(raw);
  const code = message.match(/Error\(Contract, #(\d+)\)/)?.[1];
  if (code && CONTRACT_ERRORS[Number(code)]) {
    return new ContractError(CONTRACT_ERRORS[Number(code)]);
  }
  if (/balance|underfunded|insufficient/i.test(message)) {
    return new ContractError("No tenés suficientes XLM para esa propina.");
  }
  if (/Account not found/i.test(message)) {
    return new ContractError("Tu cuenta no existe en testnet. Fondeala primero con Friendbot.");
  }
  return new ContractError("No se pudo completar la operación. Intentá de nuevo.");
}

function buildTransaction(source: Account, method: string, args: xdr.ScVal[]) {
  return new TransactionBuilder(source, { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(contract.call(method, ...args))
    .setTimeout(60)
    .build();
}

async function read<T>(method: string, args: xdr.ScVal[] = []): Promise<T> {
  const source = new Account(Keypair.random().publicKey(), "0");
  const simulation = await server.simulateTransaction(buildTransaction(source, method, args));
  if (!rpc.Api.isSimulationSuccess(simulation) || !simulation.result) {
    throw toFriendlyError(rpc.Api.isSimulationError(simulation) ? simulation.error : "simulation failed");
  }
  return scValToNative(simulation.result.retval) as T;
}

async function invoke(
  method: string,
  args: xdr.ScVal[],
  sourceAddress: string,
  sign: SignTransaction,
): Promise<string> {
  try {
    const account = await server.getAccount(sourceAddress);
    const draft = buildTransaction(account, method, args);
    const simulation = await server.simulateTransaction(draft);
    if (rpc.Api.isSimulationError(simulation)) throw new Error(simulation.error);

    const prepared = rpc.assembleTransaction(draft, simulation).build();
    const signedXdr = await sign(prepared.toXDR());
    const sent = await server.sendTransaction(
      TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE),
    );
    if (sent.status === "ERROR") throw new Error(JSON.stringify(sent.errorResult));

    const result = await server.pollTransaction(sent.hash, { attempts: 30 });
    if (result.status !== rpc.Api.GetTransactionStatus.SUCCESS) {
      throw new Error(`Transaction ${result.status}`);
    }
    return sent.hash;
  } catch (error) {
    if (error instanceof ContractError) throw error;
    if (error instanceof Error && /rechaz|declin|reject/i.test(error.message)) {
      throw new ContractError("Cancelaste la firma en Freighter.");
    }
    throw toFriendlyError(error);
  }
}

const address = (value: string) => nativeToScVal(value, { type: "address" });
const i128 = (value: bigint) => nativeToScVal(value, { type: "i128" });

export async function getDistribution(): Promise<Member[]> {
  const raw = await read<{ address: string; share_bps: number }[]>("distribution");
  return raw.map((m) => ({ address: m.address, shareBps: Number(m.share_bps) }));
}

export function getTotalTipped(): Promise<bigint> {
  return read<bigint>("total_tipped");
}

export function getBalance(member: string): Promise<bigint> {
  return read<bigint>("balance", [address(member)]);
}

export function tip(from: string, amount: bigint, sign: SignTransaction): Promise<string> {
  return invoke("tip", [address(from), i128(amount)], from, sign);
}

export function withdraw(member: string, sign: SignTransaction): Promise<string> {
  return invoke("withdraw", [address(member)], member, sign);
}
