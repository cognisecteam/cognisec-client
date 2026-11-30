import { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Search, WalletCards } from 'lucide-react';
import type { DefiBunkerAsset } from '@cognisec/api-client-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import './bunker-deposit.css';

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

type BunkerDepositActionProps = {
  target: 'AI Bunker' | 'DeFi Bunker';
  address: string | null;
  assets: Pick<DefiBunkerAsset, 'symbol' | 'name' | 'address' | 'verified'>[];
  loading?: boolean;
};

async function copyText(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch {
      // Use the browser fallback below when clipboard permissions are unavailable.
    }
  }
  const input = document.createElement('textarea');
  input.value = value;
  input.setAttribute('readonly', '');
  input.style.position = 'fixed';
  input.style.opacity = '0';
  document.body.appendChild(input);
  input.select();
  const copied = document.execCommand('copy');
  input.remove();
  if (!copied) throw new Error('Clipboard access is unavailable.');
}

function shortAddress(value: string): string {
  return `${value.slice(0, 8)}…${value.slice(-6)}`;
}

function DepositAssetLogo({ symbol }: { symbol: string }) {
  return (
    <span className={`bunker-deposit-symbol ${symbol === 'COGNIS' ? 'cognis' : ''}`} aria-hidden="true">
      <span>{symbol.slice(0, 3)}</span>
      <img
        src={`/api/assets/logos/${encodeURIComponent(symbol)}`}
        alt=""
        onError={(event) => event.currentTarget.remove()}
      />
    </span>
  );
}

export function BunkerDepositAction({ target, address, assets, loading = false }: BunkerDepositActionProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Pick<DefiBunkerAsset, 'symbol' | 'name' | 'address' | 'verified'> | null>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const availableAssets = useMemo(() => assets.filter((asset) => asset.verified), [assets]);
  const normalizedSearch = search.trim().toLowerCase();
  const filteredAssets = availableAssets.filter((asset) =>
    `${asset.symbol} ${asset.name} ${asset.address}`.toLowerCase().includes(normalizedSearch),
  );
  const canOpen = !!address && availableAssets.length > 0 && !loading;
  const targetId = target === 'AI Bunker' ? 'ai' : 'defi';
  const selectedIsNative = selected?.address.toLowerCase() === ZERO_ADDRESS;

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setSearch('');
      setSelected(null);
      setCopyState('idle');
    }
  };

  const copyDepositAddress = async () => {
    if (!address) return;
    try {
      await copyText(address);
      setCopyState('copied');
    } catch {
      setCopyState('error');
    }
    window.setTimeout(() => setCopyState('idle'), 1800);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          className="bunker-deposit-trigger"
          type="button"
          disabled={!canOpen}
          title={!canOpen ? 'Verified deposit options are temporarily unavailable.' : `Deposit to ${target}`}
          data-testid={`button-deposit-${targetId}-bunker`}
        >
          <WalletCards size={14} aria-hidden="true" />
          Deposit
        </button>
      </DialogTrigger>
      <DialogContent
        className="bunker-deposit-dialog"
        style={{
          width: 'min(520px, calc(100vw - 24px))',
          maxHeight: 'min(760px, calc(100dvh - 24px))',
          overflow: 'hidden',
        }}
      >
        <DialogHeader className="bunker-deposit-header">
          <DialogTitle>Deposit to {target}</DialogTitle>
          <DialogDescription>
            Choose a verified Cognisec asset. The matching deposit address appears after selection.
          </DialogDescription>
        </DialogHeader>

        {!selected ? (
          <>
            <label className="bunker-deposit-search">
              <Search size={15} aria-hidden="true" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search symbol, name, or paste contract address"
                aria-label={`Search assets for ${target}`}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                data-testid={`input-search-deposit-${targetId}-assets`}
              />
            </label>
            <div
              className="bunker-deposit-list"
              role="listbox"
              aria-label={`Verified assets for ${target}`}
              data-testid={`list-deposit-${targetId}-assets`}
            >
              {filteredAssets.map((asset) => {
                const isNative = asset.address.toLowerCase() === ZERO_ADDRESS;
                return (
                  <button
                    className="bunker-deposit-option"
                    type="button"
                    role="option"
                    aria-selected="false"
                    key={asset.address}
                    onClick={() => { setSelected(asset); setCopyState('idle'); }}
                    data-testid={`option-deposit-${targetId}-${asset.symbol.toLowerCase()}`}
                  >
                    <DepositAssetLogo symbol={asset.symbol} />
                    <span className="bunker-deposit-option-name">
                      <strong>{asset.symbol}</strong>
                      <small>{asset.name}</small>
                    </span>
                    <small className="bunker-deposit-option-address">
                      {isNative ? 'Native asset' : shortAddress(asset.address)}
                    </small>
                  </button>
                );
              })}
              {filteredAssets.length === 0 ? (
                <p className="bunker-deposit-empty" role="status">
                  {availableAssets.length === 0
                    ? 'Verified deposit assets are unavailable right now.'
                    : 'No verified assets match that search.'}
                </p>
              ) : null}
            </div>
            <p className="bunker-deposit-note">
              Search only filters Cognisec-verified assets. Pasting another contract address will not add an unsupported token.
            </p>
          </>
        ) : (
          <div className="bunker-deposit-result" data-testid={`panel-deposit-${targetId}-address`}>
            <div className="bunker-deposit-selected">
              <DepositAssetLogo symbol={selected.symbol} />
              <div>
                <span className="bunker-deposit-result-label">Selected asset</span>
                <strong>{selected.symbol} · {selected.name}</strong>
              </div>
            </div>
            <div className="bunker-deposit-token-address">
              <span>Asset contract</span>
              <code>{selectedIsNative ? 'Native asset · no token contract address' : selected.address}</code>
            </div>
            <div className="bunker-deposit-destination">
              <div>
                <span className="bunker-deposit-result-label">{target} deposit address</span>
                <span className="bunker-deposit-network">Robinhood Chain</span>
              </div>
              <code>{address}</code>
              <div className="bunker-deposit-address-actions">
                <button type="button" onClick={() => void copyDepositAddress()} disabled={!address} data-testid={`button-copy-${targetId}-deposit-address`}>
                  {copyState === 'copied' ? <Check size={14} /> : <Copy size={14} />}
                  {copyState === 'copied' ? 'Copied' : copyState === 'error' ? 'Copy failed' : 'Copy address'}
                </button>
                {address ? (
                  <a href={`https://robin.etherscan.io/address/${address}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={14} /> Explorer
                  </a>
                ) : null}
              </div>
            </div>
            <p className="bunker-deposit-warning">
              Send only {selected.symbol} on Robinhood Chain to this address. Transfers using another asset or network may be unrecoverable.
            </p>
            <button className="bunker-deposit-change" type="button" onClick={() => { setSelected(null); setSearch(''); }}>
              Choose a different asset
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
