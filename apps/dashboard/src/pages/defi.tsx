import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { isSwapAmountWithinBalance, normalizeSwapAmount, parseSwapAmountUnits } from '@cognisec/flows';
import { ArrowDownUp, ArrowUpRight, Check, ChevronDown, CircleAlert, Clock3, Copy, ExternalLink, RefreshCw, ShieldCheck, WalletCards } from 'lucide-react';
import {
  getGetAiBunkerAssetsQueryKey,
  getGetAiBillingStatusQueryKey,
  getGetBunkerSetupQueryKey,
  getGetDefiBunkerQueryKey,
  useExecuteDefiSwap,
  useGetAiBunkerAssets,
  useGetAiBillingStatus,
  useGetBunkerSetup,
  useGetDefiBunker,
  useQuoteDefiSwap,
  useWithdrawDefiAsset,
} from '@cognisec/api-client-react';
import type { AiBunkerAssetBalance, DefiBunkerAsset, DefiSwapQuote, DefiTransactionResult } from '@cognisec/api-client-react';
import { BunkerDepositAction } from '@/components/BunkerDepositAction';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Link } from 'wouter';

const addressPattern = /^0x[a-fA-F0-9]{40}$/;
const emptyAssets: DefiBunkerAsset[] = [];
const emptyAiAssets: AiBunkerAssetBalance[] = [];
const swapPageSubtitle = 'Your swaps happen inside your Bunker, keeping swap execution separate from your main wallet.';
const swapPrivacyNote = 'Deposit and withdrawal transactions may still be linked onchain for now. We’re working on adding a privacy layer to help break that connection.';
type DepositAsset = Pick<DefiBunkerAsset, 'symbol' | 'name' | 'address' | 'verified'>;

function units(value: string, decimals: number): bigint | null {
  return parseSwapAmountUnits(value, decimals);
}

function amountIsAllowed(asset: DefiBunkerAsset, amount: string): boolean {
  return isSwapAmountWithinBalance(amount, asset.balance, asset.decimals);
}

function errorText(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'The request could not be completed. Please try again.';
}

function Header({ title, subtitle, note }: { title: string; subtitle: string; note?: string }) {
  return <header className="page-header defi-page-header">
    <div><div className="defi-eyebrow"><span /> PERSONAL DEFI BUNKER</div><h1>{title}</h1><p>{subtitle}</p>{note && <p className="defi-header-note">{note}</p>}</div>
  </header>;
}

function BunkerAddress({
  address,
  label = 'YOUR DEFI BUNKER',
  target,
  assets,
  assetsLoading,
  showDeposit = false,
}: {
  address: string | null;
  label?: string;
  target: 'AI Bunker' | 'DeFi Bunker';
  assets: DepositAsset[];
  assetsLoading: boolean;
  showDeposit?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };
  return <div className="defi-address">
    <div className="defi-address-icon"><WalletCards size={17} /></div>
    <div className="defi-address-copy"><span>{label}</span><strong>{address ?? 'Address not available'}</strong></div>
    {showDeposit && address && <BunkerDepositAction target={target} address={address} assets={assets} loading={assetsLoading} />}
    {address && <button className="defi-copy" type="button" onClick={copy} aria-label="Copy Bunker address">{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? 'Copied' : 'Copy'}</button>}
  </div>;
}

function AssetLogo({ symbol, compact = false }: { symbol: string; compact?: boolean }) {
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => setUnavailable(false), [symbol]);
  return <div className={`defi-token-mark ${compact ? 'compact' : ''} ${symbol === 'COGNIS' ? 'cognis' : ''}`} aria-hidden="true">
    {unavailable
      ? <span>{symbol.slice(0, 2).toUpperCase()}</span>
      : <img src={`/api/assets/logos/${encodeURIComponent(symbol)}`} alt="" onError={() => setUnavailable(true)} />}
  </div>;
}

function DataState({ loading, error, retry, ready, blockers }: {
  loading: boolean; error: boolean; retry: () => void; ready?: boolean; blockers?: string[];
}) {
  if (loading) return <div className="defi-loading" aria-label="Loading Bunker data"><div /><div /><div /></div>;
  if (error) return <div className="defi-state defi-error"><CircleAlert size={17} /><div><strong>Bunker data unavailable</strong><p>Balances and controls could not be loaded. No financial action is enabled.</p></div><button type="button" className="defi-button secondary" onClick={retry}><RefreshCw size={14} /> Retry</button></div>;
  if (ready === false) return <div className="defi-blockers"><div className="defi-blocker-heading"><CircleAlert size={16} /><strong>DeFi Bunker is not ready</strong></div>{blockers?.length ? blockers.map((blocker, index) => <p key={`${index}-${blocker}`}>{blocker}</p>) : <p>The service has not marked this Bunker ready. Actions remain unavailable.</p>}</div>;
  return null;
}

function TransactionNotice({ result }: { result: DefiTransactionResult }) {
  return <div className={`defi-transaction ${result.status}`} role="status">
    <div className="defi-transaction-icon">{result.status === 'confirmed' ? <Check size={17} /> : <Clock3 size={17} />}</div>
    <div className="defi-transaction-content">
      <strong>{result.status === 'confirmed' ? 'Transaction confirmed' : 'Transaction pending'}</strong>
      <p>{result.notice}</p>
      <code>{result.transactionHash}</code>
      <a href={result.explorerUrl} target="_blank" rel="noreferrer">View on explorer <ExternalLink size={12} /></a>
    </div>
  </div>;
}

function AssetSelect({ label, value, assets, onChange, disabled, exclude }: {
  label: string; value: string; assets: DefiBunkerAsset[]; onChange: (value: string) => void; disabled?: boolean; exclude?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const selectedAsset = assets.find((asset) => asset.address === value && asset.address !== exclude);
  const normalizedSearch = search.trim().toLowerCase();
  const availableAssets = assets.filter((asset) => {
    if (asset.address === exclude || !normalizedSearch) return asset.address !== exclude;
    return `${asset.symbol} ${asset.name} ${asset.address}`.toLowerCase().includes(normalizedSearch);
  });
  const fieldId = label.toLowerCase().replace(/\s+/g, '-');

  return <div className="defi-field" role="group" aria-label={label}>
    <span>{label}</span>
    <Popover open={open} onOpenChange={(nextOpen) => { setOpen(nextOpen); if (nextOpen) setSearch(''); }}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="defi-select-trigger"
          aria-label={`${label}: ${selectedAsset?.symbol ?? 'Choose an asset'}`}
          data-testid={`button-asset-picker-${fieldId}`}
          disabled={disabled}
        >
          <span className="defi-select-value">
            {selectedAsset
              ? <span className="defi-select-option"><AssetLogo symbol={selectedAsset.symbol} compact /><span><strong>{selectedAsset.symbol}</strong><small>{selectedAsset.name}</small></span></span>
              : <span>Choose an asset</span>}
          </span>
          <ChevronDown size={15} aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={5}
        className="defi-asset-popover"
        style={{ width: 'var(--radix-popover-trigger-width)' }}
      >
        <Command shouldFilter={false} className="defi-asset-command">
          <CommandInput
            value={search}
            onValueChange={setSearch}
            placeholder="Search symbol, name, or paste contract address"
            aria-label={`Search ${label.toLowerCase()} assets`}
            data-testid={`input-search-${fieldId}-assets`}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
          <CommandList
            className="defi-asset-options"
            style={{ maxHeight: 'min(224px, calc(100dvh - 120px))' }}
            data-testid={`list-${fieldId}-assets`}
          >
            {availableAssets.length === 0
              ? <CommandEmpty>No verified assets match that search.</CommandEmpty>
              : <CommandGroup>
                {availableAssets.map((asset) => <CommandItem
                  key={asset.address}
                  value={asset.address}
                  className="defi-asset-option-item"
                  data-testid={`option-${fieldId}-asset-${asset.symbol.toLowerCase()}`}
                  onSelect={() => { onChange(asset.address); setOpen(false); setSearch(''); }}
                >
                  <span className="defi-select-option"><AssetLogo symbol={asset.symbol} compact /><span><strong>{asset.symbol}</strong><small>{asset.name}</small></span></span>
                  {asset.address === value ? <Check size={15} aria-hidden="true" /> : null}
                </CommandItem>)}
              </CommandGroup>}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  </div>;
}

export function DefiSwapPage({ preview = false }: { preview?: boolean }) {
  const queryClient = useQueryClient();
  const bunker = useGetDefiBunker({ query: { enabled: !preview, queryKey: getGetDefiBunkerQueryKey(), staleTime: 10_000, refetchOnMount: 'always' } });
  const quoteMutation = useQuoteDefiSwap();
  const executeMutation = useExecuteDefiSwap();
  const [assetIn, setAssetIn] = useState('');
  const [assetOut, setAssetOut] = useState('');
  const [amountIn, setAmountIn] = useState('');
  const [quote, setQuote] = useState<DefiSwapQuote | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [transaction, setTransaction] = useState<DefiTransactionResult | null>(null);
  const [formError, setFormError] = useState('');
  const [quoteClock, setQuoteClock] = useState(Date.now());
  const assets = bunker.data?.assets ?? emptyAssets;
  const eligible = useMemo(() => assets.filter((asset) => asset.verified), [assets]);
  const inputAsset = eligible.find((asset) => asset.address === assetIn);
  const outputAsset = eligible.find((asset) => asset.address === assetOut);
  const inputBalanceUnits = inputAsset ? units(inputAsset.balance, inputAsset.decimals) : null;
  const globalBlockers = bunker.data?.blockers ?? [];
  const quoteExpiry = quote ? Date.parse(quote.expiresAt) : Number.NaN;
  const quoteExpired = quote ? !Number.isFinite(quoteExpiry) || quoteExpiry <= quoteClock : false;
  const readyForAction = !!bunker.data?.ready && globalBlockers.length === 0;
  const inputAllowed = !!inputAsset && !!outputAsset && assetIn !== assetOut && readyForAction
    && inputAsset.canTrade && outputAsset.verified && !inputAsset.blocker && !outputAsset.blocker
    && amountIsAllowed(inputAsset, amountIn);

  useEffect(() => {
    const nextInput = eligible.some((asset) => asset.address === assetIn) ? assetIn : eligible.find((asset) => asset.canTrade)?.address ?? eligible[0]?.address ?? '';
    const outputIsValid = eligible.some((asset) => asset.address === assetOut && asset.address !== nextInput);
    if (nextInput !== assetIn) setAssetIn(nextInput);
    if (!outputIsValid) setAssetOut(eligible.find((asset) => asset.address !== nextInput)?.address ?? '');
  }, [eligible, assetIn, assetOut]);
  useEffect(() => {
    if (!quote) return;
    const expiry = Date.parse(quote.expiresAt);
    const delay = Number.isFinite(expiry) ? Math.max(0, expiry - Date.now()) : 0;
    const timer = window.setTimeout(() => setQuoteClock(Date.now()), delay + 10);
    return () => window.clearTimeout(timer);
  }, [quote]);

  const clearQuote = () => { setQuote(null); setAcknowledged(false); setFormError(''); };
  const requestQuote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError('');
    setTransaction(null);
    if (!inputAllowed || !inputAsset || !outputAsset) {
      setFormError('Choose two verified assets and an amount within your available balance.');
      return;
    }
    try {
      const normalizedAmount = normalizeSwapAmount(amountIn);
      if (!normalizedAmount) {
        setFormError('Enter a valid amount using a decimal point or comma.');
        return;
      }
      const nextQuote = await quoteMutation.mutateAsync({ data: {
        assetIn, assetOut, amountIn: normalizedAmount,
      } });
      setQuote(nextQuote);
    } catch (error) {
      setFormError(errorText(error));
    }
  };
  const execute = async () => {
    if (!quote || quoteExpired || !acknowledged || !readyForAction || !inputAllowed) return;
    setFormError('');
    try {
      const result = await executeMutation.mutateAsync({ data: { quoteToken: quote.quoteToken, acknowledgePublicChain: true } });
      setTransaction(result);
      setQuote(null);
      setAcknowledged(false);
      await queryClient.invalidateQueries({ queryKey: getGetDefiBunkerQueryKey() });
    } catch (error) {
      setFormError(errorText(error));
    }
  };
  const retry = () => { void bunker.refetch(); };

  if (preview) return <div className="defi-page">
    <Header title="Private Swap" subtitle={swapPageSubtitle} note={swapPrivacyNote} />
    <div className="defi-preview-notice" role="note">
      <ShieldCheck size={19} />
      <div><strong>Sign in with GitHub to connect your Bunkers</strong><p>Live Bunker status, eligible assets, quotes, and fees are account-specific and are not available in this public preview. No balances, quote, fee, or transaction is simulated.</p></div>
    </div>
    <div className="defi-workspace">
      <section className="defi-swap-panel">
        <div className="defi-panel-heading"><div><span className="defi-step">01 / QUOTE</span><h2>Set your exchange</h2></div><div className="defi-network">ROBINHOOD CHAIN</div></div>
        <div className="defi-inline-empty"><WalletCards size={18} /><div><strong>Personal DeFi Bunker required</strong><p>Connect your GitHub account to load eligible assets and request a live quote.</p></div></div>
      </section>
    </div>
  </div>;

  return <div className="defi-page">
    <Header title="Private Swap" subtitle={swapPageSubtitle} note={swapPrivacyNote} />
    <DataState loading={bunker.isLoading} error={bunker.isError} retry={retry} ready={bunker.data?.ready} blockers={globalBlockers} />
    {!bunker.isLoading && !bunker.isError && <>
      <BunkerAddress
        address={bunker.data?.bunkerAddress ?? null}
        target="DeFi Bunker"
        assets={bunker.data?.assets ?? emptyAssets}
        assetsLoading={bunker.isLoading}
      />
      {globalBlockers.length > 0 && bunker.data?.ready && <div className="defi-blockers">{globalBlockers.map((blocker, index) => <p key={`${index}-${blocker}`}>{blocker}</p>)}</div>}
      <div className="defi-workspace">
        <section className="defi-swap-panel">
          <div className="defi-panel-heading"><div><span className="defi-step">01 / QUOTE</span><h2>Set your exchange</h2></div><div className="defi-network">ROBINHOOD CHAIN</div></div>
          {eligible.length < 2 ? <div className="defi-inline-empty"><ShieldCheck size={18} /><div><strong>Two verified assets are required</strong><p>The live Bunker list has not returned enough verified assets to build a swap.</p></div></div> :
            <form onSubmit={requestQuote}>
              <div className="defi-swap-asset">
                <AssetSelect label="You send" value={assetIn} assets={eligible} onChange={(value) => { setAssetIn(value); clearQuote(); }} disabled={!readyForAction} exclude={assetOut} />
                <label className="defi-field"><span>Amount</span><input inputMode="decimal" value={amountIn} onChange={(event) => { setAmountIn(event.target.value); clearQuote(); }} placeholder="0.00" disabled={!readyForAction} aria-label="Amount to swap" /></label>
                <div className="defi-asset-available">{inputAsset ? <>Available <strong>{inputAsset.balance} {inputAsset.symbol}</strong></> : 'Select a verified asset'}</div>
              </div>
              <div className="defi-swap-direction"><span /><div><ArrowDownUp size={15} /></div><span /></div>
              <div className="defi-swap-asset">
                <AssetSelect label="You receive" value={assetOut} assets={eligible} onChange={(value) => { setAssetOut(value); clearQuote(); }} disabled={!readyForAction} exclude={assetIn} />
                <div className="defi-asset-available">{outputAsset ? <><strong>{outputAsset.symbol}</strong><span>Verified asset · {outputAsset.name}</span></> : 'Select a verified asset'}</div>
              </div>
              {outputAsset && (!outputAsset.verified || outputAsset.blocker) && <p className="defi-field-note">{outputAsset.blocker ?? `${outputAsset.symbol} is not available for swaps.`}</p>}
              <div className="defi-form-bottom">
                <button className="defi-button primary" type="submit" disabled={!readyForAction || !inputAllowed || quoteMutation.isPending}>
                  {quoteMutation.isPending ? 'Fetching quote…' : <>Get live quote <ArrowDownUp size={15} /></>}
                </button>
              </div>
              {inputAsset && (!inputAsset.canTrade || inputAsset.blocker) && <p className="defi-field-note">
                {inputAsset.blocker ?? (inputBalanceUnits === 0n
                  ? <>No {inputAsset.symbol} balance in your DeFi Bunker. Deposit assets to get a quote. <Link href="/assets">View Bunker address</Link></>
                  : `${inputAsset.symbol} is not eligible for a swap right now.`)}
              </p>}
            </form>}
          {formError && <div className="defi-form-error" role="alert"><CircleAlert size={15} />{formError}</div>}
          {quoteMutation.isError && !formError && <div className="defi-form-error" role="alert"><CircleAlert size={15} />Quote unavailable. Review the asset pair and try again.</div>}
        </section>
      </div>
      {quote && <section className="defi-quote-card">
        <div className="defi-panel-heading"><div><span className="defi-step">02 / REVIEW</span><h2>Quote details</h2></div><span className={`defi-quote-expiry ${quoteExpired ? 'expired' : ''}`}><Clock3 size={14} />{quoteExpired ? 'Quote expired or invalid' : `Expires ${new Date(quoteExpiry).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}`}</span></div>
        <div className="defi-quote-values"><div><span>YOU SEND</span><strong>{quote.amountIn} <small>{quote.assetIn.symbol}</small></strong></div><div className="defi-quote-arrow"><ArrowDownUp size={16} /></div><div><span>ESTIMATED TO RECEIVE</span><strong>{quote.expectedOutput} <small>{quote.assetOut.symbol}</small></strong><small>{quote.assetOut.name}</small></div></div>
        <div className="defi-quote-minimum"><span>Minimum received</span><strong>{quote.minimumOutput} {quote.assetOut.symbol}</strong>{quote.priceImpact !== null && <span>Price impact {quote.priceImpact}</span>}</div>
        <div className="defi-quote-minimum"><span>Execution route</span><strong>{quote.executionRoute}</strong></div>
        {quote.routeNotice && <p className="defi-network-notice">{quote.routeNotice}</p>}
        <p className="defi-network-notice">{quote.networkNotice}</p>
        <label className="defi-ack"><input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} disabled={quoteExpired || !readyForAction} /><span>I understand this Robinhood Chain activity is publicly observable and authorize this swap.</span></label>
        <div className="defi-confirm-row"><button type="button" className="defi-button secondary" onClick={clearQuote}>Cancel quote</button><button type="button" className="defi-button primary" onClick={execute} disabled={!acknowledged || quoteExpired || !readyForAction || !inputAllowed || executeMutation.isPending}>{executeMutation.isPending ? 'Submitting…' : 'Confirm swap'} <ArrowUpRight size={15} /></button></div>
        {executeMutation.isError && <div className="defi-form-error" role="alert"><CircleAlert size={15} />{formError || 'Swap execution failed. The quote may no longer be valid.'}</div>}
      </section>}
      {transaction && <TransactionNotice result={transaction} />}
      <footer className="defi-footnote"><span className="defi-footline" />Only live API-returned assets, balances, and quotes are shown.</footer>
    </>}
  </div>;
}

export function DefiAssetsPage({ preview = false }: { preview?: boolean }) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'assets' | 'transfer'>('assets');
  const bunker = useGetDefiBunker({ query: { enabled: !preview, queryKey: getGetDefiBunkerQueryKey(), staleTime: 10_000, refetchOnMount: 'always', refetchInterval: activeTab === 'assets' ? 15_000 : false } });
  const bunkerSetup = useGetBunkerSetup({ query: { enabled: !preview, queryKey: getGetBunkerSetupQueryKey(), staleTime: 20_000 } });
  const aiBunker = useGetAiBunkerAssets({
    query: {
      enabled: !preview && bunkerSetup.data?.status === 'active',
      queryKey: getGetAiBunkerAssetsQueryKey(),
      staleTime: 5_000,
      refetchOnMount: 'always',
      refetchInterval: activeTab === 'assets' ? 15_000 : false,
    },
  });
  const aiBilling = useGetAiBillingStatus({ query: { enabled: !preview, queryKey: getGetAiBillingStatusQueryKey(), staleTime: 20_000 } });
  const withdrawMutation = useWithdrawDefiAsset();
  const assets = bunker.data?.assets ?? emptyAssets;
  const aiAssets = aiBunker.data?.assets ?? emptyAiAssets;
  const combinedAssets = useMemo(() => {
    const rows = new Map<string, { ai: AiBunkerAssetBalance | null; defi: DefiBunkerAsset | null }>();
    for (const asset of aiAssets) rows.set(asset.address.toLowerCase(), { ai: asset, defi: null });
    for (const asset of assets) {
      const key = asset.address.toLowerCase();
      const row = rows.get(key) ?? { ai: null, defi: null };
      row.defi = asset;
      rows.set(key, row);
    }
    return Array.from(rows.values());
  }, [aiAssets, assets]);
  const [selectedAddress, setSelectedAddress] = useState('');
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [formError, setFormError] = useState('');
  const [transaction, setTransaction] = useState<DefiTransactionResult | null>(null);
  const selected = assets.find((asset) => asset.address === selectedAddress);
  const blockers = bunker.data?.blockers ?? [];
  const readyForAction = !!bunker.data?.ready && blockers.length === 0;
  const aiBunkerAddress = bunkerSetup.data?.aiBunkerAddress ?? null;
  const defiBunkerAddress = bunkerSetup.data?.defiBunkerAddress ?? bunker.data?.bunkerAddress ?? null;
  const pairIsActive = bunkerSetup.data?.status === 'active' && !!aiBunkerAddress && !!defiBunkerAddress;
  const creditRemaining = aiBilling.data?.trialCreditRemainingUsd;
  const creditGranted = aiBilling.data?.trialCreditGrantedUsd ?? 2;
  const creditNotice = aiBilling.isLoading
    ? 'Checking AI credit…'
    : aiBilling.isError
      ? 'AI credit status is unavailable.'
      : bunkerSetup.data?.status !== 'active'
        ? '$2 AI trial credit is granted after both Bunkers are verified.'
        : creditRemaining !== undefined && creditRemaining > 0
          ? `$${creditRemaining.toFixed(2)} of $${creditGranted.toFixed(2)} free AI credit remains.`
          : aiBilling.data?.status === 'topup_required'
            ? 'Free AI credit used. Top up your AI Bunker to continue.'
            : aiBilling.data?.enabled
              ? 'Free AI credit used. Automatic billing is enabled for your AI Bunker.'
            : 'Free AI credit used. Top up your AI Bunker and enable automatic billing to continue.';
  const recipientValid = addressPattern.test(recipient.trim());
  const withdrawalAllowed = !!selected && readyForAction && selected.verified && !selected.blocker && recipientValid
    && amountIsAllowed(selected, amount);
  const refreshBalances = () => {
    void Promise.all([bunker.refetch(), aiBunker.refetch()]);
  };

  useEffect(() => {
    if (!assets.some((asset) => asset.address === selectedAddress)) setSelectedAddress(assets.find((asset) => asset.verified)?.address ?? '');
  }, [assets, selectedAddress]);

  const retry = () => { void bunker.refetch(); };
  const withdraw = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError('');
    setTransaction(null);
    if (!withdrawalAllowed || !selected || !acknowledged) {
      setFormError('Confirm public chain visibility and provide a valid recipient and amount within your available balance.');
      return;
    }
    try {
      const result = await withdrawMutation.mutateAsync({ data: {
        asset: selected.address,
        amount: amount.trim(),
        recipient: recipient.trim(),
        idempotencyKey: crypto.randomUUID(),
        acknowledgePublicChain: true,
      } });
      setTransaction(result);
      setAmount('');
      setRecipient('');
      setAcknowledged(false);
      await queryClient.invalidateQueries({ queryKey: getGetDefiBunkerQueryKey() });
    } catch (error) {
      setFormError(errorText(error));
    }
  };

  return <div className="defi-page">
    <Header title="Digital Assets" subtitle="Manage your Bunker assets and controlled transfers." />
    <DataState loading={bunker.isLoading} error={bunker.isError} retry={retry} ready={bunker.data?.ready} blockers={blockers} />
    {!bunker.isLoading && !bunker.isError && <>
      <section className="defi-bunker-summary" aria-label="Dual Bunker status">
        <div className="defi-bunker-summary-heading">
          <div><span className="defi-step">DUAL BUNKERS</span><h2>AI and DeFi accounts</h2></div>
          <span className={`defi-pair-status ${pairIsActive ? 'active' : ''}`}>{pairIsActive ? 'BOTH ACTIVE' : bunkerSetup.isLoading ? 'CHECKING' : 'SETUP NEEDED'}</span>
        </div>
        <div className="defi-bunker-summary-grid">
          <div className="defi-bunker-summary-card">
            <BunkerAddress address={aiBunkerAddress} label="YOUR AI BUNKER" target="AI Bunker" assets={aiAssets} assetsLoading={aiBunker.isLoading} showDeposit />
            <div className="defi-ai-credit">
              <span>AI TRIAL CREDIT</span>
              <strong>{creditRemaining === undefined ? '—' : `$${creditRemaining.toFixed(2)}`}</strong>
              <p>{creditNotice}</p>
              <small>For AI usage only; it is not a token balance.</small>
            </div>
          </div>
          <div className="defi-bunker-summary-card">
            <BunkerAddress address={defiBunkerAddress} label="YOUR DEFI BUNKER" target="DeFi Bunker" assets={assets} assetsLoading={bunker.isLoading} showDeposit />
            <p className="defi-bunker-summary-copy">Assets, swaps, and controlled transfers use this DeFi Bunker. Both Bunkers are created together after you choose Create Bunker.</p>
          </div>
        </div>
      </section>
      {blockers.length > 0 && bunker.data?.ready && <div className="defi-blockers">{blockers.map((blocker, index) => <p key={`${index}-${blocker}`}>{blocker}</p>)}</div>}
      <section className="defi-assets-section">
        <div className="defi-assets-tabs" role="tablist" aria-label="Digital asset actions">
          <button id="assets-tab" type="button" role="tab" aria-selected={activeTab === 'assets'} aria-controls="assets-panel" className={activeTab === 'assets' ? 'active' : ''} onClick={() => setActiveTab('assets')}>Assets</button>
          <button id="transfer-tab" type="button" role="tab" aria-selected={activeTab === 'transfer'} aria-controls="transfer-panel" className={activeTab === 'transfer' ? 'active' : ''} onClick={() => setActiveTab('transfer')}>Controlled transfer</button>
        </div>
        {activeTab === 'assets' ? <div id="assets-panel" role="tabpanel" aria-labelledby="assets-tab">
          <div className="defi-section-heading"><div><span className="defi-step">LIVE BUNKER INVENTORY</span><h2>Bunker balances</h2></div><button className="defi-refresh-button" type="button" onClick={refreshBalances} disabled={bunker.isFetching || aiBunker.isFetching}><RefreshCw size={12} className={bunker.isFetching || aiBunker.isFetching ? 'spinning' : ''} />{bunker.isFetching || aiBunker.isFetching ? 'Checking…' : 'Refresh balances'}</button></div>
          {aiBunker.isError ? <div className="defi-form-error" role="alert"><CircleAlert size={15} />AI Bunker balances could not be verified. Try refreshing.</div> : null}
          {aiBunker.data?.blockers.length ? <div className="defi-form-error" role="status"><CircleAlert size={15} />{aiBunker.data.blockers.join(' ')}</div> : null}
          {(bunker.isLoading || aiBunker.isLoading) ? <div className="defi-inline-empty"><WalletCards size={19} /><div><strong>Checking Bunker balances</strong><p>Fetching confirmed balances from Robinhood Chain.</p></div></div> : null}
          {!bunker.isLoading && !aiBunker.isLoading && combinedAssets.length === 0 ? <div className="defi-inline-empty"><WalletCards size={19} /><div><strong>No Bunker balances returned</strong><p>Balances appear here after a deposit is confirmed on Robinhood Chain.</p></div></div> : null}
          {combinedAssets.length > 0 ?
            <div className="defi-asset-table">
              <div className="defi-asset-table-head defi-bunker-balance-head"><span>ASSET</span><span>AI BUNKER</span><span>DEFI BUNKER</span></div>
              {combinedAssets.map(({ ai, defi }) => {
                const asset = defi ?? ai!;
                const aiStatus = ai?.blocker ?? (ai?.verified ? (ai.balanceRaw !== '0' ? 'Available' : 'No balance') : 'Unavailable');
                const defiStatus = defi?.blocker ?? (defi?.verified ? (defi.canTrade ? 'Available' : 'No balance') : 'Unavailable');
                return <article className="defi-asset-row defi-bunker-balance-row" key={asset.address}>
                  <div className="defi-asset-ident"><AssetLogo symbol={asset.symbol} /><div><strong>{asset.symbol}</strong><span>{asset.name}</span><code>{asset.address}</code></div></div>
                  <div className={`defi-bunker-balance-cell ${ai?.verified && ai.balanceRaw !== '0' ? 'available' : ''}`}><strong>{ai?.balance ?? 'Unavailable'}</strong><span>{aiStatus}</span></div>
                  <div className={`defi-bunker-balance-cell ${defi?.verified && defi.canTrade ? 'available' : ''}`}><strong>{defi?.balance ?? 'Unavailable'}</strong><span>{defiStatus}</span></div>
                </article>;
              })}
            </div> : null}
        </div> : <div id="transfer-panel" role="tabpanel" aria-labelledby="transfer-tab">
      <div className="defi-withdraw-grid">
        <section className="defi-withdraw-panel">
          <div className="defi-section-heading"><div><span className="defi-step">CONTROLLED TRANSFER</span><h2>Withdraw an asset</h2></div><ArrowUpRight size={17} /></div>
          <p className="defi-panel-copy">Send an available Bunker asset to an EVM address you control. Withdrawals are limited by the balance in your DeFi Bunker.</p>
          <form onSubmit={withdraw}>
            <AssetSelect label="Asset to withdraw" value={selectedAddress} assets={assets.filter((asset) => asset.verified)} onChange={(value) => { setSelectedAddress(value); setAmount(''); }} disabled={!readyForAction} />
            {selected && <div className="defi-withdraw-availability"><span>Available balance</span><strong>{selected.balance} {selected.symbol}</strong>{selected.blocker && <b>{selected.blocker}</b>}{!selected.verified && <b>This asset is not verified for withdrawals.</b>}</div>}
            <label className="defi-field"><span>Amount</span><input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" disabled={!readyForAction || !selected} /></label>
            <label className="defi-field"><span>Recipient address</span><input value={recipient} onChange={(event) => setRecipient(event.target.value)} placeholder="0x…" autoComplete="off" spellCheck={false} disabled={!readyForAction} aria-invalid={recipient.length > 0 && !recipientValid} /></label>
            {recipient.length > 0 && !recipientValid && <p className="defi-field-note">Enter a valid 42-character EVM address.</p>}
            {selected && !amountIsAllowed(selected, amount) && amount.length > 0 && <p className="defi-field-note">Amount exceeds your available balance.</p>}
            {selected && (!selected.verified || !!selected.blocker) && <p className="defi-field-note">{selected.blocker ?? 'This asset is not verified for withdrawal.'}</p>}
            <label className="defi-ack"><input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} disabled={!readyForAction} /><span>I understand Robinhood Chain activity is publicly observable and authorize this withdrawal.</span></label>
            {formError && <div className="defi-form-error" role="alert"><CircleAlert size={15} />{formError}</div>}
            {withdrawMutation.isError && !formError && <div className="defi-form-error" role="alert"><CircleAlert size={15} />Withdrawal failed. Check the destination and available balance, then try again.</div>}
            <button className="defi-button primary defi-withdraw-submit" type="submit" disabled={!readyForAction || !withdrawalAllowed || !acknowledged || withdrawMutation.isPending}>{withdrawMutation.isPending ? 'Submitting withdrawal…' : 'Review and withdraw'} <ArrowUpRight size={15} /></button>
          </form>
        </section>
      </div>
        </div>}
      </section>
      {transaction && <TransactionNotice result={transaction} />}
      {formError && !transaction && !withdrawMutation.isError && <div className="defi-form-error" role="alert"><CircleAlert size={15} />{formError}</div>}
      <footer className="defi-footnote"><span className="defi-footline" />Balances refresh from the service after every completed operation.</footer>
    </>}
  </div>;
}
