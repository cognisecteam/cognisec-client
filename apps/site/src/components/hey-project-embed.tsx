import { useEffect, useRef } from 'react';

const embedScriptUrl = 'https://heyresearch.xyz/embed/hey-project.js';
const canonicalProjectUrl = 'https://heyresearch.xyz/project/cognisec';

export function HeyProjectEmbed() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let mounted = false;
    const mountWidget = () => {
      if (mounted || !host.isConnected) return;
      mounted = true;

      if (!document.querySelector('script[data-hey-project-embed]')) {
        const script = document.createElement('script');
        script.src = embedScriptUrl;
        script.async = true;
        script.dataset.heyProjectEmbed = 'true';
        document.head.appendChild(script);
      }

      const widget = document.createElement('hey-project');
      widget.setAttribute('project', 'cognisec');
      widget.setAttribute('variant', 'builder');
      widget.setAttribute('theme', 'auto');

      const fallback = document.createElement('a');
      fallback.href = canonicalProjectUrl;
      fallback.target = '_blank';
      fallback.rel = 'noopener noreferrer';
      fallback.textContent = 'Cognisec on HEY Research Lab';
      widget.appendChild(fallback);

      host.replaceChildren(widget);
    };

    if (!('IntersectionObserver' in window)) {
      mountWidget();
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        mountWidget();
        observer.disconnect();
      }
    }, { rootMargin: '180px' });

    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  return <div className="cx-hey-project-host" ref={hostRef} />;
}
