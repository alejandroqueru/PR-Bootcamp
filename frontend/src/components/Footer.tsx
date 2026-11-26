import { CONTRACT_ID, EXPLORER_URL } from "@/lib/config";

export function Footer() {
  return (
    <footer className="mx-auto mt-32 flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-10 text-[14px] text-ink/55">
      <span className="font-semibold tracking-[-0.03em] text-azul">Propina Justa</span>
      <div className="flex gap-6 font-medium">
        <a href="https://github.com/alejandroqueru/PR-Bootcamp" target="_blank" rel="noreferrer" className="hover:text-azul">
          Código
        </a>
        <a href={`${EXPLORER_URL}/contract/${CONTRACT_ID}`} target="_blank" rel="noreferrer" className="hover:text-azul">
          Contrato
        </a>
        <span>Stellar Testnet</span>
      </div>
    </footer>
  );
}
