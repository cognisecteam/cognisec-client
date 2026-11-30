import { useEffect, useState, type ReactNode } from 'react';
import { NetworkActivitySection } from './network-activity';
import { HeyProjectEmbed } from './hey-project-embed';

const app = 'https://app.cognisec.org';
const docs = 'https://docs.cognisec.org';
const route = (path: string) => `${app}${path}`;
function Arrow() {
  return <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M2.5 8h10m-4-4 4 4-4 4" /></svg>;
}

function LinkButton({ href, children, subtle = false, testId }: { href: string; children: ReactNode; subtle?: boolean; testId: string }) {
  return <a className={`cx-button${subtle ? ' is-subtle' : ''}`} href={href} data-testid={testId}>{children}<Arrow /></a>;
}

function BunkerFeatureIcon({ kind }: { kind: 'account' | 'funding' | 'execution' | 'assets' }) {
  const paths = {
    account: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
    funding: <><path d="m12 3 8 4v10l-8 4-8-4V7l8-4Z" /><path d="m4 7 8 4 8-4M12 11v10" /></>,
    execution: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
    assets: <><path d="M12 3 19 6v5c0 4.5-3 7.8-7 10-4-2.2-7-5.5-7-10V6l7-3Z" /><path d="m9 12 2 2 4-4" /></>,
  };
  return <svg className="cx-bunker-feature-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">{paths[kind]}</svg>;
}

function SwapStageIcon({ kind }: { kind: 'assets' | 'quote' | 'route' | 'receipt' }) {
  const paths = {
    assets: <><path d="M12 3 20 7.5 12 12 4 7.5 12 3Z" /><path d="m4 12 8 4.5 8-4.5M4 16.5 12 21l8-4.5" /></>,
    quote: <><path d="M4 7h15l-3-3M20 17H5l3 3" /><path d="M7 12h10" /></>,
    route: <><circle cx="6" cy="6" r="2" /><circle cx="18" cy="18" r="2" /><path d="M8 6h4a4 4 0 0 1 4 4v4a4 4 0 0 0 4 4" /></>,
    receipt: <><path d="M7 3h10l3 3v15l-3-2-3 2-3-2-4 2V3Z" /><path d="M10 9h5M10 13h5" /></>,
  };
  return <svg className="cx-swap-stage-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">{paths[kind]}</svg>;
}

function SecurityDiagram() {
  const rows = [
    { label: 'GitHub identity', sub: 'Application sign-in', status: 'Implemented', live: true },
    { label: 'Cognisec backend authorization', sub: 'Session and server-side access boundary', status: 'Implemented', live: true },
    { label: 'CognisecPay relayer', sub: 'Sponsored execution path', status: 'Live', live: true },
    { label: 'Bunker contract', sub: 'Smart-account deployment', status: 'Deployed & live', live: true },
    { label: 'Robinhood Chain / receipt verification', sub: 'Execution and end-to-end outcome', status: 'Live', live: true },
  ];
  return <ol className="cx-security-map" aria-label="Cognisec identity to transaction receipt path">
    {rows.map((row, index) => <li className={`cx-security-step${row.live ? ' is-live' : ' is-unavailable'}`} key={row.label}>
      <span className="cx-security-icon" aria-hidden="true">
        {index === 0 ? <svg viewBox="0 0 24 24"><path d="M8.5 19.2c-3.2-1-4.6-3.7-4.6-6.6 0-4.2 2.9-7.4 8.1-7.4 4.9 0 8.1 3 8.1 7.4 0 3.8-2.1 6.6-5.7 7.1-.7.1-1-.4-1-1v-1.6c0-.9-.3-1.5-.7-1.8 2.4-.3 4.8-1.2 4.8-5.1 0-1.1-.4-2.1-1.1-2.8.1-.3.5-1.5-.1-2.8 0 0-.9-.3-2.9 1.1a10.3 10.3 0 0 0-5.2 0C6.2 4.3 5.3 4.6 5.3 4.6c-.6 1.3-.2 2.5-.1 2.8-.7.7-1.1 1.7-1.1 2.8 0 3.9 2.4 4.8 4.8 5.1-.3.3-.6.8-.7 1.5-.6.3-2 .7-2.9-.9 0 0-.5-.9-1.4-1-.8-.1-.9.5-.1.7.9.3 1.3 1.5 1.3 1.5.7 1.9 2.7 1.3 3.1 1.1v.8c0 .6-.3 1.1-1 1Z" /></svg>
          : index === 1 ? <svg viewBox="0 0 24 24"><path d="M12 3 20 6v5.3c0 4.5-3 7.8-8 9.7-5-1.9-8-5.2-8-9.7V6l8-3Z" /><path d="m9 12 2 2 4-4" /></svg>
          : index === 2 ? <svg viewBox="0 0 24 24"><path d="m13.4 2-8 11h5.5L9.7 22l8.9-12h-5.8L13.4 2Z" /></svg>
          : index === 3 ? <svg viewBox="0 0 24 24"><path d="m12 3 8 4.5-8 4.5-8-4.5L12 3Z" /><path d="m4 12 8 4.5 8-4.5M4 16.5 12 21l8-4.5" /></svg>
          : <svg viewBox="0 0 24 24"><path d="m9.7 14.3 4.6-4.6" /><path d="M8.2 16.3 6.8 17.7a4 4 0 0 1-5.6-5.6l4.1-4.1a4 4 0 0 1 5.6 0M15.8 7.7l1.4-1.4a4 4 0 1 1 5.6 5.6l-4.1 4.1a4 4 0 0 1-5.6 0" /></svg>}
      </span>
      <div className="cx-security-step-copy"><h3>{row.label}</h3><p>{row.sub}</p></div>
      <strong>{row.status}</strong>
    </li>)}
  </ol>;
}

export function LandingContent() {
  const [mobileFooter, setMobileFooter] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches
  );

  useEffect(() => {
    const mobileQuery = window.matchMedia('(max-width: 640px)');
    const updateMobileFooter = () => setMobileFooter(mobileQuery.matches);
    updateMobileFooter();
    mobileQuery.addEventListener('change', updateMobileFooter);
    return () => mobileQuery.removeEventListener('change', updateMobileFooter);
  }, []);

  useEffect(() => {
    const targetId = window.location.hash.slice(1);
    if (!targetId) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({
        behavior: 'auto',
        block: 'start',
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return <>
    <main className="cx-page">
      <NetworkActivitySection />

      <section className="cx-section cx-ai" id="ai-models" aria-labelledby="ai-title" data-testid="section-ai-models">
        <div className="cx-wrap">
          <div className="cx-heading-grid">
            <h2 id="ai-title">Hundreds of models.<br /><em>One secure platform.</em></h2>
            <div><p className="cx-lead">Discover and use AI models for advanced reasoning, software development, research, analysis, writing, and everyday tasks through a single interface.</p>
              <p>Rather than managing separate applications and provider credentials for every model, Cognisec brings supported AI models into one private workspace.</p>
              <p>The live in-app catalog shows the models available to your account, their capabilities, and current pricing—so you can choose the right model without managing separate provider credentials.</p>
              <LinkButton href={route('/models')} testId="cta-ai-models">Explore AI Models</LinkButton>
            </div>
          </div>
          <div className="cx-capabilities">
            <article><h3>Choose the right model</h3><p>Compare the available options for reasoning, coding, research, and general assistance.</p></article>
            <article><h3>Pay for actual usage</h3><p>AI charges are intended to reflect verified provider usage and applicable model pricing, without a mandatory subscription.</p></article>
            <article><h3>Keep credentials private</h3><p>Provider credentials are handled by Cognisec’s backend; you do not manage separate API keys.</p></article>
            <article><h3>See what is available</h3><p>Check current models, capabilities, and pricing in the application, where provider data is supplied.</p></article>
          </div>
        </div>
      </section>

      <section className="cx-section cx-bunkers" id="bunker" aria-labelledby="bunker-title" data-testid="section-bunker">
        <div className="cx-wrap cx-bunker-wrap">
          <div className="cx-bunker-intro">
            <h2 id="bunker-title">Bunker access,<br /><em>designed for your GitHub.</em></h2>
            <div className="cx-bunker-copy">
              <p className="cx-lead">A dedicated smart-account architecture for onchain finance, designed around your Cognisec GitHub identity.</p>
              <p>Bunker contracts are deployed and live on Robinhood Chain. Each user can create a personal smart account for supported deposits, withdrawals, and authorized swaps.</p>
              <LinkButton href={route('/bunker')} testId="cta-bunker">Explore Your Bunker</LinkButton>
            </div>
          </div>
          <div className="cx-bunker-features">
            <article><BunkerFeatureIcon kind="account" /><div><h3>Your GitHub identity</h3><p>Use GitHub sign-in for your Cognisec account.</p></div></article>
            <article><BunkerFeatureIcon kind="funding" /><div><h3>Isolated smart account</h3><p>Each user can create a personal Bunker from the deployed factory.</p></div></article>
            <article><BunkerFeatureIcon kind="execution" /><div><h3>Onchain activity</h3><p>Balances and transaction receipts are read from Robinhood Chain.</p></div></article>
            <article><BunkerFeatureIcon kind="assets" /><div><h3>Explicit authorization</h3><p>Bunker deposits, withdrawals, and swaps require user approval.</p></div></article>
          </div>
          <p className="cx-inline-state"><span />Live on Robinhood Chain for supported operations.</p>
        </div>
      </section>

      <section className="cx-section cx-swap" id="private-swap" aria-labelledby="swap-title" data-testid="section-private-swap">
        <div className="cx-wrap">
          <div className="cx-swap-hero">
            <div className="cx-swap-intro">
              <div className="cx-swap-state" role="status" data-testid="status-private-swap"><span aria-hidden="true" />Live</div>
              <h2 id="swap-title">Private<br /><em>Swap.</em></h2>
              <p className="cx-lead">Your swaps happen inside your Bunker, keeping swap execution separate from your main wallet.</p>
              <p>Live quotes and routes are available for supported assets on Robinhood Chain. Deposit and withdrawal transactions may still be linked onchain; additional privacy routing is in development.</p>
              <LinkButton href={route('/swap')} testId="cta-private-swap">Open Private Swap</LinkButton>
            </div>
            <div className="cx-swap-art" aria-hidden="true" />
          </div>
          <div className="cx-swap-process" aria-label="Illustrative swap review stages; not currently available">
            {[
              { icon: 'assets' as const, title: 'Choose assets', detail: 'Select supported tokens' },
              { icon: 'quote' as const, title: 'Review your quote', detail: 'Check price and fees' },
              { icon: 'route' as const, title: 'Inspect the route', detail: 'Review the execution path' },
              { icon: 'receipt' as const, title: 'Authorize your swap', detail: 'Confirm the receipt and result' },
            ].map((stage, index) => <article className="cx-swap-stage" key={stage.title}>
              <div className="cx-swap-stage-mark"><SwapStageIcon kind={stage.icon} /><span>{String(index + 1).padStart(2, '0')}</span></div>
              <h3>{stage.title}</h3><p>{stage.detail}</p>
            </article>)}
          </div>
          <div className="cx-swap-bottom">
            <p className="cx-swap-secondary">Review before you authorize.<br /><span>Submit the exact operation from your personal Bunker.</span></p>
            <div className="cx-swap-capabilities" aria-label="Private Swap capability availability">
              <div><span>Privacy routing</span><b>In development</b></div>
              <div><span>Quotes</span><b>Live</b></div>
              <div><span>Routes</span><b>Live</b></div>
              <div><span>Execution</span><b>Live</b></div>
            </div>
          </div>
          <p className="cx-footnote">Deposit and withdrawal transactions may still be linked onchain for now. We’re working on adding a privacy layer to help break that connection.</p>
        </div>
      </section>

      <section className="cx-section cx-security" id="security" aria-labelledby="security-title" data-testid="section-security">
        <div className="cx-security-layout">
          <div className="cx-security-art" aria-hidden="true" />
          <div className="cx-security-content">
            <div className="cx-security-intro">
              <h2 id="security-title">Security is built into<br /><em>how Cognisec operates.</em></h2>
              <div>
                <p className="cx-lead">Bringing AI services and onchain finance together means protecting more than sign-in: provider credentials, account resources, authorization boundaries, billing records, and transaction outcomes all matter.</p>
                <p>GitHub identity and server-side authorization connect to CognisecPay-sponsored execution, deployed Bunker contracts, and live Robinhood Chain receipt verification.</p>
              </div>
            </div>
            <SecurityDiagram />
            <LinkButton href={`${docs}/resources/security-architecture`} testId="cta-security">Explore the Security Architecture</LinkButton>
          </div>
        </div>
        <div className="cx-wrap">
          <div className="cx-security-list">
            <article><h3>Account access</h3><p>GitHub OAuth establishes your Cognisec identity. Server-side authorization protects account resources.</p></article>
            <article><h3>Transaction restrictions</h3><p>Transaction requests are checked against the configured network, contract, permitted operation, and authorization before submission.</p></article>
            <article><h3>Contract controls</h3><p>Deployed Bunker contracts provide the account boundary for user-authorized deposits, swaps, and withdrawals.</p></article>
            <article><h3>Verified outcomes</h3><p>Robinhood Chain receipts and transaction results are checked before an operation is shown as complete.</p></article>
          </div>
        </div>
      </section>

      <section className="cx-section cx-developer-resources" id="developer-resources" aria-labelledby="developer-resources-title" data-testid="section-developer-resources">
        <div className="cx-wrap">
          <div className="cx-heading-grid cx-developer-heading">
            <h2 id="developer-resources-title">Build with<br /><em>Cognisec.</em></h2>
            <div>
              <p className="cx-lead">Official documentation, API definitions, and client source code.</p>
              <p>Explore the product guides, integrate with the Cognisec API, or inspect the public mobile client.</p>
            </div>
          </div>
          <div className="cx-developer-resource-grid">
            <a className="cx-developer-resource" href={`${docs}/resources/documentation`} target="_blank" rel="noopener noreferrer" data-testid="developer-documentation">
              <h3>Product documentation</h3>
              <p>Guides to Cognisec’s platform, supported workflows, and security boundaries.</p>
              <span>Open documentation <Arrow /></span>
            </a>
            <a className="cx-developer-resource" href={`${docs}/developer/api-reference`} target="_blank" rel="noopener noreferrer" data-testid="developer-api-reference">
              <h3>Developer API reference</h3>
              <p>API endpoints, authentication scopes, request formats, and transaction approval rules.</p>
              <span>Open API reference <Arrow /></span>
            </a>
            <a className="cx-developer-resource" href="https://raw.githubusercontent.com/cognisecteam/cognisec-client/main/packages/api-spec/openapi.yaml" target="_blank" rel="noopener noreferrer" data-testid="developer-openapi-spec">
              <h3>OpenAPI specification</h3>
              <p>The versioned public API contract used by Cognisec clients.</p>
              <span>View API specification <Arrow /></span>
            </a>
            <a className="cx-developer-resource" href="https://github.com/cognisecteam/cognisec-mobile-client" target="_blank" rel="noopener noreferrer" data-testid="developer-mobile-source">
              <h3>Mobile client source</h3>
              <p>Explore the public Cognisec mobile application repository.</p>
              <span>View mobile repository <Arrow /></span>
            </a>
          </div>
        </div>
      </section>

      <section className="cx-section cx-hey" id="project-intelligence" aria-labelledby="hey-title" data-testid="section-project-intelligence">
        <div className="cx-wrap">
          <div className="cx-hey-heading">
            <h2 id="hey-title">Cognisec on<br /><em>HEY Research.</em></h2>
            <p className="cx-lead">Explore a live public snapshot of Cognisec from HEY Research Lab.</p>
          </div>
          <div className="cx-hey-project-frame">
            <HeyProjectEmbed />
          </div>
          <p className="cx-hey-note">This widget displays public project information. HEY Research Lab says it does not contact project builders.</p>
        </div>
      </section>

    </main>

    <footer className="cx-footer" data-testid="site-footer">
      <div className="cx-wrap">
        <div className="cx-footer-main">
          <div className="cx-footer-brand">
            <a href="#top" className="cx-footer-wordmark" data-testid="link-footer-home">COGNISEC</a>
            <p>Private and Secure Intelligence.</p>
            <p>Cognisec brings supported AI services and onchain tools into one platform, with separate account systems and controlled execution for eligible operations.</p>
            <LinkButton href={`${docs}/resources/documentation`} subtle testId="footer-documentation-cta">Documentation</LinkButton>
          </div>
          <details className="cx-footer-group" open={!mobileFooter}>
            <summary><span>Platform</span><svg aria-hidden="true" viewBox="0 0 16 16"><path d="m3 6 5 5 5-5" /></svg></summary>
            <div className="cx-footer-links">
              <a href={`${docs}/platform`} data-testid="footer-platform-overview">Platform overview</a>
              <a href={`${docs}/platform/ai-models`} data-testid="footer-ai-models">AI Models</a>
              <a href={`${docs}/platform/ai-chat`} data-testid="footer-ai-chat">AI Chat</a>
              <a href={`${docs}/platform/defi-bunker`} data-testid="footer-defi-bunker">DeFi Bunker</a>
              <a href={`${docs}/platform/ai-bunker`} data-testid="footer-ai-bunker">AI Bunker</a>
              <a href={`${docs}/platform/private-swap`} data-testid="footer-private-swap">Private Swap</a>
              <a href={`${docs}/platform/digital-assets`} data-testid="footer-digital-assets">Digital Assets</a>
            </div>
          </details>
          <details className="cx-footer-group" open={!mobileFooter}>
            <summary><span>Resources</span><svg aria-hidden="true" viewBox="0 0 16 16"><path d="m3 6 5 5 5-5" /></svg></summary>
            <div className="cx-footer-links">
              <a href={`${docs}/resources`} data-testid="footer-resources-overview">Resources overview</a>
              <a href={`${docs}/resources/documentation`} data-testid="footer-documentation">Documentation</a>
              <a href={`${docs}/resources/security-architecture`} data-testid="footer-security">Security Architecture</a>
              <a href={`${docs}/resources/supported-networks`} data-testid="footer-networks">Supported Networks</a>
              <a href={`${docs}/resources/model-availability`} data-testid="footer-models">Model Availability</a>
            </div>
          </details>
          <details className="cx-footer-group" open={!mobileFooter}>
            <summary><span>Legal &amp; risk</span><svg aria-hidden="true" viewBox="0 0 16 16"><path d="m3 6 5 5 5-5" /></svg></summary>
            <div className="cx-footer-links">
              <a href={`${docs}/legal`} data-testid="footer-legal-overview">Legal overview</a>
              <a href={`${docs}/legal/terms`} data-testid="footer-terms">Terms of Service</a>
              <a href={`${docs}/legal/privacy`} data-testid="footer-privacy">Privacy Policy</a>
              <a href={`${docs}/legal/risk-disclosure`} data-testid="footer-risk">Risk Disclosure</a>
            </div>
          </details>
        </div>
        <div className="cx-disclaimer" id="risk-disclosure" data-testid="risk-disclosure">
          <strong>Risk Disclosure</strong>
          <p>Cognisec enables users to turn supported tokenized assets, including stocks and crypto, into credits for AI services, alongside privacy-focused swaps through personal DeFi Bunkers. Digital assets, tokenized equities, and DeFi involve market, liquidity, smart contract, technical, and regulatory risks. Bunker-based swaps separate swap operations from users’ main wallets, but onchain activity may remain publicly observable. Private deposit and withdrawal features are still in development. AI service charges are separate from blockchain gas fees, and sponsored gas applies only to eligible operations. AI model and asset availability depend on supported integrations, network compatibility, and applicable restrictions.</p>
        </div>
        <div className="cx-copyright">
          <span>© Cognisec. All rights reserved.</span>
          <div className="cx-social-icons">
            <a className="cx-social-icon cx-social-icon--filled" href="https://x.com/cognisecorg" target="_blank" rel="noopener noreferrer" aria-label="Cognisec on X" title="Cognisec on X" data-testid="footer-x">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.5 22H2.3l7.3-8.4L1.8 2h6.4l4.5 6.8L18.9 2Zm-1.1 17.9h1.7L7.2 3.9H5.4l12.4 16Z" /></svg>
            </a>
            <a className="cx-social-icon cx-social-icon--logo" href="https://dexscreener.com/" target="_blank" rel="noopener noreferrer" aria-label="DexScreener" title="DexScreener" data-testid="footer-dexscreener">
              <img src={`${import.meta.env.BASE_URL}dexscreener-mark.png`} alt="" />
            </a>
            <a className="cx-social-icon cx-social-icon--stroke" href={`${docs}/resources/documentation`} target="_blank" rel="noopener noreferrer" aria-label="Cognisec Documentation" title="Documentation" data-testid="footer-docs">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.2C9.4 4.4 6 4.1 3.5 5v14c2.5-.9 5.9-.6 8.5 1.2 2.6-1.8 6-2.1 8.5-1.2V5c-2.5-.9-5.9-.6-8.5 1.2Z" /><path d="M12 6.3v13.8M6.3 8.4c1.5-.2 3.1.1 4.4.9m7-1c-1.5-.2-3.1.1-4.4.9" /></svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  </>;
}
