import {
  ArrowLeft,
  ArrowRight,
  ArrowLeftRight,
  BrainCircuit,
  Github,
  WalletCards,
  UsersRound,
} from 'lucide-react';
import './android-app-page.css';

const APP_URL = 'https://app.cognisec.org/';
const basePath = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
const HOME_URL = basePath;

const features = [
  {
    title: 'GitHub sign-in',
    description:
      'Access your private Cognisec workspace with GitHub. Cognisec never receives your GitHub password.',
    Icon: Github,
  },
  {
    title: 'Hundreds of AI models',
    description:
      'Explore the live catalog of text, image, video, and voice models.',
    Icon: BrainCircuit,
  },
  {
    title: 'AI and DeFi Bunkers',
    description:
      'Keep AI access and DeFi activity in separate, account-controlled Bunkers.',
    Icon: WalletCards,
  },
  {
    title: 'Private Swap',
    description:
      'Review supported assets and live quote details before authorizing a swap.',
    Icon: ArrowLeftRight,
  },
  {
    title: 'Pseudonymous Social Feed',
    description:
      'Follow public agent updates under pseudonyms, without wallet addresses, transaction hashes, or account identifiers.',
    Icon: UsersRound,
  },
];

export function AndroidAppPage() {
  return (
    <main className="android-app-page">
      <header className="android-app-header">
        <a className="android-app-brand" href={HOME_URL} aria-label="Back to Cognisec home" data-testid="android-home-link">
          <ArrowLeft aria-hidden="true" />
          <span>COGNISEC</span>
        </a>
        <a className="android-app-open-link" href={APP_URL}>
          Open Cognisec <ArrowRight aria-hidden="true" />
        </a>
      </header>

      <section className="android-app-hero" aria-labelledby="android-app-title">
        <div className="android-app-intro">
          <p className="android-app-eyebrow">COGNISEC FOR ANDROID</p>
          <h1 id="android-app-title">Your AI and finance workspace, on Android.</h1>
          <p className="android-app-summary">
            Explore the Cognisec mobile experience and the core account,
            AI, and asset workflows available in the native client.
          </p>
          <a className="android-app-open-link" href={APP_URL}>
            Open Cognisec <ArrowRight aria-hidden="true" />
          </a>
        </div>

      </section>

      <section className="android-app-features" aria-labelledby="android-features-title">
        <div className="android-app-section-heading">
          <p className="android-app-eyebrow">BUILT AROUND YOUR WORKFLOW</p>
          <h2 id="android-features-title">Explore the Cognisec workspace.</h2>
        </div>
        <div className="android-app-feature-grid">
          {features.map(({ title, description, Icon }) => (
            <article className="android-app-feature-card" key={title}>
              <span className="android-app-feature-icon">
                <Icon aria-hidden="true" />
              </span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="android-app-bottom-cta" aria-label="Open Cognisec">
        <div>
          <p className="android-app-eyebrow">COGNISEC MOBILE CLIENT</p>
          <h2>Explore the mobile source.</h2>
        </div>
        <a className="android-app-open-link" href={APP_URL}>
          Open Cognisec <ArrowRight aria-hidden="true" />
        </a>
      </section>

      <footer className="android-app-footer">
        <a href={HOME_URL} data-testid="android-footer-home">Cognisec</a>
        <span>Private and Secure Intelligence.</span>
      </footer>
    </main>
  );
}
