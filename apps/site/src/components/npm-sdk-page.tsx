import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Boxes,
  Check,
  Code2,
  ShieldCheck,
} from 'lucide-react';
import './npm-sdk-page.css';

const basePath = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;
const homePath = basePath;
const androidPath = `${basePath}android`;
const packageUrl = 'https://www.npmjs.com/package/@cognisec/sdk';
const docsUrl = 'https://docs.cognisec.org/developer/sdk';

const capabilities = [
  {
    index: '01',
    title: 'Discover models',
    text: 'Read the current model catalog and choose a model by its live capabilities.',
    Icon: Boxes,
  },
  {
    index: '02',
    title: 'Build AI workflows',
    text: 'Create conversations, send chat requests, and work with supported media uploads and generation.',
    Icon: Code2,
  },
  {
    index: '03',
    title: 'Read account data',
    text: 'Access supported Bunker information and public-feed data through Cognisec.',
    Icon: BookOpen,
  },
  {
    index: '04',
    title: 'Request with consent',
    text: 'Create a transaction request for the account owner to review and approve in Cognisec.',
    Icon: ShieldCheck,
  },
];

const steps = [
  {
    number: '01',
    title: 'Install the published package',
    description: 'Use Node.js 18 or newer, then add the official package to your project.',
  },
  {
    number: '02',
    title: 'Create a scoped API key',
    description: 'Generate a developer API key in Cognisec Settings → Developer API.',
  },
  {
    number: '03',
    title: 'Keep the key server-side',
    description: 'Load it from an environment variable in a trusted server process. Never ship it in browser code, a mobile bundle, or a public repository.',
  },
  {
    number: '04',
    title: 'Call the methods you need',
    description: 'Start with catalog reads, then add chat, media, account reads, or user-approved transaction requests.',
  },
];

export function NpmSdkPage() {
  return (
    <main className="sdk-page">
      <header className="sdk-header">
        <a className="sdk-brand" href={homePath} aria-label="Cognisec home" data-testid="sdk-home-link">
          <ArrowLeft aria-hidden="true" />
          <span>COGNISEC</span>
        </a>
        <nav className="sdk-header-links" aria-label="SDK resources">
          <a href={docsUrl} target="_blank" rel="noreferrer" data-testid="sdk-docs-nav">SDK docs <ArrowUpRight aria-hidden="true" /></a>
          <a className="sdk-header-app" href="https://app.cognisec.org/" data-testid="sdk-launch-app">Launch Cognisec <ArrowRight aria-hidden="true" /></a>
        </nav>
      </header>

      <section className="sdk-hero" aria-labelledby="sdk-title">
        <div className="sdk-hero-copy">
          <p className="sdk-eyebrow"><span /> DEVELOPER SDK <span className="sdk-eyebrow-rule" /> VERSION 0.1.0</p>
          <h1 id="sdk-title">Build with Cognisec.<br /><em>Keep control in view.</em></h1>
          <p className="sdk-lede">
            A JavaScript and TypeScript client for Cognisec’s AI and digital-finance APIs.
            Connect your server to live model capabilities, media workflows, account reads,
            and actions that remain under the account owner’s approval.
          </p>
          <div className="sdk-install">
            <div className="sdk-install-label"><span className="sdk-prompt">$</span> INSTALL FROM NPM</div>
            <code>npm install @cognisec/sdk</code>
            <a href={packageUrl} target="_blank" rel="noreferrer" aria-label="View Cognisec SDK on npm" data-testid="sdk-install-package">
              <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
          <div className="sdk-hero-actions">
            <a className="sdk-primary-link" href={packageUrl} target="_blank" rel="noreferrer" data-testid="sdk-npm-package-link">
              <span className="sdk-npm-mark" aria-hidden="true">npm</span> View package on npm <ArrowUpRight aria-hidden="true" />
            </a>
            <a className="sdk-text-link" href={docsUrl} target="_blank" rel="noreferrer" data-testid="sdk-reference-link">
              Read the SDK guide <ArrowRight aria-hidden="true" />
            </a>
          </div>
        </div>
        <aside className="sdk-hero-aside" aria-label="Package details" data-testid="sdk-package-details">
          <div className="sdk-aside-top"><span>PACKAGE / PUBLIC</span><span className="sdk-live-dot" /></div>
          <div className="sdk-aside-package"><span className="sdk-npm-mark" aria-hidden="true">npm</span><span>@cognisec/sdk</span></div>
          <div className="sdk-aside-divider" />
          <dl>
            <div><dt>Release</dt><dd>0.1.0</dd></div>
            <div><dt>Runtime</dt><dd>Node.js 18+</dd></div>
            <div><dt>Client</dt><dd>JavaScript + TypeScript</dd></div>
            <div><dt>Default API</dt><dd>app.cognisec.org/api/v1</dd></div>
          </dl>
          <p className="sdk-aside-foot"><Check aria-hidden="true" /> Published package</p>
        </aside>
        <div className="sdk-coordinate" aria-hidden="true">COGNISEC / SDK / 001</div>
      </section>

      <section className="sdk-capabilities" aria-labelledby="sdk-capabilities-title">
        <div className="sdk-section-head">
          <p className="sdk-eyebrow">WHAT THE CLIENT OPENS</p>
          <h2 id="sdk-capabilities-title">One client.<br /><em>Clear boundaries.</em></h2>
          <p>Use the SDK to communicate with Cognisec services. Capabilities and availability remain subject to the live catalog and service readiness.</p>
        </div>
        <div className="sdk-capability-list">
          {capabilities.map(({ index, title, text, Icon }) => (
            <article className="sdk-capability" key={index} data-testid={`sdk-capability-${index}`}>
              <span className="sdk-capability-index">{index}</span>
              <span className="sdk-capability-icon"><Icon aria-hidden="true" /></span>
              <div><h3>{title}</h3><p>{text}</p></div>
              <ArrowRight className="sdk-capability-arrow" aria-hidden="true" />
            </article>
          ))}
        </div>
      </section>

      <section className="sdk-guide" aria-labelledby="sdk-guide-title">
        <div className="sdk-guide-heading">
          <p className="sdk-eyebrow">A PRACTICAL WALKTHROUGH</p>
          <h2 id="sdk-guide-title">From install<br />to first request.</h2>
          <p>Review the integration flow, then follow the steps below to configure your own server-side client.</p>
          <a href={docsUrl} target="_blank" rel="noreferrer" data-testid="sdk-full-docs-link">Open full SDK documentation <ArrowUpRight aria-hidden="true" /></a>
        </div>
        <div className="sdk-video-frame sdk-guide-code" aria-label="SDK installation example">
          <pre><code>{`npm install @cognisec/sdk

import { CognisecClient } from "@cognisec/sdk";

const client = new CognisecClient({
  apiKey: process.env.COGNISEC_API_KEY,
});`}</code></pre>
        </div>
      </section>

      <section className="sdk-steps" aria-labelledby="sdk-steps-title">
        <div className="sdk-steps-title">
          <p className="sdk-eyebrow">INTEGRATION PATH</p>
          <h2 id="sdk-steps-title">Start with the<br /><em>safe defaults.</em></h2>
        </div>
        <ol className="sdk-step-list">
          {steps.map(({ number, title, description }) => (
            <li key={number} data-testid={`sdk-step-${number}`}>
              <span className="sdk-step-number">{number}</span>
              <div><h3>{title}</h3><p>{description}</p></div>
            </li>
          ))}
        </ol>
        <div className="sdk-code-panel">
          <div className="sdk-code-head"><span>server.js</span><span>ES MODULE</span></div>
          <pre><code><span className="sdk-code-muted">import</span> {'{ CognisecClient }'} <span className="sdk-code-muted">from</span> <span className="sdk-code-string">'@cognisec/sdk'</span>;{'\n\n'}<span className="sdk-code-muted">const</span> cognisec = <span className="sdk-code-muted">new</span> CognisecClient({'{'}{'\n'}  apiKey: process.env.COGNISEC_API_KEY,{'\n'}{'}'});{'\n\n'}<span className="sdk-code-muted">const</span> models = <span className="sdk-code-muted">await</span> cognisec.listModels();</code></pre>
          <p><ShieldCheck aria-hidden="true" /> Read the API key from the server environment. Do not expose it to client-side code.</p>
        </div>
      </section>

      <section className="sdk-boundary" aria-labelledby="sdk-boundary-title">
        <div className="sdk-boundary-icon"><ShieldCheck aria-hidden="true" /></div>
        <div>
          <p className="sdk-eyebrow">IMPORTANT BY DESIGN</p>
          <h2 id="sdk-boundary-title">Requests are not approvals.</h2>
          <p><code>requestTransaction()</code> creates a swap or withdrawal request for the account owner to review and approve in Cognisec. The SDK cannot execute swaps or withdrawals directly, and an API key cannot authorize asset movement.</p>
        </div>
      </section>

      <section className="sdk-bottom-cta" aria-label="SDK resources">
        <div><p className="sdk-eyebrow">READY WHEN YOU ARE</p><h2>Build your first integration.</h2></div>
        <div className="sdk-bottom-links">
          <a className="sdk-primary-link" href={packageUrl} target="_blank" rel="noreferrer" data-testid="sdk-bottom-npm-link"><span className="sdk-npm-mark" aria-hidden="true">npm</span> Get the package <ArrowUpRight aria-hidden="true" /></a>
          <a className="sdk-text-link" href={docsUrl} target="_blank" rel="noreferrer" data-testid="sdk-bottom-docs-link">Read SDK docs <ArrowRight aria-hidden="true" /></a>
          <a className="sdk-text-link" href={androidPath} data-testid="sdk-android-link">Explore Android <ArrowRight aria-hidden="true" /></a>
        </div>
      </section>

      <footer className="sdk-footer">
        <a href={homePath} data-testid="sdk-footer-home">Cognisec</a>
        <span>Private and Secure Intelligence.</span>
        <a href={packageUrl} target="_blank" rel="noreferrer" data-testid="sdk-footer-npm">npm package <ArrowUpRight aria-hidden="true" /></a>
      </footer>
    </main>
  );
}
