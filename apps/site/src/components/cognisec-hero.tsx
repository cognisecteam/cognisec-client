import { useState } from 'react';
import {
  ArrowRight,
  BrainCircuit,
  ChartNoAxesCombined,
  Check,
  Copy,
  Coins,
  Menu,
  X,
} from 'lucide-react';
import { SiAndroid, SiApple } from 'react-icons/si';
import './cognisec-hero.css';

const digitalAssetsRoute = 'https://app.cognisec.org/assets';
const appRoute = 'https://app.cognisec.org/';
const docsRoute = 'https://docs.cognisec.org';
const cognisContractAddress = '0xe4c8753f5e79751503d91f48aad8803e5980e317';
const basePath = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
const landingPath = (path: string) => `${basePath}${path.replace(/^\/+/, '')}`;
const navItems = [
  ['AI Models', `${docsRoute}/platform/ai-models`, 'ai-models'],
  ['DeFi', `${docsRoute}/platform/defi`, 'private-swap'],
  ['Tokenized Stocks', `${docsRoute}/platform/tokenized-stocks`, 'digital-assets'],
  ['Security', `${docsRoute}/platform/security`, 'security'],
  ['Documentation', `${docsRoute}/resources/documentation`, 'documentation'],
];
function BrandMark() {
  return <img className="cr-mark" src={`${import.meta.env.BASE_URL}cognisec-logo.webp`} alt="" aria-hidden="true" />;
}

export function CognisecHero() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [contractCopyState, setContractCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const closeMenu = () => setMenuOpen(false);
  const copyContractAddress = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(cognisContractAddress);
      } else {
        const field = document.createElement('textarea');
        field.value = cognisContractAddress;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand('copy');
        field.remove();
        if (!copied) throw new Error('Clipboard copy failed');
      }
      setContractCopyState('copied');
    } catch {
      setContractCopyState('error');
    }
    window.setTimeout(() => setContractCopyState('idle'), 1800);
  };

  return (
    <div className="cognisec-reference" id="top">
      <header className="cr-nav">
        <div className="cr-nav-inner">
          <a className="cr-brand" href="#top" aria-label="Cognisec home" data-testid="brand-home" onClick={closeMenu}>
            <BrandMark /><span>Cognisec</span>
          </a>
          <nav id="cognisec-nav" className={`cr-nav-links${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
            {navItems.map(([label, href, destination]) => (
              <a href={href} key={label} data-testid={`nav-${destination}`} onClick={closeMenu}>{label}</a>
            ))}
          </nav>
          <a className="cr-nav-cta" href={appRoute} data-testid="nav-launch-app" onClick={closeMenu}>Launch Cognisec <ArrowRight size={15} aria-hidden="true" /></a>
          <button className="cr-menu-toggle" type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-controls="cognisec-nav" aria-label={menuOpen ? 'Close menu' : 'Open menu'}>
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      <section className="cr-hero" aria-labelledby="hero-title" data-testid="hero">
        <div className="cr-hero-architecture" aria-hidden="true">
          <svg className="cr-architecture-desktop" viewBox="0 0 1440 520" preserveAspectRatio="none">
            <defs>
              <filter id="cr-soft-glow" x="-100%" y="-100%" width="300%" height="300%">
                <feGaussianBlur stdDeviation="3" />
              </filter>
            </defs>
            <g className="cr-architecture-fine">
              <path d="M0 26h132l74 74v83h122M0 152h72l112 112v101H0M0 390h118l88 88v42M65 0v112l84 87v240M0 66l240 240v214M275 0v94h82M0 322h159l51 51v147" />
              <path d="M1440 26h-132l-74 74v83h-122m328-31h-72l-112 112v101h184m0 25h-118l-88 88v42m53-460v112l-84 87v240m137-441L1070 306v214m95-520v94h-82m357 228h-159l-51 51v147" />
              <path d="M0 228h116m0 0v-67m0 67h85m1039-72h-112m0 0v-69m0 69h-85M0 454h142m1156-18h142M324 0v41h-53m845-41v41h53M0 110h45m1350 0h45" />
            </g>
            <g className="cr-architecture-grid">
              <path d="M14 0v520M38 0v520M238 0v520M313 0v520M1426 0v520M1402 0v520M1202 0v520M1127 0v520M0 105h360M0 278h300M0 464h380M1080 105h360M1140 278h300M1060 464h380" />
              <path d="M0 0 280 280M1440 0l-280 280M0 520l260-260m1180 260-260-260" />
            </g>
            <g className="cr-architecture-facets">
              <g>
                <path className="cr-facet-top" d="M46 72 66 61 225 142 205 153Z" />
                <path className="cr-facet-front" d="M66 61 205 153 205 298 66 206Z" />
                <path className="cr-facet-side" d="M205 153 225 142 225 287 205 298Z" />
                <path className="cr-facet-top" d="M0 252 128 317 146 306 18 241Z" />
                <path className="cr-facet-front" d="M0 252 128 317 128 442 0 377Z" />
                <path className="cr-facet-side" d="M128 317 146 306 146 431 128 442Z" />
                <path className="cr-facet-diagonal" d="M66 61 205 298M0 377 128 317" />
              </g>
              <g transform="translate(1440 0) scale(-1 1)">
                <path className="cr-facet-top" d="M46 72 66 61 225 142 205 153Z" />
                <path className="cr-facet-front" d="M66 61 205 153 205 298 66 206Z" />
                <path className="cr-facet-side" d="M205 153 225 142 225 287 205 298Z" />
                <path className="cr-facet-top" d="M0 252 128 317 146 306 18 241Z" />
                <path className="cr-facet-front" d="M0 252 128 317 128 442 0 377Z" />
                <path className="cr-facet-side" d="M128 317 146 306 146 431 128 442Z" />
                <path className="cr-facet-diagonal" d="M66 61 205 298M0 377 128 317" />
              </g>
            </g>
            <g className="cr-architecture-facet-lights">
              <path pathLength="1000" d="M66 61 205 298M1374 61 1235 298" />
              <path pathLength="1000" d="M0 377 128 317M1440 377 1312 317" />
            </g>
            <g className="cr-architecture-gold">
              <path d="M0 66h161v131l74 74v132l-117 117H0M1440 66h-161v131l-74 74v132l117 117h118" />
              <path d="M182 0v96h68m1008-96v96h-68M0 344h86l58 58v118m1210-176h-86l-58 58v118" />
            </g>
            <g className="cr-architecture-glow" filter="url(#cr-soft-glow)">
              <path d="M0 66h161v131l74 74v132l-117 117H0M1440 66h-161v131l-74 74v132l117 117h118" />
              <path d="M0 344h86l58 58v118m1210-176h-86l-58 58v118" />
            </g>
            <g className="cr-architecture-traces">
              <path d="M0 66h161v131l74 74v132l-117 117H0" />
              <path d="M1440 66h-161v131l-74 74v132l117 117h118" />
              <path d="M0 344h86l58 58v118m1210-176h-86l-58 58v118" />
            </g>
            <g className="cr-architecture-sweeps">
              <path pathLength="1000" d="M0 66h161v131l74 74v132l-117 117H0" />
              <path pathLength="1000" d="M1440 66h-161v131l-74 74v132l117 117h118" />
              <path pathLength="1000" d="M0 344h86l58 58v118m1210-176h-86l-58 58v118" />
            </g>
            <g className="cr-architecture-nodes">
              <circle cx="161" cy="66" r="3" /><circle cx="161" cy="197" r="3" />
              <circle cx="235" cy="271" r="3" /><circle cx="235" cy="403" r="3" />
              <circle cx="144" cy="461" r="3" /><circle cx="182" cy="96" r="2.5" />
              <circle cx="1279" cy="66" r="3" /><circle cx="1279" cy="197" r="3" />
              <circle cx="1205" cy="271" r="3" /><circle cx="1205" cy="403" r="3" />
              <circle cx="1296" cy="461" r="3" /><circle cx="1258" cy="96" r="2.5" />
              <circle cx="86" cy="344" r="2.5" /><circle cx="1354" cy="344" r="2.5" />
            </g>
          </svg>
          <svg className="cr-architecture-mobile" viewBox="0 0 390 780" preserveAspectRatio="none">
            <defs>
              <filter id="cr-soft-glow-mobile" x="-100%" y="-100%" width="300%" height="300%">
                <feGaussianBlur stdDeviation="3" />
              </filter>
            </defs>
            <g className="cr-architecture-fine">
              <path d="M0 0h45v92l42 42v126H0M0 298h55l57 57v165H0M12 780V598l80-80V390M0 172l116 116M0 470h82M32 0v108M8 0v780M22 0v780M108 0v218M0 240h116M0 640h72" />
              <path d="M390 0h-45v92l-42 42v126h87m0 38h-55l-57 57v165h112m-12 262V598l-80-80V390m92-218L274 288m116 182h-82M358 0v108m24-108v780m-14-780v780M282 0v218m108 22H274m116 400h-72" />
              <path d="M0 88h25m340 0h25M0 544h68m254 0h68M55 0v65h31m218-65v65h-31" />
            </g>
            <g className="cr-architecture-grid">
              <path d="M0 206h105M0 434h95M0 712h75M390 206H285m105 228h-95m95 278h-75M0 110l96 96m294-96-96 96M0 572l82-82m308 82-82-82" />
            </g>
            <g className="cr-architecture-facets">
              <g>
                <path className="cr-facet-top" d="M0 112 10 106 44 123 34 129Z" />
                <path className="cr-facet-front" d="M0 112 34 129 34 258 0 241Z" />
                <path className="cr-facet-side" d="M34 129 44 123 44 252 34 258Z" />
                <path className="cr-facet-top" d="M0 376 10 370 67 399 57 405Z" />
                <path className="cr-facet-front" d="M0 376 57 405 57 542 0 513Z" />
                <path className="cr-facet-side" d="M57 405 67 399 67 536 57 542Z" />
                <path className="cr-facet-diagonal" d="M0 241 34 129M0 513 57 405" />
              </g>
              <g transform="translate(390 0) scale(-1 1)">
                <path className="cr-facet-top" d="M0 112 10 106 44 123 34 129Z" />
                <path className="cr-facet-front" d="M0 112 34 129 34 258 0 241Z" />
                <path className="cr-facet-side" d="M34 129 44 123 44 252 34 258Z" />
                <path className="cr-facet-top" d="M0 376 10 370 67 399 57 405Z" />
                <path className="cr-facet-front" d="M0 376 57 405 57 542 0 513Z" />
                <path className="cr-facet-side" d="M57 405 67 399 67 536 57 542Z" />
                <path className="cr-facet-diagonal" d="M0 241 34 129M0 513 57 405" />
              </g>
            </g>
            <g className="cr-architecture-facet-lights">
              <path pathLength="1000" d="M0 241 34 129M390 241 356 129" />
              <path pathLength="1000" d="M0 513 57 405M390 513 333 405" />
            </g>
            <g className="cr-architecture-gold">
              <path d="M0 88h45v96l42 42v156L28 446H0m390-358h-45v96l-42 42v156l59 64h28M0 470h55l57 57v118M390 470h-55l-57 57v118" />
              <path d="M0 322h28v38M390 322h-28v38M22 0v58m346-58v58" />
            </g>
            <g className="cr-architecture-glow" filter="url(#cr-soft-glow-mobile)">
              <path d="M0 88h45v96l42 42v156L28 446H0m390-358h-45v96l-42 42v156l59 64h28" />
            </g>
            <g className="cr-architecture-traces">
              <path d="M0 88h45v96l42 42v156L28 446H0" />
              <path d="M390 88h-45v96l-42 42v156l59 64h28" />
            </g>
            <g className="cr-architecture-sweeps">
              <path pathLength="1000" d="M0 88h45v96l42 42v156L28 446H0" />
              <path pathLength="1000" d="M390 88h-45v96l-42 42v156l59 64h28" />
            </g>
            <g className="cr-architecture-nodes">
              <circle cx="45" cy="88" r="3" /><circle cx="45" cy="184" r="2.5" />
              <circle cx="87" cy="226" r="3" /><circle cx="87" cy="382" r="3" />
              <circle cx="28" cy="446" r="2.5" /><circle cx="345" cy="88" r="3" />
              <circle cx="345" cy="184" r="2.5" /><circle cx="303" cy="226" r="3" />
              <circle cx="303" cy="382" r="3" /><circle cx="362" cy="446" r="2.5" />
              <circle cx="55" cy="470" r="2.5" /><circle cx="335" cy="470" r="2.5" />
            </g>
          </svg>
        </div>
          <div className="cr-content">
            <h1 id="hero-title">
              <span className="cr-title-desktop">
                <span className="cr-title-line">Access Hundreds of AI Models</span>
                <span className="cr-title-line">Private and Secure <span className="cr-title-accent">Intelligence</span></span>
                <span className="cr-title-line">for AI, Finance, and Community.</span>
              </span>
              <span className="cr-title-mobile">
                <span className="cr-title-line">Access Hundreds of AI Models</span>
                <span className="cr-title-line">Private and Secure <span className="cr-title-accent">Intelligence</span></span>
                <span className="cr-title-line">for AI, Finance, and Community.</span>
              </span>
            </h1>
            <p className="cr-description">Turn crypto and tokenized stocks into AI credits to access hundreds of AI models. Manage your digital assets, explore tokenized markets, and connect with the Cognisec community through privacy-focused intelligence and secure digital finance.</p>
            <div className="cr-actions">
              <a className="cr-button cr-button-primary" href={appRoute} data-testid="hero-launch-dashboard">Launch dashboard <ArrowRight size={17} aria-hidden="true" /></a>
              <div className="cr-platform-actions" role="group" aria-label="Cognisec platforms">
                <a className="cr-button cr-button-secondary cr-platform-cta" href={landingPath('npm')} aria-label="npm SDK guide" data-testid="hero-npm-sdk">
                  <span className="cr-button-label-row"><span className="cr-npm-logo" aria-hidden="true">npm</span><span className="cr-button-copy">SDK</span></span>
                </a>
                <a className="cr-button cr-button-secondary cr-platform-cta" href={landingPath('android')} data-testid="hero-download-android">
                  <span className="cr-button-label-row"><SiAndroid className="cr-platform-icon" aria-hidden="true" /><span className="cr-button-copy">Android</span></span>
                </a>
                <span className="cr-button cr-button-secondary cr-button-soon cr-platform-cta" aria-disabled="true" aria-label="iOS app, coming soon" data-testid="hero-download-ios">
                  <span className="cr-button-label-row"><SiApple className="cr-platform-icon" aria-hidden="true" /><span className="cr-button-copy">iOS</span></span>
                  <span className="cr-button-status">Coming soon</span>
                </span>
              </div>
            </div>
            <div className="cr-capabilities" aria-label="Platform capabilities">
              <a href="#ai-models"><span><BrainCircuit size={17} /></span>Hundreds of AI Models</a>
              <i />
              <a href={digitalAssetsRoute}><span><Coins size={17} /></span>Crypto Assets</a>
              <i />
              <a href={digitalAssetsRoute}><span><ChartNoAxesCombined size={17} /></span>Tokenized Stocks</a>
            </div>
            <div className="cr-token-ca" aria-label="COGNIS token contract address">
              <span className="cr-token-ca-label">CA $COGNIS</span>
              <code>{cognisContractAddress}</code>
              <button type="button" onClick={copyContractAddress} aria-label="Copy COGNIS contract address" data-testid="hero-copy-cognis-ca">
                {contractCopyState === 'copied' ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                <span aria-live="polite">
                  {contractCopyState === 'copied' ? 'Copied' : contractCopyState === 'error' ? 'Copy failed' : 'Copy'}
                </span>
              </button>
            </div>
          </div>
      </section>
    </div>
  );
}
