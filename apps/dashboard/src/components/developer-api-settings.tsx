import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getListDeveloperApiKeysQueryKey,
  getListDeveloperTransactionIntentsQueryKey,
  useConfirmDeveloperTransactionIntent,
  useCreateDeveloperApiKey,
  useListDeveloperApiKeys,
  useListDeveloperTransactionIntents,
  useRejectDeveloperTransactionIntent,
  useRevokeDeveloperApiKey,
  useReviewDeveloperTransactionIntent,
} from "@cognisec/api-client-react";
import type {
  DeveloperApiKeyCreated,
  DeveloperApiKeyList,
  DeveloperApiScope,
  DeveloperTransactionIntent,
} from "@cognisec/api-client-react";
import { Check, Copy, KeyRound, LoaderCircle, Shield, X } from "lucide-react";

const defaultScopes: DeveloperApiScope[] = ["ai:catalog:read", "chat:read", "chat:write"];

function readableValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value);
}

function previewEntries(preview: DeveloperTransactionIntent["preview"]) {
  if (!preview) return [];
  const hidden = new Set(["quoteToken", "expiresAt"]);
  return Object.entries(preview).filter(([key, value]) => !hidden.has(key) && value !== null && value !== undefined);
}

export function DeveloperApiSettings() {
  const queryClient = useQueryClient();
  const keysQuery = useListDeveloperApiKeys({
    query: { queryKey: getListDeveloperApiKeysQueryKey() },
  });
  const intentsQuery = useListDeveloperTransactionIntents({
    query: { queryKey: getListDeveloperTransactionIntentsQueryKey(), refetchInterval: 12_000 },
  });
  const createKey = useCreateDeveloperApiKey();
  const revokeKey = useRevokeDeveloperApiKey();
  const reviewIntent = useReviewDeveloperTransactionIntent();
  const approveIntent = useConfirmDeveloperTransactionIntent();
  const rejectIntent = useRejectDeveloperTransactionIntent();
  const [name, setName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [selectedScopes, setSelectedScopes] = useState<DeveloperApiScope[]>(defaultScopes);
  const [createdKey, setCreatedKey] = useState<DeveloperApiKeyCreated | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [reviewedIntentId, setReviewedIntentId] = useState("");
  const [chainAcknowledged, setChainAcknowledged] = useState(false);

  const invalidateDeveloperData = () => {
    void queryClient.invalidateQueries({ queryKey: getListDeveloperApiKeysQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getListDeveloperTransactionIntentsQueryKey() });
  };

  useEffect(() => {
    setChainAcknowledged(false);
  }, [reviewedIntentId]);

  const data = keysQuery.data as DeveloperApiKeyList | undefined;
  const create = () => {
    setErrorMessage("");
    createKey.mutate(
      { data: { name: name.trim(), scopes: selectedScopes, expiresAt: expiry ? `${expiry}T23:59:59.999Z` : null } },
      {
        onSuccess: (result) => {
          setCreatedKey(result);
          setName("");
          invalidateDeveloperData();
        },
        onError: (error) => setErrorMessage(error.message || "Could not create the API key."),
      },
    );
  };

  const requestReview = (intentId: string) => {
    setErrorMessage("");
    reviewIntent.mutate(
      { intentId },
      {
        onSuccess: (row) => {
          setReviewedIntentId(row.id);
          invalidateDeveloperData();
        },
        onError: (error) => setErrorMessage(error.message || "Could not refresh the transaction preview."),
      },
    );
  };

  const approve = (intentId: string) => {
    approveIntent.mutate(
      { intentId, data: { acknowledgePublicChain: true } },
      {
        onSuccess: () => {
          setReviewedIntentId("");
          setChainAcknowledged(false);
          invalidateDeveloperData();
        },
        onError: (error) => setErrorMessage(error.message || "The transaction was not submitted."),
      },
    );
  };

  const reject = (intentId: string) => {
    rejectIntent.mutate(
      { intentId },
      {
        onSuccess: () => {
          if (reviewedIntentId === intentId) setReviewedIntentId("");
          invalidateDeveloperData();
        },
        onError: (error) => setErrorMessage(error.message || "Could not reject the request."),
      },
    );
  };

  return (
    <section className="availability-card" data-testid="developer-api-settings">
      <h2 style={{ fontSize: 14, margin: "0 0 5px" }}>Developer API</h2>
      <p>Create scoped keys for scripts and developer tools. A key is shown once; it cannot approve or directly submit swaps or withdrawals.</p>
      {keysQuery.isLoading ? <p>Loading API key settings…</p> : keysQuery.isError ? (
        <p role="alert">Developer API settings are unavailable. Refresh the page to try again.</p>
      ) : <>
        <label className="settings-row">
          <span><strong>Key name</strong><small>Use one key per project or environment.</small></span>
          <input aria-label="API key name" value={name} maxLength={80} onChange={(event) => setName(event.target.value)} placeholder="My integration" />
        </label>
        <label className="settings-row">
          <span><strong>Expiration</strong><small>Optional. Keys can be revoked at any time.</small></span>
          <input aria-label="API key expiration" type="date" value={expiry} min={new Date().toISOString().slice(0, 10)} onChange={(event) => setExpiry(event.target.value)} />
        </label>
        <div className="developer-api-scopes">
          <strong>Permissions</strong>
          {data?.scopes.map((scope) => (
            <label key={scope.id} className="settings-row developer-api-scope">
              <input
                type="checkbox"
                checked={selectedScopes.includes(scope.id)}
                onChange={(event) => setSelectedScopes((current) =>
                  event.target.checked
                    ? [...current, scope.id]
                    : current.filter((item) => item !== scope.id),
                )}
              />
              <span><strong>{scope.label}</strong><small>{scope.description}</small></span>
            </label>
          ))}
        </div>
        {errorMessage && <p role="alert">{errorMessage}</p>}
        <button
          className="button-small"
          type="button"
          disabled={!name.trim() || selectedScopes.length === 0 || createKey.isPending}
          onClick={create}
        >
          {createKey.isPending ? <><LoaderCircle size={13} /> Creating…</> : <><KeyRound size={13} /> Create API key</>}
        </button>
        {createdKey && <div className="developer-api-secret" role="status">
          <strong>Copy this key now</strong>
          <p>{createdKey.warning}</p>
          <input aria-label="New API key secret" readOnly value={createdKey.secret} onFocus={(event) => event.currentTarget.select()} />
          <button className="button-small" type="button" onClick={() => void navigator.clipboard?.writeText(createdKey.secret).catch(() => setErrorMessage("Clipboard access was blocked. Select and copy the key above."))}>
            <Copy size={13} /> Copy key
          </button>
          <button className="button-small" type="button" onClick={() => setCreatedKey(null)}>Done</button>
        </div>}
        <div className="developer-api-key-list">
          {data?.keys.map((key) => (
            <div className="settings-row developer-api-key" key={key.id}>
              <span>
                <strong>{key.name}</strong>
                <small>{key.keyPrefix}… · {key.scopes.join(", ")}</small>
                <small>{key.revokedAt ? "Revoked" : key.expiresAt && new Date(key.expiresAt).getTime() < Date.now() ? "Expired" : "Active"} · Last used {key.lastUsedAt ? new Date(key.lastUsedAt).toLocaleString("en-GB", { timeZone: "UTC", timeZoneName: "short" }) : "never"}</small>
              </span>
              {!key.revokedAt && <button
                className="button-small"
                type="button"
                disabled={revokeKey.isPending}
                onClick={() => {
                  if (window.confirm(`Revoke "${key.name}"? Applications using this key will stop working.`)) {
                    revokeKey.mutate({ keyId: key.id }, { onSuccess: invalidateDeveloperData });
                  }
                }}
              ><X size={13} /> Revoke</button>}
            </div>
          ))}
        </div>
      </>}

      <div className="developer-intent-queue">
        <h3><Shield size={14} /> Transaction requests requiring your approval</h3>
        <p>Review the latest quote or withdrawal details, then approve each operation here. API keys cannot submit asset transfers by themselves.</p>
        {intentsQuery.isLoading ? <p>Checking for requests…</p> : intentsQuery.isError ? (
          <p role="alert">Transaction requests could not be loaded.</p>
        ) : (intentsQuery.data ?? []).length === 0 ? <p>No pending requests.</p> : (intentsQuery.data ?? []).map((intent) => {
          const preview = intent.preview;
          const isReviewed = intent.id === reviewedIntentId && intent.status === "ready_for_approval";
          const expired = !intent.expiresAt || new Date(intent.expiresAt).getTime() <= Date.now();
          return <article className="developer-intent" key={intent.id}>
            <div className="settings-row">
              <span><strong>{intent.kind === "swap" ? "Swap request" : "Withdrawal request"}</strong><small>Request {intent.requestId}</small></span>
              <span className="developer-intent-status">{intent.status.replaceAll("_", " ")}</span>
            </div>
            {isReviewed && preview && <div className="developer-intent-preview">
              {previewEntries(preview).map(([key, value]) => (
                <div key={key}><small>{key.replaceAll(/([A-Z])/g, " $1")}</small><strong>{readableValue(value)}</strong></div>
              ))}
              <p>On-chain activity can be publicly observable. Confirm the exact amount, assets, and destination before submitting.</p>
              <label className="settings-row developer-api-scope">
                <input type="checkbox" checked={chainAcknowledged} onChange={(event) => setChainAcknowledged(event.target.checked)} />
                <span><strong>I reviewed the details and understand this operation is public on-chain.</strong></span>
              </label>
            </div>}
            {intent.status === "execution_uncertain" && <p role="status">The service could not confirm the final result. Check the request status before creating another transaction request.</p>}
            <div className="developer-intent-actions">
              {["pending_review", "ready_for_approval"].includes(intent.status) && <button className="button-small" type="button" disabled={reviewIntent.isPending} onClick={() => requestReview(intent.id)}>
                {reviewIntent.isPending && reviewIntent.variables?.intentId === intent.id
                  ? "Refreshing…"
                  : isReviewed ? "Refresh reviewed details" : "Review fresh details"}
              </button>}
              {isReviewed && <>
                <button className="button-small" type="button" disabled={!chainAcknowledged || expired || approveIntent.isPending} onClick={() => approve(intent.id)}>
                  {approveIntent.isPending ? "Submitting…" : "Confirm and submit"}
                </button>
                <button className="button-small" type="button" disabled={rejectIntent.isPending} onClick={() => reject(intent.id)}>Reject</button>
              </>}
              {!isReviewed && ["pending_review", "ready_for_approval"].includes(intent.status) && <button className="button-small" type="button" disabled={rejectIntent.isPending} onClick={() => reject(intent.id)}>Reject</button>}
            </div>
          </article>;
        })}
      </div>
    </section>
  );
}
