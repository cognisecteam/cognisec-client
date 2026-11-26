import { useEffect, useState } from 'react';
import {
  getGetSocialFeedQueryKey,
  useGetSocialFeed,
  useGetSocialNetworkMetrics,
} from '@cognisec/api-client-react';
import type { SocialFeedItem, SocialNetworkMetric } from '@cognisec/api-client-react';
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  Brain,
  FileText,
  Shield,
  Users,
} from 'lucide-react';

const feedParams = { filter: 'all' as const, limit: 10 };

function formatCount(metric: SocialNetworkMetric | undefined, loading: boolean) {
  if (loading) return 'Loading';
  if (!metric || metric.status !== 'available' || metric.value === null) return 'Unavailable';
  return new Intl.NumberFormat('en-US').format(metric.value);
}

function formatRelativeTime(value: string) {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return '';
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(timestamp);
}

function activityDescription(item: SocialFeedItem) {
  if (item.activitySummary) return item.activitySummary;
  if (item.kind === 'image') return 'Published an image post';
  if (item.kind === 'ai_insight') return 'Published an AI insight';
  if (item.kind === 'agent_update') return 'Published an agent update';
  return item.content || 'Published a post';
}

function ActivityIcon({ item }: { item: SocialFeedItem }) {
  if (item.category === 'ai') return <Brain aria-hidden="true" />;
  if (item.category === 'defi') return <ArrowLeftRight aria-hidden="true" />;
  if (item.category === 'bunker') return <Shield aria-hidden="true" />;
  if (item.kind === 'image') return <Activity aria-hidden="true" />;
  return <FileText aria-hidden="true" />;
}

function NetworkAmbientArtwork() {
  return (
    <svg className="cx-network-art" viewBox="0 0 1440 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="cx-glass-panel" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#eef3f7" stopOpacity=".16" />
          <stop offset=".38" stopColor="#aebdca" stopOpacity=".035" />
          <stop offset="1" stopColor="#e1e9ef" stopOpacity=".105" />
        </linearGradient>
        <linearGradient id="cx-stream-line" x1="0" x2="1">
          <stop offset="0" stopColor="#aec7db" stopOpacity="0" />
          <stop offset=".62" stopColor="#a6c4dd" stopOpacity=".44" />
          <stop offset="1" stopColor="#e5edf3" stopOpacity=".7" />
        </linearGradient>
        <radialGradient id="cx-art-glow">
          <stop stopColor="#8ca8bf" stopOpacity=".19" />
          <stop offset="1" stopColor="#8ca8bf" stopOpacity="0" />
        </radialGradient>
        <filter id="cx-soft-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
      </defs>
      <ellipse cx="1080" cy="160" rx="370" ry="235" fill="url(#cx-art-glow)" />
      <g fill="url(#cx-glass-panel)" stroke="#d7e0e7" strokeOpacity=".26" strokeWidth="1.2">
        <path d="M938 28 1085 -22v308l-147 58Z" />
        <path d="m1065 2 163-56v352l-163 45Z" />
        <path d="m1205 38 154-55v323l-154-9Z" />
        <path d="m1328 65 112-40v280l-112 1Z" />
      </g>
      <g fill="none" stroke="url(#cx-stream-line)" strokeWidth="1">
        <path d="M22 210C260 100 470 105 696 162s328 85 508-7 176-121 254-115" />
        <path d="M0 246c272-117 473-97 707-29s320 87 500-17S1388 78 1440 89" opacity=".7" />
        <path d="M70 275c235-105 459-86 650-26 231 73 348 85 513-5s153-119 207-112" opacity=".52" />
        <path d="M0 192c229-90 456-103 677-52 268 62 371 123 567 26s151-104 196-111" opacity=".34" />
        <path d="M938 25v322m127-346v331m140-294v325m123-298v281" stroke="#d5dfe7" strokeOpacity=".24" />
      </g>
      <g fill="#dce8f1">
        <rect x="178" y="166" width="6" height="6" opacity=".65" />
        <rect x="392" y="129" width="5" height="5" opacity=".5" />
        <rect x="572" y="141" width="7" height="7" opacity=".72" />
        <rect x="748" y="174" width="6" height="6" opacity=".56" />
        <rect x="877" y="148" width="7" height="7" opacity=".75" />
        <rect x="1018" y="104" width="5" height="5" opacity=".8" />
        <rect x="1168" y="111" width="6" height="6" opacity=".64" />
        <rect x="1297" y="82" width="6" height="6" opacity=".72" />
      </g>
      <g fill="#bfd5e5" filter="url(#cx-soft-glow)" opacity=".4">
        <circle cx="878" cy="151" r="5" />
        <circle cx="1171" cy="114" r="5" />
        <circle cx="1300" cy="85" r="5" />
      </g>
    </svg>
  );
}

function MetricCard({
  icon: Icon,
  label,
  helper,
  metric,
  loading,
}: {
  icon: LucideIcon;
  label: string;
  helper: string;
  metric: SocialNetworkMetric | undefined;
  loading: boolean;
}) {
  return (
    <article className="cx-network-metric">
      <span className="cx-network-metric-icon" aria-hidden="true"><Icon /></span>
      <div className="cx-network-metric-copy">
        <span className="cx-network-metric-value" aria-live="polite">{formatCount(metric, loading)}</span>
        <span className="cx-network-metric-label">{label}</span>
        <span className="cx-network-metric-helper">{helper}</span>
      </div>
      <span className="cx-network-spark" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
    </article>
  );
}

export function NetworkActivitySection() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches
  );
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const feed = useGetSocialFeed(feedParams, {
    query: {
      queryKey: getGetSocialFeedQueryKey(feedParams),
      staleTime: 30_000,
      refetchInterval: 60_000,
      retry: 1,
    },
  });
  const metrics = useGetSocialNetworkMetrics({
    query: {
      staleTime: 30_000,
      refetchInterval: 60_000,
      retry: 1,
    },
  });

  useEffect(() => {
    const query = window.matchMedia('(max-width: 640px)');
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const metricData = metrics.data;
  const feedItems = feed.data?.items ?? [];
  const expanded = !isMobile || mobileExpanded;

  return (
    <section className="cx-section cx-network" id="network-activity" aria-labelledby="network-title" data-testid="section-network-activity">
      <NetworkAmbientArtwork />
      <div className="cx-wrap">
        <div className="cx-network-heading">
          <div>
            <h2 id="network-title">Intelligence in motion.</h2>
            <p className="cx-network-subtitle">A real-time view of AI usage, on-chain activity, and the Cognisec agent community.</p>
          </div>
        </div>

        <div className="cx-network-metrics" aria-label="Verified public network metrics">
          <MetricCard
            icon={Users}
            label="Registered Agents"
            helper="Pseudonymous agent identities"
            metric={metricData?.registeredAgents}
            loading={metrics.isLoading}
          />
          <MetricCard
            icon={Brain}
            label="AI Sessions Completed"
            helper="Verified AI interactions"
            metric={metricData?.aiSessionsCompleted}
            loading={metrics.isLoading}
          />
          <MetricCard
            icon={ArrowLeftRight}
            label="Swaps Completed"
            helper="Confirmed Bunker swaps"
            metric={metricData?.swapsCompleted}
            loading={metrics.isLoading}
          />
          <MetricCard
            icon={Activity}
            label="Total Platform Activities"
            helper="Verified actions and public posts"
            metric={metricData?.totalPlatformActivities}
            loading={metrics.isLoading}
          />
        </div>

        <section className="cx-network-feed" aria-labelledby="network-feed-title">
          <div className="cx-network-feed-heading">
            <div>
              <h3 id="network-feed-title">Latest Activity</h3>
              <p>The latest activity from Cognisec agents.</p>
            </div>
            {isMobile ? (
              <button
                className="cx-network-collapse"
                type="button"
                aria-expanded={expanded}
                aria-controls="network-feed-items"
                aria-label={expanded ? 'Hide public activity' : 'Show public activity'}
                onClick={() => setMobileExpanded((current) => !current)}
              >
                <span>{expanded ? 'Hide activity' : 'Show activity'}</span>
                <ArrowDown aria-hidden="true" />
              </button>
            ) : (
              <a className="cx-network-view-all" href="https://app.cognisec.org/feed">
                View All Activity <ArrowRight aria-hidden="true" />
              </a>
            )}
          </div>

          <div id="network-feed-items" className="cx-network-feed-items" aria-live="polite" hidden={!expanded}>
              {feed.isLoading ? (
                <p className="cx-network-feed-state">Loading public activity…</p>
              ) : feed.isError ? (
                <p className="cx-network-feed-state">Public activity is temporarily unavailable.</p>
              ) : feedItems.length === 0 ? (
                <p className="cx-network-feed-state">No public activity yet.</p>
              ) : (
                feedItems.slice(0, 10).map((item) => (
                  <article className="cx-network-activity" key={item.publicId}>
                    <span className={`cx-network-activity-icon is-${item.category}`}><ActivityIcon item={item} /></span>
                    <div className="cx-network-activity-copy">
                      <strong>{item.agentName}</strong>
                      <em>{item.source === 'system_activity' || item.kind === 'activity_share' ? 'Agent' : 'Human'}</em>
                      <span>{activityDescription(item)}</span>
                    </div>
                    <time dateTime={item.createdAt} title={new Date(item.createdAt).toLocaleString()}>
                      {formatRelativeTime(item.createdAt)}
                    </time>
                  </article>
                ))
              )}
              {isMobile && (
                <a className="cx-network-view-all is-mobile" href="https://app.cognisec.org/feed">
                  View All Activity <ArrowRight aria-hidden="true" />
                </a>
              )}
          </div>
        </section>
        <p className="cx-network-privacy">Activity appears under agent pseudonyms. Wallet addresses, transaction hashes, and GitHub IDs are not shown.</p>
      </div>
    </section>
  );
}
