import type { SiqoClient } from "@siqo-labs/siqo-payment-gateway";

export const ALL_ASSETS = "ALL";
export const DEFAULT_ASSET = "USDT";

const CACHE_MS = 10 * 60 * 1000;

const COIN_NAMES: Record<string, string> = {
  BTC: "Bitcoin", ETH: "Ethereum", TRX: "TRON", BNB: "BNB", SOL: "Solana", TON: "Toncoin",
  POL: "Polygon", MATIC: "Polygon", USDT: "Tether", USDC: "USD Coin",
};

const NETWORK_NAMES: Record<string, string> = {
  BTC: "Bitcoin", ETH: "Ethereum", TRX: "TRON", BSC: "BNB Smart Chain", MATIC: "Polygon", POL: "Polygon",
  SOL: "Solana", TON: "TON", ARB: "Arbitrum", BASE: "Base",
};

export interface AssetOption {
  value: string;
  label: string;
  network: string;
  symbol: string;
}

const cache = new Map<string, { expires: number; options: AssetOption[] }>();

export function label(network: string, symbol: string): string {
  const name = COIN_NAMES[symbol];
  const coin = name ? `${name} (${symbol})` : symbol;
  return `${coin} — ${NETWORK_NAMES[network] ?? network}`;
}

export async function activeAssets(client: SiqoClient, cacheKey: string): Promise<AssetOption[]> {
  const cached = cache.get(cacheKey);
  if (cached && cached.expires > Date.now()) {
    return cached.options;
  }
  const options = (await client.assets.listActive())
    .map(({ network, symbol }) => {
      const upperNetwork = network.toUpperCase();
      const upperSymbol = symbol.toUpperCase();
      return { value: `${upperNetwork}/${upperSymbol}`, label: label(upperNetwork, upperSymbol), network, symbol };
    })
    .sort((a, b) => Number(isDefault(b)) - Number(isDefault(a)) || a.label.localeCompare(b.label));
  cache.set(cacheKey, { expires: Date.now() + CACHE_MS, options });
  return options;
}

export function allowedOptions(active: AssetOption[], allowed: string[]): AssetOption[] {
  if (allowed.includes(ALL_ASSETS)) {
    return active;
  }
  return active.filter((option) => allowed.includes(option.value) || (isDefault(option) && allowed.includes(DEFAULT_ASSET)));
}

function isDefault(option: AssetOption): boolean {
  return option.symbol.toUpperCase() === DEFAULT_ASSET;
}
