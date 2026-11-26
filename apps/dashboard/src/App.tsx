import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { PublicHomeArt } from '@/components/public-home-art';
import modeChatArt from './assets/mode-chat.webp';
import modeImageArt from './assets/mode-image.webp';
import modeVideoArt from './assets/mode-video.webp';
import modeVoiceArt from './assets/mode-voice.webp';
import {
  Activity, ArrowDownUp, ArrowLeft, ArrowRight, AudioLines, Bot, Check, ChevronRight, Copy, Database, ExternalLink, FileLock2, Focus, Github, ImagePlus, KeyRound,
  LoaderCircle, LockKeyhole, LogOut, MessageSquare, Mic, Moon, MoreHorizontal,
  PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, Plus, Search,
  Send, Settings, Shield, ShieldCheck, Sparkles, Sun, UserRound, Video, Volume2, WalletCards, X,
} from 'lucide-react';
import {
  completeAiMediaUpload, createAiMediaUpload, generateAiImage, generateAiSpeech, generateAiVideo,
  getAiMediaJob, getGetAiBillingStatusQueryKey, getGetAiMediaAssetUrl, getGetAiMediaCatalogQueryKey,
  getGetDefiBunkerQueryKey,
  getGetAuthAccountQueryKey, getGetBunkerSetupQueryKey, getGetCapabilitiesQueryKey, getGetConversationQueryKey,
  getListAiModelsQueryKey, getListConversationMessagesQueryKey,
  getListConversationsQueryKey, useCreateBunkerSetup, useCreateConversation, useDeleteConversation,
  useDisableAiBilling, useEnableAiBilling, useGetAiBillingStatus, useGetAiMediaCatalog, useGetSocialProfile, getGetSocialProfileQueryKey, useRetryAiBillingSettlement,
  useGetAuthAccount, useGetBunkerSetup, useGetCapabilities, useGetConversation, useGetDefiBunker, useListAiModels,
  useListConversationMessages, useListConversations, useRenameConversation,
  useSendChatMessage,
} from '@cognisec/api-client-react';
import type { DefiBunkerAsset } from '@cognisec/api-client-react';
import {
  attachmentModelConfirmationKey,
  getFirstRunStep,
  hasConfirmedAttachmentModel,
  requiredChatInputCapabilities,
  supportsChatInputCapabilities,
} from '@cognisec/flows';
import { Link, Redirect, Route, Router as WouterRouter, Switch, useLocation } from 'wouter';
import NotFound from '@/pages/not-found';
import { AgentSetupPage, PublicSocialPostPage, SocialFeedPage, SocialSettingsPanel } from '@/pages/social';
import { DefiAssetsPage, DefiSwapPage } from '@/pages/defi';
import { BunkerDepositAction } from '@/components/BunkerDepositAction';
import { DeveloperApiSettings } from '@/components/developer-api-settings';

const queryClient = new QueryClient();
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const cognisecLogoUrl = `${basePath}/cognisec-logo.webp`;
const pendingChatStorageKey = 'cognisec-pending-chat-request';
const pendingMediaStorageKey = 'cognisec-pending-media-request';
type PendingChatRequest = {
  conversationId: string;
  contentHash: string;
  modelId: string;
  requestId: string;
  userId: string;
};
type ChatMediaAsset = {
  id: string;
  kind: 'image' | 'video' | 'audio';
  fileName: string;
  contentType: string;
  sizeBytes: number;
  durationSeconds: number | null;
  createdAt: string;
};
type ChatMode = 'chat' | 'image' | 'video' | 'speech';
type OptimisticChatTurn = {
  id: string;
  conversationId: string | null;
  content: string;
  media: ChatMediaAsset[];
  modelId: string;
  modelName: string;
  createdAt: string;
  status: 'responding' | 'failed';
  error?: string;
};
type ChatMediaKind = ChatMediaAsset['kind'];
function attachmentInputLabel(assets: ChatMediaAsset[]): string {
  return [...new Set(assets.map((asset) => asset.kind))]
    .map((kind) => kind === 'audio' ? 'voice' : kind)
    .join(' + ');
}
const chatModeCards: { mode: ChatMode; title: string; description: string }[] = [
  { mode: 'chat', title: 'Chat', description: 'Research, code, explore.' },
  { mode: 'image', title: 'Create image', description: 'Make original visuals.' },
  { mode: 'video', title: 'Create video', description: 'Turn prompts into motion.' },
  { mode: 'speech', title: 'Create voice', description: 'Create natural spoken audio.' },
];
const chatModeArtwork: Record<ChatMode, string> = {
  chat: modeChatArt,
  image: modeImageArt,
  video: modeVideoArt,
  speech: modeVoiceArt,
};

function ChatModeArtwork({ mode }: { mode: ChatMode }) {
  return <img className="chat-mode-card-art" src={chatModeArtwork[mode]} alt="" aria-hidden="true" draggable={false} />;
}

async function hashChatContent(content: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(content));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function chatFailureMessage(error: unknown): string {
  const status = error && typeof error === 'object' && 'status' in error
    ? Number((error as { status?: unknown }).status)
    : 0;
  if (status === 402) return 'Your available AI credit is insufficient. Check your AI Bunker balance and try again.';
  const rawMessage = error instanceof Error ? error.message.trim() : '';
  if (!rawMessage || /<!doctype|<\s*html\b/i.test(rawMessage) || status >= 500) {
    return 'Cognisec Intelligence is temporarily unavailable. Your message is still here. Retry or edit it.';
  }
  return rawMessage;
}

function formatUtcTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(date)} UTC`;
}

function isPendingChatRequest(value: unknown): value is PendingChatRequest {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return ['conversationId', 'contentHash', 'modelId', 'requestId', 'userId']
    .every((key) => typeof candidate[key] === 'string');
}

function clearPendingChatStorage(): void {
  try {
    sessionStorage.removeItem(pendingChatStorageKey);
  } catch {
    // Storage may be disabled; in-memory idempotency still applies.
  }
}

async function signOutFromCognisec(qc: QueryClient): Promise<void> {
  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
  } catch {
    // Clear local account data even if the session endpoint is temporarily unavailable.
  }
  qc.clear();
  window.location.assign(basePath ? `${basePath}/` : '/');
}

function hasValidUsdPricing(model: {
  pricingCurrency: string | null;
  promptPricePerMillion: number | null;
  completionPricePerMillion: number | null;
}): boolean {
  return model.pricingCurrency === 'USD'
    && typeof model.promptPricePerMillion === 'number'
    && Number.isFinite(model.promptPricePerMillion)
    && model.promptPricePerMillion >= 0
    && typeof model.completionPricePerMillion === 'number'
    && Number.isFinite(model.completionPricePerMillion)
    && model.completionPricePerMillion >= 0;
}

type NavItem = { label: string; href: string; icon: typeof MessageSquare };
const primaryNav: NavItem[] = [
  { label: 'AI Chat', href: '/chat', icon: MessageSquare },
  { label: 'AI Models', href: '/models', icon: Bot },
  { label: 'Dual Bunkers', href: '/bunker', icon: WalletCards },
  { label: 'Private Swap', href: '/swap', icon: ArrowDownUp },
  { label: 'Digital Assets', href: '/assets', icon: Database },
  { label: 'Activity', href: '/activity', icon: Activity },
];
const systemNav: NavItem[] = [
  { label: 'Agent Feed', href: '/feed', icon: Activity },
  { label: 'Security', href: '/security', icon: ShieldCheck },
  { label: 'Settings', href: '/settings', icon: Settings },
];
const mobilePrimaryNav: NavItem[] = [
  { label: 'Feed', href: '/feed', icon: Activity },
  { label: 'Chat', href: '/chat', icon: MessageSquare },
  { label: 'Swap', href: '/swap', icon: ArrowDownUp },
  { label: 'Assets', href: '/assets', icon: Database },
];
const mobileMoreNav: NavItem[] = [
  { label: 'Bunkers', href: '/bunker', icon: WalletCards },
  { label: 'Models', href: '/models', icon: Bot },
  { label: 'Activity', href: '/activity', icon: Activity },
  { label: 'Security', href: '/security', icon: ShieldCheck },
  { label: 'Settings', href: '/settings', icon: Settings },
];
const routeLabels: Record<string, string> = {
  '/chat': 'AI Chat', '/models': 'AI Models', '/bunker': 'Dual Bunkers',
  '/swap': 'Private Swap', '/assets': 'Digital Assets', '/activity': 'Activity',
  '/security': 'Security', '/settings': 'Settings', '/feed': 'Agent Feed',
};
const routeMetadata: Record<string, { title: string; description: string }> = {
  '/chat': { title: 'Private AI Chat | Cognisec', description: 'Use a private workspace for AI conversations with models currently available to your Cognisec account.' },
  '/models': { title: 'AI Models | Cognisec', description: 'Browse available AI models, capabilities, context windows, and pricing.' },
  '/bunker': { title: 'Bunkers | Cognisec', description: 'Manage your personal Cognisec Bunkers and supported onchain operations.' },
  '/swap': { title: 'Private Swap | Cognisec', description: 'Review a live quote and authorize supported swaps from your personal Bunker.' },
  '/assets': { title: 'Digital Assets | Cognisec', description: 'Review supported digital assets and live balances in your Bunker.' },
  '/activity': { title: 'Account Activity | Cognisec', description: 'View activity and transaction states returned by configured services. Cognisec does not simulate receipts.' },
  '/security': { title: 'Security | Cognisec', description: 'Review account security and service-verification status for your Cognisec workspace.' },
  '/settings': { title: 'Settings | Cognisec', description: 'Manage your Cognisec account and workspace preferences.' },
  '/feed': { title: 'Agent Feed | Cognisec', description: 'Review privacy-filtered agent activity shared by Cognisec account holders.' },
};

function IconButton({ label, onClick, children, className = '', disabled = false }: { label: string; onClick: () => void; children: ReactNode; className?: string; disabled?: boolean }) {
  return <button type="button" aria-label={label} title={label} data-testid={`button-${label.toLowerCase().replaceAll(' ', '-')}`} className={`icon-button ${className}`} onClick={onClick} disabled={disabled}>{children}</button>;
}

function Brand({ small = false }: { small?: boolean }) {
  return <a className="sidebar-brand" href="https://cognisec.org" aria-label="Cognisec landing page"><span className="brand-mark" aria-hidden="true"><img src={cognisecLogoUrl} alt="" /></span>{!small && <span className="sidebar-word">COGNISEC</span>}</a>;
}

function LoadingRows() {
  return <div aria-label="Loading data" data-testid="status-loading"><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div>;
}

function Workspace({ preview = false, previewPath }: { preview?: boolean; previewPath?: string } = {}) {
  const [location, setLocation] = useLocation();
  const qc = useQueryClient();
  const authAccountQuery = useGetAuthAccount({
    query: { enabled: !preview, queryKey: getGetAuthAccountQueryKey(), retry: false },
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (preview) return 'dark';
    const saved = localStorage.getItem('cognisec-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return 'dark';
  });
  const [leftOpen, setLeftOpen] = useState(() => preview || localStorage.getItem('cognisec-left') !== 'false');
  const [rightOpen, setRightOpen] = useState(() => preview || localStorage.getItem('cognisec-right') !== 'false');
  const [focusMode, setFocusMode] = useState(false);
  const [mobileMore, setMobileMore] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(() => preview ? null : localStorage.getItem('cognisec-current-conversation'));
  const [selectedModel, setSelectedModel] = useState('');
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [modelSearch, setModelSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState('');
  const [actionError, setActionError] = useState('');
  const [pendingMedia, setPendingMedia] = useState<ChatMediaAsset[]>([]);
  const [optimisticTurn, setOptimisticTurn] = useState<OptimisticChatTurn | null>(null);
  const [confirmedAttachmentModelKey, setConfirmedAttachmentModelKey] = useState('');
  const [mediaSelectionIntent, setMediaSelectionIntent] = useState<{ kind: ChatMediaKind } | null>(null);
  const [mediaUploadReadyKind, setMediaUploadReadyKind] = useState<ChatMediaKind | null>(null);
  const [chatMode, setChatMode] = useState<ChatMode>('chat');
  const chatModeRef = useRef<ChatMode>('chat');
  const [modePickerOpen, setModePickerOpen] = useState(false);
  const [mediaModelId, setMediaModelId] = useState('');
  const [mediaOptionKey, setMediaOptionKey] = useState('');
  const [speechModelId, setSpeechModelId] = useState('');
  const [speechVoiceId, setSpeechVoiceId] = useState('');
  const [mediaBusy, setMediaBusy] = useState(false);
  const [mediaUploading, setMediaUploading] = useState(false);
  const pendingChatRequest = useRef<PendingChatRequest | null>(null);
  const pendingMediaRequest = useRef<{ fingerprint: string; requestId: string } | null>(null);

  const capsQuery = useGetCapabilities({ query: { queryKey: getGetCapabilitiesQueryKey() } });
  const modelsQuery = useListAiModels({ query: { queryKey: getListAiModelsQueryKey() } });
  const mediaCatalogQuery = useGetAiMediaCatalog({
    query: { enabled: !preview, queryKey: getGetAiMediaCatalogQueryKey(), staleTime: 60_000, retry: false },
  });
  const bunkerSetupQuery = useGetBunkerSetup({
    query: { enabled: !preview, queryKey: getGetBunkerSetupQueryKey(), staleTime: 15_000, retry: false },
  });
  const aiBillingQuery = useGetAiBillingStatus({
    query: { enabled: !preview, queryKey: getGetAiBillingStatusQueryKey(), staleTime: 10_000, retry: false },
  });
  const conversationsQuery = useListConversations(undefined, { query: { enabled: !preview, queryKey: getListConversationsQueryKey() } });
  const conversationQuery = useGetConversation(conversationId ?? '', {
    query: { enabled: !preview && !!conversationId, queryKey: getGetConversationQueryKey(conversationId ?? '') },
  });
  const messagesQuery = useListConversationMessages(conversationId ?? '', {
    query: { enabled: !preview && !!conversationId, queryKey: getListConversationMessagesQueryKey(conversationId ?? '') },
  });
  const createConversation = useCreateConversation();
  const renameConversation = useRenameConversation();
  const deleteConversation = useDeleteConversation();
  const sendChatMessage = useSendChatMessage();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.classList.toggle('light', theme === 'light');
    if (!preview) localStorage.setItem('cognisec-theme', theme);
  }, [theme, preview]);
  useEffect(() => { if (!preview) localStorage.setItem('cognisec-left', String(leftOpen)); }, [leftOpen, preview]);
  useEffect(() => { if (!preview) localStorage.setItem('cognisec-right', String(rightOpen)); }, [rightOpen, preview]);
  useEffect(() => {
    if (preview) return;
    if (conversationId) localStorage.setItem('cognisec-current-conversation', conversationId);
    else localStorage.removeItem('cognisec-current-conversation');
  }, [conversationId, preview]);
  useEffect(() => {
    const currentUserId = authAccountQuery.data?.githubUserId;
    if (preview || !currentUserId) return;
    try {
      const stored = sessionStorage.getItem(pendingChatStorageKey);
      if (!stored) return;
      const parsed: unknown = JSON.parse(stored);
      if (!isPendingChatRequest(parsed) || parsed.userId !== currentUserId) {
        clearPendingChatStorage();
        return;
      }
      pendingChatRequest.current = parsed;
      setConversationId(parsed.conversationId);
      localStorage.setItem('cognisec-current-conversation', parsed.conversationId);
    } catch {
      clearPendingChatStorage();
    }
  }, [authAccountQuery.data?.githubUserId, preview]);
  useEffect(() => {
    if (preview) return;
    if (conversationQuery.data?.modelId) setSelectedModel(conversationQuery.data.modelId);
  }, [conversationQuery.data?.id, conversationQuery.data?.modelId, preview]);

  const conversations = preview ? [] : conversationsQuery.data ?? [];
  const models = (modelsQuery.data ?? []).filter(hasValidUsdPricing);
  const mediaCatalog = mediaCatalogQuery.data;
  const mediaModels = chatMode === 'image'
    ? mediaCatalog?.images ?? []
    : chatMode === 'video'
      ? mediaCatalog?.videos ?? []
      : [];
  const selectedMediaModel = mediaModels.find((model) => model.id === mediaModelId) ?? mediaModels[0];
  const speechModels = mediaCatalog?.speechModels ?? [];
  const selectedSpeechModel = speechModels.find((model) => model.id === speechModelId) ?? speechModels[0];
  const selectedMediaOption = selectedMediaModel?.options.find(
    (option) => `${option.quality ?? ''}|${option.option}` === mediaOptionKey,
  ) ?? selectedMediaModel?.options[0];
  const modelSelectionAssets = mediaSelectionIntent
    ? [...pendingMedia, { kind: mediaSelectionIntent.kind }]
    : pendingMedia;
  const requiredModelCapabilities = requiredChatInputCapabilities(modelSelectionAssets);
  const attachmentModelSelected = !mediaSelectionIntent && hasConfirmedAttachmentModel(
    models.find((model) => model.id === selectedModel),
    requiredModelCapabilities,
    confirmedAttachmentModelKey,
  );
  const chatModelsForAttachments = requiredModelCapabilities.length
    ? models.filter((model) => supportsChatInputCapabilities(model, requiredModelCapabilities))
    : models;
  const activeModelOptions = chatMode === 'chat'
    ? chatModelsForAttachments.map((model) => ({
      id: model.id,
      name: model.name,
      detail: requiredModelCapabilities.length
        ? `${model.id} · ${requiredModelCapabilities.join(' · ')}`
        : model.id,
    }))
    : chatMode === 'speech'
      ? speechModels.map((model) => ({
        id: model.id,
        name: model.name,
        detail: `$${model.pricePerThousandCharacters.toFixed(4)} per 1,000 characters`,
      }))
      : mediaModels.map((model) => ({
        id: model.id,
        name: model.name,
        detail: `${chatMode === 'image' ? 'Image' : 'Video'} generation`,
      }));
  const activeModelId = chatMode === 'chat'
    ? selectedModel
    : chatMode === 'speech'
      ? selectedSpeechModel?.id ?? ''
      : selectedMediaModel?.id ?? '';
  const activeSelectedModel = activeModelOptions.find((model) => model.id === activeModelId) ?? activeModelOptions[0];
  const activeModelLoading = chatMode === 'chat' ? modelsQuery.isLoading : mediaCatalogQuery.isLoading;
  const activeModelError = chatMode === 'chat' ? modelsQuery.isError : mediaCatalogQuery.isError;
  const attachmentLabel = mediaSelectionIntent
    ? mediaSelectionIntent.kind === 'audio' ? 'Audio' : mediaSelectionIntent.kind === 'video' ? 'Video' : 'Image'
    : attachmentInputLabel(pendingMedia);
  const activeModelModeLabel = chatMode === 'chat' && attachmentLabel
    ? `${attachmentLabel} input`
    : chatMode === 'speech' ? 'voice' : chatMode;
  const visibleModelOptions = activeModelOptions.filter((model) =>
    `${model.name} ${model.id} ${model.detail}`.toLowerCase().includes(modelSearch.toLowerCase()),
  );
  const aiBilling = aiBillingQuery.data;
  const aiChatBlockNotice = preview
    ? null
    : aiBillingQuery.isLoading
      ? 'Checking Bunker and AI credit status…'
      : aiBillingQuery.isError
        ? 'AI access could not be verified. Retry the status check before sending.'
        : aiBilling?.status === 'setup_required'
          ? 'Create and activate both Bunkers to unlock your included $2 AI credit.'
          : aiBilling?.status === 'topup_required'
            ? aiBilling.notice ?? 'Top up your AI Bunker to continue using AI.'
            : aiBilling?.status === 'settlement_pending'
              ? aiBilling.notice ?? 'AI settlement is being confirmed. Chat will resume when it completes.'
              : aiBilling?.status === 'disabled' && aiBilling.trialCreditRemainingUsd <= 0
                ? 'Your included $2 AI credit has been used. Enable automatic billing in Settings and top up your AI Bunker to continue.'
                : null;
  const aiChatAllowed = !preview && !!aiBilling && !aiBillingQuery.isLoading && !aiBillingQuery.isError
    && (aiBilling.status === 'trial_active' || aiBilling.status === 'ready'
      || (aiBilling.status === 'disabled' && aiBilling.trialCreditRemainingUsd > 0));
  const aiChatBlockHref = aiBilling?.status === 'disabled' && aiBilling.trialCreditRemainingUsd <= 0
    ? '/settings'
    : '/bunker';
  const aiChatBlockAction = aiBilling?.status === 'disabled' && aiBilling.trialCreditRemainingUsd <= 0
    ? 'Open Settings'
    : 'Open Bunkers';
  const filteredConversations = useMemo(() => {
    const q = historySearch.trim().toLocaleLowerCase();
    return q ? conversations.filter((conversation) => conversation.title.toLocaleLowerCase().includes(q)) : conversations;
  }, [conversations, historySearch]);
  const activePath = preview ? previewPath ?? '/chat' : location === '/' ? '/chat' : location;
  useEffect(() => {
    const videoReadyRequested = new URLSearchParams(window.location.search).get('videoReady') === '1';
    if (!videoReadyRequested || activePath !== '/models' || window.parent === window) return;
    if (modelsQuery.isLoading || capsQuery.isLoading) return;
    window.parent.postMessage({
      type: 'cognisec-preview-screen-state',
      screen: 'models',
      status: modelsQuery.isError ? 'error' : models.length ? 'ready' : 'empty',
      count: models.length,
    }, '*');
  }, [activePath, capsQuery.isLoading, models.length, modelsQuery.isError, modelsQuery.isLoading]);
  useEffect(() => {
    const metadata = routeMetadata[activePath] ?? routeMetadata['/chat'];
    document.title = preview ? 'Cognisec Workspace Preview' : metadata.title;
    const tags: Record<string, string> = {
      'meta[name="description"]': metadata.description,
      'meta[property="og:title"]': metadata.title,
      'meta[property="og:description"]': metadata.description,
      'meta[name="twitter:title"]': metadata.title,
      'meta[name="twitter:description"]': metadata.description,
    };
    for (const [selector, content] of Object.entries(tags)) {
      document.querySelector<HTMLMetaElement>(selector)?.setAttribute('content', content);
    }
  }, [activePath, preview]);
  const selectedModelObj = models.find((model) => model.id === selectedModel);
  const visibleModels = models.filter((model) => `${model.name} ${model.id} ${model.capabilities.join(' ')}`.toLowerCase().includes(modelSearch.toLowerCase()));
  useEffect(() => {
    if (!mediaModels.length) return;
    const model = mediaModels.find((candidate) => candidate.id === mediaModelId) ?? mediaModels[0]!;
    if (model.id !== mediaModelId) setMediaModelId(model.id);
    const option = model.options.find((candidate) => `${candidate.quality ?? ''}|${candidate.option}` === mediaOptionKey)
      ?? model.options[0];
    if (option && `${option.quality ?? ''}|${option.option}` !== mediaOptionKey) {
      setMediaOptionKey(`${option.quality ?? ''}|${option.option}`);
    }
  }, [mediaModels, mediaModelId, mediaOptionKey]);
  useEffect(() => {
    if (!speechVoiceId && mediaCatalog?.speechVoices.length) {
      setSpeechVoiceId(mediaCatalog.speechVoices[0]!.id);
    }
  }, [mediaCatalog, speechVoiceId]);
  useEffect(() => {
    if (!speechModels.length) return;
    if (!speechModels.some((model) => model.id === speechModelId)) {
      setSpeechModelId(speechModels[0]!.id);
    }
  }, [speechModels, speechModelId]);
  useEffect(() => {
    if (modelsQuery.isSuccess && selectedModel && !selectedModelObj) {
      setSelectedModel('');
    }
  }, [modelsQuery.isSuccess, selectedModel, selectedModelObj]);
  useEffect(() => {
    if (preview && !selectedModel && models.length > 0) setSelectedModel(models[0].id);
  }, [preview, selectedModel, models]);

  const selectActiveModel = (modelId: string) => {
    if (chatMode === 'chat') {
      setSelectedModel(modelId);
      if (requiredModelCapabilities.length) {
        setConfirmedAttachmentModelKey(attachmentModelConfirmationKey(modelId, requiredModelCapabilities));
      }
      if (mediaSelectionIntent) setMediaUploadReadyKind(mediaSelectionIntent.kind);
      else setMediaUploadReadyKind(null);
      setMediaSelectionIntent(null);
    } else if (chatMode === 'speech') {
      setSpeechModelId(modelId);
    } else {
      setMediaModelId(modelId);
      setMediaOptionKey('');
    }
    setModelPickerOpen(false);
    setModelSearch('');
  };
  const selectChatMode = (mode: ChatMode) => {
    chatModeRef.current = mode;
    setChatMode(mode);
    setMediaSelectionIntent(null);
    setMediaUploadReadyKind(null);
    setModePickerOpen(false);
    setModelPickerOpen(true);
    setModelSearch('');
  };

  const startNewChat = async () => {
    if (preview) return;
    setSendError('');
    setConversationId(null);
    setModePickerOpen(false);
    setDraft('');
    setPendingMedia([]);
    setConfirmedAttachmentModelKey('');
    setMediaSelectionIntent(null);
    setMediaUploadReadyKind(null);
    if (!optimisticTurn) {
      pendingChatRequest.current = null;
      clearPendingChatStorage();
    }
    setSelectedModel('');
    setLocation('/chat');
  };
  const createForChat = async (initialText: string) => {
    if (preview) throw new Error('The public product preview is read-only.');
    setModePickerOpen(false);
    const conversation = await createConversation.mutateAsync({ data: { title: initialText.trim().slice(0, 72) || 'New conversation' } });
    setConversationId(conversation.id);
    localStorage.setItem('cognisec-current-conversation', conversation.id);
    await qc.invalidateQueries({ queryKey: getListConversationsQueryKey() });
    return conversation.id;
  };
  const getStableMediaRequestId = async (fingerprint: string) => {
    let requestId = pendingMediaRequest.current?.fingerprint === fingerprint
      ? pendingMediaRequest.current.requestId
      : '';
    if (!requestId) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(pendingMediaStorageKey) ?? 'null') as { fingerprint?: string; requestId?: string } | null;
        if (saved?.fingerprint === fingerprint && saved.requestId) requestId = saved.requestId;
      } catch {
        // A new request ID will be created if session storage is unavailable.
      }
    }
    if (!requestId) requestId = crypto.randomUUID();
    pendingMediaRequest.current = { fingerprint, requestId };
    try {
      sessionStorage.setItem(pendingMediaStorageKey, JSON.stringify({ fingerprint, requestId }));
    } catch {
      // The in-memory request ID still protects retries in this tab.
    }
    return requestId;
  };
  const uploadChatMedia = async (fileList: FileList | File[] | null) => {
    if (!fileList?.length || preview) return;
    const files = Array.isArray(fileList) ? fileList : Array.from(fileList);
    if (pendingMedia.length + files.length > 4) {
      setSendError('Attach up to four files to one message.');
      return;
    }
    setMediaBusy(true);
    setMediaUploading(true);
    setSendError('');
    try {
      const uploaded: ChatMediaAsset[] = [];
      for (const file of files) {
        const contentType = file.type.split(';')[0]!.toLowerCase();
        const maxBytes = contentType.startsWith('image/')
          ? 15 * 1024 * 1024
          : contentType.startsWith('video/')
            ? 50 * 1024 * 1024
            : 25 * 1024 * 1024;
        if (!/^(image|video|audio)\//.test(contentType) || file.size > maxBytes) {
          throw new Error('Images may be up to 15 MB, audio up to 25 MB, and video up to 50 MB.');
        }
        const upload = await createAiMediaUpload({
          fileName: file.name,
          contentType,
          sizeBytes: file.size,
        });
        const put = await fetch(upload.uploadUrl, {
          method: 'PUT',
          headers: upload.headers,
          body: file,
        });
        if (!put.ok) throw new Error('The file could not be uploaded. Please try again.');
        uploaded.push(await completeAiMediaUpload(upload.assetId));
      }
      setPendingMedia((current) => [...current, ...uploaded]);
      setMediaUploadReadyKind(null);
      setModePickerOpen(false);
    } catch (error) {
      setSendError(error instanceof Error ? error.message : 'The file could not be uploaded.');
    } finally {
      setMediaUploading(false);
      setMediaBusy(false);
    }
  };
  const requestChatMediaModel = (kind: ChatMediaKind) => {
    if (preview || mediaBusy || pendingMedia.length >= 4) return;
    setMediaSelectionIntent({ kind });
    setMediaUploadReadyKind(null);
    setModePickerOpen(false);
    setModelSearch('');
    setModelPickerOpen(true);
  };
  const submitMediaGeneration = async () => {
    if (preview) return;
    if (chatMode === 'speech') {
      const prompt = draft.trim();
      if (!selectedSpeechModel) {
        setSendError('No voice models are available right now.');
        return;
      }
      if (!prompt) {
        setSendError('Enter the text you want spoken.');
        return;
      }
      if (prompt.length > 5000) {
        setSendError('Voice text must be 5,000 characters or fewer.');
        return;
      }
      if (!aiChatAllowed) {
        setSendError(aiChatBlockNotice ?? 'AI access is not ready. Check your Bunker status and AI credit.');
        return;
      }
      setMediaBusy(true);
      setSendError('');
      try {
        let activeId = conversationId;
        if (!activeId) activeId = await createForChat(prompt);
        const fingerprint = await hashChatContent(JSON.stringify({
          conversationId: activeId,
          mode: 'speech',
          modelId: selectedSpeechModel.id,
          voiceId: speechVoiceId,
          prompt,
        }));
        const requestId = await getStableMediaRequestId(fingerprint);
        let job = await generateAiSpeech({
          conversationId: activeId,
          requestId,
          text: prompt,
          modelId: selectedSpeechModel.id,
          ...(speechVoiceId ? { voiceId: speechVoiceId } : {}),
        });
        if (job.status === 'processing') {
          for (let attempt = 0; attempt < 60; attempt += 1) {
            await new Promise((resolve) => window.setTimeout(resolve, 5_000));
            job = await getAiMediaJob(job.id);
            await qc.invalidateQueries({ queryKey: getListConversationMessagesQueryKey(activeId) });
            if (job.status !== 'processing') break;
          }
        }
        if (job.status === 'failed') throw new Error(job.error ?? 'Voice generation could not be completed.');
        if (job.status === 'processing') {
          throw new Error(job.error ?? 'Voice generation is still in progress. Wait before retrying.');
        }
        pendingMediaRequest.current = null;
        try { sessionStorage.removeItem(pendingMediaStorageKey); } catch { /* Ignore unavailable session storage. */ }
        setDraft('');
        if (chatModeRef.current === 'speech') {
          chatModeRef.current = 'chat';
          setChatMode('chat');
        }
        await Promise.all([
          qc.invalidateQueries({ queryKey: getListConversationMessagesQueryKey(activeId) }),
          qc.invalidateQueries({ queryKey: getGetConversationQueryKey(activeId) }),
          qc.invalidateQueries({ queryKey: getListConversationsQueryKey() }),
          qc.invalidateQueries({ queryKey: getGetAiBillingStatusQueryKey() }),
        ]);
      } catch (error) {
        setSendError(error instanceof Error ? error.message : 'Voice generation could not be completed.');
      } finally {
        setMediaBusy(false);
      }
      return;
    }
    if (!selectedMediaModel || !selectedMediaOption) return;
    if (!aiChatAllowed) {
      setSendError(aiChatBlockNotice ?? 'AI access is not ready. Check your Bunker status and AI credit.');
      return;
    }
    const prompt = draft.trim();
    if (!prompt) {
      setSendError(chatMode === 'image' ? 'Describe the image you want to create.' : 'Describe the video you want to create.');
      return;
    }
    setMediaBusy(true);
    setSendError('');
    try {
      let activeId = conversationId;
      if (!activeId) activeId = await createForChat(prompt);
      const fingerprint = await hashChatContent(JSON.stringify({
        conversationId: activeId,
        mode: chatMode,
        modelId: selectedMediaModel.id,
        quality: selectedMediaOption.quality,
        option: selectedMediaOption.option,
        prompt,
      }));
      const requestId = await getStableMediaRequestId(fingerprint);
      const request = {
        conversationId: activeId,
        requestId,
        modelId: selectedMediaModel.id,
        quality: selectedMediaOption.quality,
        option: selectedMediaOption.option,
        prompt,
      };
      let job = chatMode === 'image'
        ? await generateAiImage(request)
        : await generateAiVideo(request);
      if (job.status === 'processing' && (chatMode === 'video' || chatMode === 'image')) {
        for (let attempt = 0; attempt < 60; attempt += 1) {
          await new Promise((resolve) => window.setTimeout(resolve, 5_000));
          job = await getAiMediaJob(job.id);
          await qc.invalidateQueries({ queryKey: getListConversationMessagesQueryKey(activeId) });
          if (job.status !== 'processing') break;
        }
      }
      if (job.status === 'failed') throw new Error(job.error ?? 'Media generation could not be completed.');
      if (job.status === 'processing') {
        throw new Error(job.error ?? 'Generation is still in progress. Wait before retrying this request.');
      }
      pendingMediaRequest.current = null;
      try { sessionStorage.removeItem(pendingMediaStorageKey); } catch { /* Ignore unavailable session storage. */ }
      setDraft('');
      if (chatModeRef.current === chatMode) {
        chatModeRef.current = 'chat';
        setChatMode('chat');
      }
      await Promise.all([
        qc.invalidateQueries({ queryKey: getListConversationMessagesQueryKey(activeId) }),
        qc.invalidateQueries({ queryKey: getGetConversationQueryKey(activeId) }),
        qc.invalidateQueries({ queryKey: getListConversationsQueryKey() }),
        qc.invalidateQueries({ queryKey: getGetAiBillingStatusQueryKey() }),
      ]);
    } catch (error) {
      setSendError(error instanceof Error ? error.message : 'Media generation could not be completed.');
    } finally {
      setMediaBusy(false);
    }
  };
  const readAloud = async (messageId: string) => {
    if (!conversationId || mediaBusy) return;
    setMediaBusy(true);
    setSendError('');
    const storageKey = `cognisec-speech-request-${messageId}-${selectedSpeechModel?.id ?? 'default'}-${speechVoiceId || 'default'}`;
    try {
      let requestId = sessionStorage.getItem(storageKey) ?? '';
      if (!requestId) {
        requestId = crypto.randomUUID();
        try { sessionStorage.setItem(storageKey, requestId); } catch { /* Keep this-tab retries stable. */ }
      }
      let job = await generateAiSpeech({
        conversationId,
        sourceMessageId: messageId,
        requestId,
        ...(selectedSpeechModel ? { modelId: selectedSpeechModel.id } : {}),
        ...(speechVoiceId ? { voiceId: speechVoiceId } : {}),
      });
      for (let attempt = 0; job.status === 'processing' && attempt < 60; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 5_000));
        job = await getAiMediaJob(job.id);
        await qc.invalidateQueries({ queryKey: getListConversationMessagesQueryKey(conversationId) });
      }
      if (job.status === 'failed') throw new Error(job.error ?? 'Speech generation could not be completed.');
      if (job.status === 'processing') throw new Error(job.error ?? 'Speech generation is still in progress. Wait before trying again.');
      try { sessionStorage.removeItem(storageKey); } catch { /* Ignore unavailable session storage. */ }
      await Promise.all([
        qc.invalidateQueries({ queryKey: getListConversationMessagesQueryKey(conversationId) }),
        qc.invalidateQueries({ queryKey: getGetAiBillingStatusQueryKey() }),
      ]);
    } catch (error) {
      setSendError(error instanceof Error ? error.message : 'Speech generation could not be completed.');
    } finally {
      setMediaBusy(false);
    }
  };
  const submitMessage = async (retryTurn?: OptimisticChatTurn) => {
    if (preview) return;
    if (!retryTurn && chatMode !== 'chat') {
      await submitMediaGeneration();
      return;
    }
    if (!retryTurn && optimisticTurn?.status === 'failed') return;
    const content = (retryTurn?.content ?? draft).trim();
    const mediaToSend = retryTurn?.media ?? pendingMedia;
    const modelIdToSend = retryTurn?.modelId ?? selectedModel;
    const modelToSend = models.find((model) => model.id === modelIdToSend);
    if ((!content && !mediaToSend.length) || sendChatMessage.isPending || !modelToSend) return;
    setSendError('');
    const turnId = retryTurn?.id ?? crypto.randomUUID();
    let activeId = retryTurn?.conversationId ?? conversationId;
    if (retryTurn) {
      setOptimisticTurn((turn) => turn?.id === turnId
        ? { ...turn, status: 'responding', error: undefined }
        : turn);
    } else {
      setOptimisticTurn({
        id: turnId,
        conversationId: activeId,
        content,
        media: [...mediaToSend],
        modelId: modelIdToSend,
        modelName: modelToSend.name,
        createdAt: new Date().toISOString(),
        status: 'responding',
      });
      setDraft('');
      setPendingMedia([]);
    }
    try {
      if (!activeId) activeId = await createForChat(content || 'Media conversation');
      setOptimisticTurn((turn) => turn?.id === turnId ? { ...turn, conversationId: activeId } : turn);
      if (!aiChatAllowed) {
        throw new Error(aiChatBlockNotice ?? 'AI access is not ready. Check your Bunker status and AI credit.');
      }
      const mediaAssetIds = mediaToSend.map((asset) => asset.id);
      const contentHash = await hashChatContent(JSON.stringify({ content, mediaAssetIds }));
      const currentUserId = authAccountQuery.data?.githubUserId;
      if (!currentUserId) throw new Error('Sign in to send an AI message.');
      const pending = pendingChatRequest.current;
      const requestId = pending &&
        pending.userId === currentUserId &&
        pending.conversationId === activeId &&
        pending.contentHash === contentHash &&
        pending.modelId === modelIdToSend
        ? pending.requestId
        : crypto.randomUUID();
      const nextPending: PendingChatRequest = {
        conversationId: activeId,
        contentHash,
        modelId: modelIdToSend,
        requestId,
        userId: currentUserId,
      };
      pendingChatRequest.current = nextPending;
      try {
        sessionStorage.setItem(pendingChatStorageKey, JSON.stringify(nextPending));
      } catch {
        // Keep same-tab retries idempotent even when browser storage is unavailable.
      }
      await sendChatMessage.mutateAsync({
        conversationId: activeId,
        data: { content, mediaAssetIds, modelId: modelIdToSend, requestId },
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: getListConversationMessagesQueryKey(activeId) }),
        qc.invalidateQueries({ queryKey: getGetConversationQueryKey(activeId) }),
        qc.invalidateQueries({ queryKey: getListConversationsQueryKey() }),
      ]);
      pendingChatRequest.current = null;
      clearPendingChatStorage();
      setOptimisticTurn((turn) => turn?.id === turnId ? null : turn);
    } catch (error) {
      const message = chatFailureMessage(error);
      setOptimisticTurn((turn) => turn?.id === turnId
        ? { ...turn, conversationId: activeId, status: 'failed', error: message }
        : turn);
    }
  };
  const retryOptimisticTurn = () => {
    if (optimisticTurn) {
      chatModeRef.current = 'chat';
      setChatMode('chat');
      setModePickerOpen(false);
      void submitMessage(optimisticTurn);
    }
  };
  const editOptimisticTurn = () => {
    if (!optimisticTurn) return;
    chatModeRef.current = 'chat';
    setChatMode('chat');
    setModePickerOpen(false);
    setDraft(optimisticTurn.content);
    setPendingMedia(optimisticTurn.media);
    setSelectedModel(optimisticTurn.modelId);
    const requiredCapabilities = requiredChatInputCapabilities(optimisticTurn.media);
    setConfirmedAttachmentModelKey(
      `${optimisticTurn.modelId}::${[...requiredCapabilities].sort().join('|')}`,
    );
    setOptimisticTurn(null);
  };
  const returnToOptimisticTurn = () => {
    if (!optimisticTurn) return;
    setConversationId(optimisticTurn.conversationId);
    setLocation('/chat');
  };
  const selectConversation = (id: string) => {
    setModePickerOpen(false);
    setConversationId(id);
    setLocation('/chat');
  };
  const rename = (id: string, oldTitle: string) => {
    if (preview) return;
    const nextTitle = window.prompt('Rename conversation', oldTitle);
    if (!nextTitle?.trim() || nextTitle.trim() === oldTitle) return;
    renameConversation.mutate({ conversationId: id, data: { title: nextTitle.trim().slice(0, 120) } }, {
      onSuccess: () => qc.invalidateQueries({ queryKey: getListConversationsQueryKey() }),
      onError: (error) => setActionError(error instanceof Error ? error.message : 'The conversation could not be renamed.'),
    });
  };
  const removeConversation = (id: string, title: string) => {
    if (preview) return;
    if (!window.confirm(`Delete “${title}”? This cannot be undone.`)) return;
    deleteConversation.mutate({ conversationId: id }, {
      onSuccess: async () => {
        if (conversationId === id) setConversationId(null);
        await qc.invalidateQueries({ queryKey: getListConversationsQueryKey() });
      },
      onError: (error) => setActionError(error instanceof Error ? error.message : 'The conversation could not be deleted.'),
    });
  };
  const openFocus = () => {
    const next = !focusMode;
    setFocusMode(next);
    if (next) { setLeftOpen(false); setRightOpen(false); }
  };
  const navLink = (item: NavItem, compact = false) => {
    const Icon = item.icon;
    return <Link href={item.href} key={item.href} className={`nav-item ${activePath === item.href ? 'active' : ''}`} aria-label={item.label} title={compact ? item.label : undefined} data-testid={`link-nav-${item.href.slice(1)}`}><Icon size={15} strokeWidth={1.8} /><span className="sidebar-word">{item.label}</span></Link>;
  };
  const mobileLink = (item: NavItem) => {
    const Icon = item.icon;
    return <Link href={item.href} key={item.href} className={activePath === item.href ? 'active' : ''} aria-label={item.label} aria-current={activePath === item.href ? 'page' : undefined} data-testid={`mobile-link-${item.href.slice(1)}`}><Icon /><span>{item.label}</span></Link>;
  };
  const capabilities = capsQuery.data;
  const isChat = activePath === '/chat';

  return (
    <div className="app-frame">
      <header className="topbar">
        <div className="brand"><Brand small={!leftOpen} /></div>
        <div className="topbar-center">
          <span className="top-route">Workspace</span><span className="top-divider">/</span>
          <span className="top-title">{routeLabels[activePath] ?? 'Workspace'}</span>
        </div>
        <div className="topbar-right">
          {focusMode && <>
            <IconButton label="Restore navigation sidebar" onClick={() => { setLeftOpen(true); setFocusMode(false); }}><PanelLeftOpen size={16} /></IconButton>
            <IconButton label="Restore context sidebar" onClick={() => { setRightOpen(true); setFocusMode(false); }}><PanelRightOpen size={16} /></IconButton>
            <button className="button-small" onClick={() => { setLeftOpen(true); setRightOpen(true); setFocusMode(false); }}>Full layout</button>
          </>}
          <IconButton label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}</IconButton>
          <Link href="/settings" className="icon-button" aria-label="Settings" title="Settings" data-testid="link-header-settings"><Settings size={16} /></Link>
        </div>
      </header>
      <div className={`workspace ${leftOpen ? '' : 'left-closed'} ${rightOpen ? '' : 'right-closed'} ${focusMode ? 'focus' : ''}`}>
        <aside className="sidebar" aria-label="Workspace navigation">
          <div className="sidebar-actions">
            <button className="new-chat" onClick={startNewChat} data-testid="button-new-chat"><Plus size={15} /><span>New chat</span></button>
            {primaryNav.map((item) => navLink(item, !leftOpen))}
            <div className="section-label">System</div>
            {systemNav.map((item) => navLink(item, !leftOpen))}
          </div>
          <div className="history-area">
            <label className="searchbox"><Search size={13} /><input aria-label="Search conversations" placeholder="Search conversations" value={historySearch} onChange={(event) => setHistorySearch(event.target.value)} data-testid="input-search-conversations" /></label>
            <div className="section-label">Recent conversations</div>
            <div className="conversation-list" data-testid="list-conversations">
              {preview ? <div className="context-empty">Private history is hidden in this public preview.</div> : conversationsQuery.isLoading ? <div className="skeleton" /> : conversationsQuery.isError ?
                <button className="button-quiet" onClick={() => conversationsQuery.refetch()}>Could not load history · Retry</button> :
                filteredConversations.length ? filteredConversations.map((conversation) => <div className={`conversation-item ${conversationId === conversation.id ? 'selected' : ''}`} key={conversation.id}>
                  <button className="mini-action" aria-label={`Open ${conversation.title}`} title="Open conversation" onClick={() => selectConversation(conversation.id)}><MessageSquare size={13} /></button>
                  <button className="conversation-title" onClick={() => selectConversation(conversation.id)} data-testid={`conversation-${conversation.id}`}>{conversation.title}</button>
                  <button className="mini-action" aria-label={`Conversation actions for ${conversation.title}`} title="Rename conversation" onClick={() => rename(conversation.id, conversation.title)}><MoreHorizontal size={14} /></button>
                  <button className="mini-action" aria-label={`Delete ${conversation.title}`} title="Delete conversation" onClick={() => removeConversation(conversation.id, conversation.title)}><X size={12} /></button>
                </div>) : <div className="context-empty">{historySearch ? 'No conversations match that search.' : 'Your saved conversations will appear here.'}</div>}
            </div>
          </div>
          <div className="account-strip">
            {preview ? <>
              <div className="avatar" aria-hidden="true">P</div>
              <div className="account-copy"><strong>Public preview</strong><small>No account data</small></div>
            </> : <>
              <div className="avatar" aria-hidden="true">{authAccountQuery.data?.githubUsername?.slice(0, 1) ?? 'G'}</div>
              <div className="account-copy"><strong>{authAccountQuery.data?.githubUsername ? `@${authAccountQuery.data.githubUsername}` : authAccountQuery.isLoading ? 'Loading account' : 'GitHub account'}</strong><small>{authAccountQuery.data?.verifiedEmail ?? `GitHub ID ${authAccountQuery.data?.githubUserId ?? ''}`}</small></div>
              <Link href="/settings" className="icon-button" aria-label="Account settings"><Settings size={15} /></Link>
              <button className="icon-button" type="button" aria-label="Sign out" title="Sign out" onClick={() => void signOutFromCognisec(qc)} data-testid="button-sign-out"><LogOut size={15} /></button>
            </>}
          </div>
        </aside>
        <main className="main-area">
          <div className="mobile-top">
            <Brand />
            <div className="topbar-right">
              <IconButton label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}</IconButton>
              <IconButton label="Open settings" onClick={() => setLocation('/settings')}><Settings size={16} /></IconButton>
            </div>
          </div>
          {isChat ? <div className="main-toolbar">
            <div className="toolbar-left">
              {!preview && ((messagesQuery.data?.length ?? 0) > 0 || chatMode !== 'chat') && <button
                type="button"
                className={`button-quiet chat-mode-toggle ${modePickerOpen ? 'active' : ''}`}
                aria-controls="chat-mode-rail"
                aria-expanded={modePickerOpen}
                onClick={() => { setModelPickerOpen(false); setModePickerOpen((open) => !open); }}
                disabled={createConversation.isPending || sendChatMessage.isPending}
                data-testid="button-chat-modes"
              >Modes</button>}
              <div className="model-picker">
                <button type="button" className="model-select" aria-haspopup="dialog" aria-expanded={modelPickerOpen} onClick={() => { setModePickerOpen(false); if (modelPickerOpen) setMediaSelectionIntent(null); setModelPickerOpen(!modelPickerOpen); }} data-testid="select-model">
                  <Bot size={14} color="hsl(var(--primary))" /><span>{chatMode === 'chat' && requiredModelCapabilities.length && !attachmentModelSelected ? `Choose ${attachmentLabel} model` : activeSelectedModel?.name ?? (activeModelLoading ? `Loading ${activeModelModeLabel} models…` : activeModelError ? `${activeModelModeLabel} models unavailable` : `Choose ${activeModelModeLabel} model`)}</span><ChevronRight size={13} />
                </button>
                {modelPickerOpen && <div className="model-menu" role="dialog" aria-label={chatMode === 'chat' && (pendingMedia.length || mediaSelectionIntent) ? `Choose a model for ${attachmentLabel} input` : `Choose a ${activeModelModeLabel} model`}>
                  {chatMode === 'chat' && requiredModelCapabilities.length > 0 && <div className="media-catalog-note">{attachmentLabel} input · Only compatible models are shown.{mediaSelectionIntent ? ' Select one before attaching media.' : ''}</div>}
                  <label className="searchbox"><Search size={13} /><input autoFocus aria-label={`Search ${activeModelModeLabel} models`} placeholder={`Search ${activeModelModeLabel} models`} value={modelSearch} onChange={(event) => setModelSearch(event.target.value)} onKeyDown={(event) => { if (event.key === 'Escape') setModelPickerOpen(false); }} /></label>
                  {activeModelLoading
                    ? <div className="context-empty">Loading {activeModelModeLabel} models…</div>
                    : activeModelError
                      ? <div className="context-empty">The {activeModelModeLabel} model catalog is unavailable.</div>
                      : visibleModelOptions.length
                        ? visibleModelOptions.map((model) => <button type="button" aria-pressed={activeModelId === model.id && attachmentModelSelected} className={`model-option ${activeModelId === model.id && attachmentModelSelected ? 'selected' : ''}`} key={model.id} onClick={() => selectActiveModel(model.id)}><span>{model.name}<small>{model.detail}</small></span>{activeModelId === model.id && attachmentModelSelected && <ShieldCheck size={14} />}</button>)
                        : activeModelOptions.length
                          ? <div className="context-empty">No models match your search.</div>
                          : <div className="context-empty">No {activeModelModeLabel} models are available right now.</div>}
                </div>}
              </div>
            </div>
            <div className="toolbar-right">
              <button className="button-quiet" onClick={openFocus} data-testid="button-focus-mode"><Focus size={14} /> Focus mode</button>
              <IconButton label={leftOpen ? 'Collapse navigation sidebar' : 'Restore navigation sidebar'} onClick={() => setLeftOpen(!leftOpen)}>{leftOpen ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}</IconButton>
              <IconButton label={rightOpen ? 'Collapse context sidebar' : 'Restore context sidebar'} onClick={() => setRightOpen(!rightOpen)}>{rightOpen ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}</IconButton>
            </div>
          </div> : <div className="main-toolbar">
            <div className="toolbar-left"><span className="top-title">{routeLabels[activePath] ?? 'Workspace'}</span></div>
            <div className="toolbar-right">
              <button className="button-quiet" onClick={openFocus} data-testid="button-focus-mode"><Focus size={14} /> Focus mode</button>
              <IconButton label={leftOpen ? 'Collapse navigation sidebar' : 'Restore navigation sidebar'} onClick={() => setLeftOpen(!leftOpen)}>{leftOpen ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}</IconButton>
              <IconButton label={rightOpen ? 'Collapse context sidebar' : 'Restore context sidebar'} onClick={() => setRightOpen(!rightOpen)}>{rightOpen ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}</IconButton>
            </div>
          </div>}
          {activePath === '/chat' ? <ChatView
            preview={preview}
            conversationId={preview ? null : conversationId}
            conversation={preview ? null : conversationQuery.data}
            messages={preview ? [] : messagesQuery.data}
            messagesLoading={!preview && messagesQuery.isLoading && !!conversationId}
            messagesError={!preview && messagesQuery.isError}
            modePickerOpen={modePickerOpen}
            setModePickerOpen={setModePickerOpen}
            onRetryMessages={() => messagesQuery.refetch()}
            modelsLoading={modelsQuery.isLoading}
            modelsError={modelsQuery.isError}
            models={models}
            selectedModel={selectedModel}
            selectedModelObj={selectedModelObj}
            draft={draft}
            setDraft={setDraft}
            onSend={submitMessage}
            sending={sendChatMessage.isPending || createConversation.isPending || mediaBusy}
            sendError={sendError}
            onRetrySend={() => chatMode === 'chat' ? submitMessage() : submitMediaGeneration()}
            optimisticTurn={optimisticTurn}
            onRetryOptimisticTurn={retryOptimisticTurn}
            onEditOptimisticTurn={editOptimisticTurn}
            onReturnToOptimisticTurn={returnToOptimisticTurn}
            aiAllowed={aiChatAllowed}
            aiAccessNotice={aiChatBlockNotice}
            aiAccessHref={aiChatBlockHref}
            aiAccessAction={aiChatBlockAction}
            aiAccessError={aiBillingQuery.isError}
            onRetryAiAccess={() => aiBillingQuery.refetch()}
            pendingMedia={pendingMedia}
            attachmentModelSelected={attachmentModelSelected}
            confirmedAttachmentModelKey={confirmedAttachmentModelKey}
            mediaUploadReadyKind={mediaUploadReadyKind}
            onRequestMediaModel={requestChatMediaModel}
            onMediaPickerOpened={() => setMediaUploadReadyKind(null)}
            onAddMedia={uploadChatMedia}
            onRemoveMedia={(id) => setPendingMedia((items) => items.filter((item) => item.id !== id))}
            mediaBusy={mediaBusy}
            mediaUploading={mediaUploading}
            mediaCatalog={mediaCatalog}
            mediaCatalogLoading={mediaCatalogQuery.isLoading}
            mediaCatalogError={mediaCatalogQuery.isError}
            chatMode={chatMode}
            setChatMode={selectChatMode}
            mediaModelId={mediaModelId}
            mediaOptionKey={mediaOptionKey}
            setMediaOptionKey={setMediaOptionKey}
            speechModelId={selectedSpeechModel?.id ?? ''}
            speechVoiceId={speechVoiceId}
            setSpeechVoiceId={setSpeechVoiceId}
            onReadAloud={readAloud}
          /> : <PageRouter
            path={activePath}
            preview={preview}
            capabilities={capabilities}
            capsLoading={capsQuery.isLoading}
            capsError={capsQuery.isError}
            retryCapabilities={() => capsQuery.refetch()}
            models={modelsQuery.data ?? []}
            modelsLoading={modelsQuery.isLoading}
            modelsError={modelsQuery.isError}
            retryModels={() => modelsQuery.refetch()}
            modelCatalogCount={modelsQuery.data?.length ?? 0}
            theme={theme}
            setTheme={setTheme}
            leftOpen={leftOpen}
            rightOpen={rightOpen}
            setLeftOpen={setLeftOpen}
            setRightOpen={setRightOpen}
            focusMode={focusMode}
            setFocusMode={setFocusMode}
          />}
          {actionError && <div className="alert-error" role="alert">{actionError}<button className="mini-action" aria-label="Dismiss error" onClick={() => setActionError('')}><X size={13} /></button></div>}
        </main>
        <aside className="context-panel" aria-label="Context and shortcuts">
          <section className="context-section">
            <div className="panel-heading"><span>Dual Bunkers</span><Link href="/bunker" className="icon-button" aria-label="Open Bunkers"><ArrowRight size={14} /></Link></div>
            {bunkerSetupQuery.isLoading ? <div className="skeleton" /> : bunkerSetupQuery.isError
              ? <div className="context-empty">Bunker status is unavailable. <button className="context-inline-action" type="button" onClick={() => bunkerSetupQuery.refetch()}>Retry</button></div>
              : bunkerSetupQuery.data?.status === 'active'
                ? <div className="context-empty">AI Bunker and DeFi Bunker are active.</div>
                : <div className="context-empty">{bunkerSetupQuery.data?.status === 'not_started' ? 'Create both Bunkers to use AI and DeFi.' : `Bunker status: ${bunkerSetupQuery.data?.status?.replaceAll('_', ' ') ?? 'unavailable'}.`} <Link href="/bunker">View Bunker status</Link></div>}
          </section>
          <section className="context-section">
            <div className="panel-heading">AI usage</div>
            {aiBillingQuery.isLoading ? <div className="skeleton" /> : aiBillingQuery.isError
              ? <div className="context-empty">AI credit status is unavailable. <button className="context-inline-action" type="button" onClick={() => aiBillingQuery.refetch()}>Retry</button></div>
              : aiBilling?.status === 'setup_required'
                ? <div className="context-empty">Your included $2 AI credit starts after Bunker activation. <Link href="/bunker">Create Bunkers</Link></div>
                : aiBilling?.status === 'trial_active'
                  ? <div className="context-empty">Free AI credit remaining: ${aiBilling.trialCreditRemainingUsd.toFixed(2)}.</div>
                  : aiBilling?.status === 'ready'
                    ? <div className="context-empty">Automatic billing is active. ${aiBilling.accruedUsd.toFixed(2)} accrued toward the next $2 settlement.</div>
                    : aiBilling?.status === 'settlement_pending'
                      ? <div className="context-empty">AI settlement is being confirmed. Chat is temporarily paused.</div>
                      : <div className="context-empty">{aiBilling?.notice ?? 'Top up your AI Bunker to continue using AI.'} <Link href="/bunker">View Bunker</Link></div>}
          </section>
          <section className="context-section">
            <div className="panel-heading">Quick access</div>
            <div className="context-links">
              <ContextLink href="/models" icon={<Bot size={15} />} title="AI Models" subtitle="Available catalog" />
              <ContextLink href="/swap" icon={<ArrowDownUp size={15} />} title="Private Swap" subtitle="Check availability" />
              <ContextLink href="/assets" icon={<Database size={15} />} title="Digital Assets" subtitle="Supported assets" />
              <ContextLink href="/security" icon={<Shield size={15} />} title="Security" subtitle="Access controls" />
            </div>
          </section>
          <section className="context-section">
            <div className="panel-heading">Recent activity <Link href="/activity" className="top-route">View all</Link></div>
            <div className="context-empty">Activity data is not connected. Nothing is shown until real events are available.</div>
          </section>
          <div className="status-line"><span className={`status-dot ${models.length && !modelsQuery.isError ? 'good' : ''}`} />{modelsQuery.isLoading ? 'Checking AI models' : models.length && !modelsQuery.isError ? 'AI models available' : 'AI models unavailable'}</div>
        </aside>
      </div>
      <nav className="mobile-nav" aria-label="Primary navigation">
        {mobilePrimaryNav.map(mobileLink)}
        <button type="button" className={mobileMore || mobileMoreNav.some((item) => item.href === activePath) ? 'active' : ''} onClick={() => setMobileMore(!mobileMore)} aria-expanded={mobileMore} aria-label="More destinations" data-testid="button-mobile-more"><MoreHorizontal /><span>More</span></button>
      </nav>
      {mobileMore && <div className="mobile-more" role="menu">
        {mobileMoreNav.map((item) => {
          const Icon = item.icon;
          return <Link href={item.href} key={item.href} role="menuitem" className={activePath === item.href ? 'active' : ''} onClick={() => setMobileMore(false)} aria-current={activePath === item.href ? 'page' : undefined} data-testid={item.href === '/models' ? 'mobile-link-models' : `mobile-more-link-${item.href.slice(1)}`}><Icon size={16} />{item.label}</Link>;
        })}
      </div>}
    </div>
  );
}

function ContextLink({ href, icon, title, subtitle }: { href: string; icon: ReactNode; title: string; subtitle: string }) {
  return <Link href={href} className="context-link"><span>{icon}</span><span>{title}<small>{subtitle}</small></span></Link>;
}

function ChatView(props: {
  preview?: boolean;
  conversationId: string | null;
  conversation?: { title: string } | null;
  messages?: {
    id: string;
    role: string;
    content: string;
    createdAt: string;
    modelId: string | null;
    media?: ChatMediaAsset[];
  }[];
  messagesLoading: boolean;
  messagesError: boolean;
  modePickerOpen: boolean;
  setModePickerOpen: (open: boolean) => void;
  onRetryMessages: () => void;
  modelsLoading: boolean;
  modelsError: boolean;
  models: { id: string; name: string; provider: string | null; capabilities: string[] }[];
  selectedModel: string;
  selectedModelObj?: { id: string; name: string; capabilities: string[] } | null;
  draft: string;
  setDraft: (value: string) => void;
  onSend: () => void;
  sending: boolean;
  sendError: string;
  onRetrySend: () => void;
  optimisticTurn: OptimisticChatTurn | null;
  onRetryOptimisticTurn: () => void;
  onEditOptimisticTurn: () => void;
  onReturnToOptimisticTurn: () => void;
  aiAllowed: boolean;
  aiAccessNotice: string | null;
  aiAccessHref: string;
  aiAccessAction: string;
  aiAccessError: boolean;
  onRetryAiAccess: () => void;
  pendingMedia: ChatMediaAsset[];
  attachmentModelSelected: boolean;
  confirmedAttachmentModelKey: string;
  mediaUploadReadyKind: ChatMediaKind | null;
  onRequestMediaModel: (kind: ChatMediaKind) => void;
  onMediaPickerOpened: () => void;
  onAddMedia: (files: FileList | File[] | null) => void;
  onRemoveMedia: (id: string) => void;
  mediaBusy: boolean;
  mediaUploading: boolean;
  mediaCatalog?: {
    images: { id: string; name: string; options: { quality: string | null; option: string; estimatedUsd: number }[] }[];
    videos: { id: string; name: string; options: { quality: string | null; option: string; estimatedUsd: number }[] }[];
    speechModels: { id: string; name: string; pricePerThousandCharacters: number }[];
    speechVoices: { id: string; name: string }[];
  };
  mediaCatalogLoading: boolean;
  mediaCatalogError: boolean;
  chatMode: ChatMode;
  setChatMode: (mode: ChatMode) => void;
  mediaModelId: string;
  mediaOptionKey: string;
  setMediaOptionKey: (key: string) => void;
  speechModelId: string;
  speechVoiceId: string;
  setSpeechVoiceId: (id: string) => void;
  onReadAloud: (messageId: string) => void;
}) {
  const {
    preview = false, conversationId, conversation, messages = [], messagesLoading, messagesError,
    modePickerOpen, setModePickerOpen,
    onRetryMessages, modelsLoading, modelsError, models, selectedModel, selectedModelObj,
    draft, setDraft, onSend, sending, sendError, onRetrySend, optimisticTurn,
    onRetryOptimisticTurn, onEditOptimisticTurn, onReturnToOptimisticTurn, aiAllowed, aiAccessNotice,
    aiAccessHref, aiAccessAction, aiAccessError, onRetryAiAccess, pendingMedia, attachmentModelSelected,
    confirmedAttachmentModelKey, mediaUploadReadyKind, onRequestMediaModel, onMediaPickerOpened, onAddMedia,
    onRemoveMedia, mediaBusy, mediaUploading, mediaCatalog, mediaCatalogLoading, mediaCatalogError, chatMode,
    setChatMode, mediaModelId, mediaOptionKey, setMediaOptionKey,
    speechModelId,
    speechVoiceId, setSpeechVoiceId, onReadAloud,
  } = props;
  const profileQuery = useGetSocialProfile({ query: { enabled: !preview, staleTime: 30_000 } });
  const userDisplayName = profileQuery.data?.agentName?.trim() || 'You';
  const userAvatarUrl = profileQuery.data?.avatarUrl;
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const audioInput = useRef<HTMLInputElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const recordingChunksRef = useRef<BlobPart[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingError, setRecordingError] = useState('');
  const visibleOptimisticTurn = optimisticTurn?.conversationId === conversationId ? optimisticTurn : null;
  const optimisticTurnInOtherConversation = optimisticTurn && !visibleOptimisticTurn;
  useEffect(() => {
    const element = chatScrollRef.current;
    if (!element) return;
    if (!messages.length && !visibleOptimisticTurn) {
      element.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    element.scrollTo({ top: element.scrollHeight, behavior: 'smooth' });
  }, [conversationId, messages.length, visibleOptimisticTurn?.id, visibleOptimisticTurn?.status]);
  useEffect(() => {
    if (!recordingError) return;
    const timeout = window.setTimeout(() => setRecordingError(''), 4000);
    return () => window.clearTimeout(timeout);
  }, [recordingError]);
  const mediaModels = chatMode === 'image'
    ? mediaCatalog?.images ?? []
    : chatMode === 'video'
      ? mediaCatalog?.videos ?? []
      : [];
  const selectedMediaModel = mediaModels.find((model) => model.id === mediaModelId) ?? mediaModels[0];
  const speechModels = mediaCatalog?.speechModels ?? [];
  const selectedSpeechModel = speechModels.find((model) => model.id === speechModelId) ?? speechModels[0];
  const selectedOption = selectedMediaModel?.options.find(
    (option) => `${option.quality ?? ''}|${option.option}` === mediaOptionKey,
  ) ?? selectedMediaModel?.options[0];
  const canSend = chatMode === 'chat'
    ? !!draft.trim() || pendingMedia.length > 0
    : chatMode === 'speech'
      ? !!draft.trim() && !!selectedSpeechModel
      : !!draft.trim() && !!selectedMediaModel && !!selectedOption;
  const requiredModelCapabilities = requiredChatInputCapabilities(pendingMedia);
  const chatModelsForAttachments = requiredModelCapabilities.length
    ? models.filter((model) => supportsChatInputCapabilities(model, requiredModelCapabilities))
    : models;
  const selectedModelSupportsAttachments = !requiredModelCapabilities.length
    || (!!selectedModelObj && supportsChatInputCapabilities(selectedModelObj, requiredModelCapabilities));
  const openMediaInput = (kind: ChatMediaKind, open: () => void) => {
    const capabilities = requiredChatInputCapabilities([...pendingMedia, { kind }]);
    const modelIsConfirmed = hasConfirmedAttachmentModel(
      selectedModelObj,
      capabilities,
      confirmedAttachmentModelKey,
    );
    if (!modelIsConfirmed) {
      onRequestMediaModel(kind);
      return;
    }
    onMediaPickerOpened();
    open();
  };
  const attachmentLabel = attachmentInputLabel(pendingMedia);
  const outputModeHasChatAttachments = chatMode !== 'chat' && pendingMedia.length > 0;
  const sendEnabled = !preview && canSend && (chatMode !== 'chat' || !!selectedModelObj)
    && selectedModelSupportsAttachments && attachmentModelSelected && !outputModeHasChatAttachments
    && aiAllowed && !sending && !mediaBusy && optimisticTurn?.status !== 'failed';
  const showModeCards = modePickerOpen || (!sending && (messages.length === 0 && (!conversationId || !messagesLoading)));
  const sendFromComposer = () => {
    setModePickerOpen(false);
    onSend();
  };
  const toggleVoiceRecording = async () => {
    if (isRecording && recorderRef.current) {
      recorderRef.current.stop();
      setIsRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecordingError('Microphone unavailable. Upload an audio file instead.');
      return;
    }
    setRecordingError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStreamRef.current = stream;
      const mimeType = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus']
        .find((candidate) => MediaRecorder.isTypeSupported(candidate));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorderRef.current = recorder;
      recordingChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) recordingChunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        setRecordingError('The voice recording stopped unexpectedly. Please try again.');
        setIsRecording(false);
      };
      recorder.onstop = () => {
        if (recordingTimerRef.current !== null) window.clearTimeout(recordingTimerRef.current);
        recordingTimerRef.current = null;
        const type = recorder.mimeType.split(';')[0] || 'audio/webm';
        const extension = type === 'audio/mp4' ? 'm4a' : type === 'audio/ogg' ? 'ogg' : 'webm';
        const blob = new Blob(recordingChunksRef.current, { type });
        recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
        recordingStreamRef.current = null;
        recorderRef.current = null;
        if (!blob.size) {
          setRecordingError('No audio was captured. Please try recording again.');
          return;
        }
        onAddMedia([new File([blob], `voice-message.${extension}`, { type })]);
      };
      recorder.start(1000);
      recordingTimerRef.current = window.setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
        setIsRecording(false);
        setRecordingError('Voice recordings are limited to five minutes.');
      }, 5 * 60 * 1000);
      setIsRecording(true);
    } catch {
      recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
      recordingStreamRef.current = null;
      setRecordingError('Microphone unavailable. Upload an audio file instead.');
    }
  };
  useEffect(() => () => {
    if (recordingTimerRef.current !== null) window.clearTimeout(recordingTimerRef.current);
    const recorder = recorderRef.current;
    if (recorder) {
      recorder.onstop = null;
      if (recorder.state !== 'inactive') recorder.stop();
    }
    recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);
  const textareaKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); if (sendEnabled) sendFromComposer(); }
  };
  const assetUrl = (asset: ChatMediaAsset) => getGetAiMediaAssetUrl(asset.id);
  return <>
    <div className="chat-scroll" ref={chatScrollRef} data-testid="chat-message-region">
      <div className="chat-content">
        {conversationId && <div className="page-header" style={{ marginBottom: 16 }}><div><h1 style={{ fontSize: 20, marginBottom: 3 }}>{conversation?.title ?? 'Conversation'}</h1><p>Messages are saved to your private workspace.</p></div></div>}
        {optimisticTurnInOtherConversation && <div className="chat-access-notice" role="status">
          <span>{optimisticTurn.status === 'failed' ? 'A previous message needs attention.' : `${optimisticTurn.modelName} is still responding.`}</span>
          <button type="button" className="button-quiet" onClick={onReturnToOptimisticTurn}>Open response</button>
        </div>}
        {messagesLoading && !visibleOptimisticTurn ? <LoadingRows /> : messagesError && !visibleOptimisticTurn ? <div className="empty-state"><MessageSquare size={22} /><h2>Could not load this conversation</h2><p>Conversation messages could not be retrieved.</p><button className="button-small" onClick={onRetryMessages}>Retry</button></div> : messages.length || visibleOptimisticTurn ? <>
          {messages.map((message) =>
          <article className="message" key={message.id} data-testid={`message-${message.id}`}>
            <div className="message-avatar" aria-hidden="true">
              {message.role === 'assistant'
                ? <Bot size={15} />
                : userAvatarUrl
                  ? <img src={userAvatarUrl} alt="" />
                  : <UserRound size={15} />}
            </div>
            <div className="message-body">
              <div className="message-heading"><span>{message.role === 'assistant' ? models.find((model) => model.id === message.modelId)?.name ?? 'Cognisec AI' : userDisplayName}</span><span className="message-meta">{formatUtcTimestamp(message.createdAt)}</span></div>
              <div className={`message-text ${message.role === 'user' ? 'user-text' : ''}`}>{message.content}</div>
              {!!message.media?.length && <div className="message-media">
                {message.media.map((asset) => asset.kind === 'image'
                  ? <a key={asset.id} className="message-image-link" href={assetUrl(asset)} target="_blank" rel="noreferrer"><img src={assetUrl(asset)} alt={asset.fileName} loading="lazy" /></a>
                  : asset.kind === 'video'
                    ? <video key={asset.id} className="message-video" controls preload="metadata" src={assetUrl(asset)} aria-label={asset.fileName} />
                    : <audio key={asset.id} className="message-audio" controls preload="metadata" src={assetUrl(asset)} aria-label={asset.fileName} />)}
              </div>}
              {message.role === 'assistant' && message.content.length > 0 && message.content.length <= 5000
                && !message.media?.some((asset) => asset.kind === 'audio')
                && <button type="button" className="read-aloud-button" onClick={() => onReadAloud(message.id)} disabled={mediaBusy || !aiAllowed || !selectedSpeechModel} aria-label="Read this response aloud"><Volume2 size={13} /> Read aloud</button>}
            </div>
          </article>
          )}
          {visibleOptimisticTurn && <>
            <article className="message" data-testid="optimistic-user-message">
              <div className="message-avatar" aria-hidden="true">
                {userAvatarUrl ? <img src={userAvatarUrl} alt="" /> : <UserRound size={15} />}
              </div>
              <div className="message-body">
                <div className="message-heading"><span>{userDisplayName}</span><span className="message-meta">{formatUtcTimestamp(visibleOptimisticTurn.createdAt)}</span></div>
                <div className="message-text user-text">{visibleOptimisticTurn.content || (visibleOptimisticTurn.media.length ? 'Shared media' : '')}</div>
                {!!visibleOptimisticTurn.media.length && <div className="message-media">
                  {visibleOptimisticTurn.media.map((asset) => asset.kind === 'image'
                    ? <a key={asset.id} className="message-image-link" href={assetUrl(asset)} target="_blank" rel="noreferrer"><img src={assetUrl(asset)} alt={asset.fileName} loading="lazy" /></a>
                    : asset.kind === 'video'
                      ? <video key={asset.id} className="message-video" controls preload="metadata" src={assetUrl(asset)} aria-label={asset.fileName} />
                      : <audio key={asset.id} className="message-audio" controls preload="metadata" src={assetUrl(asset)} aria-label={asset.fileName} />)}
                </div>}
              </div>
            </article>
            <article className="message" data-testid="optimistic-assistant-response" aria-live="polite">
              <div className="message-avatar" aria-hidden="true"><Bot size={15} /></div>
              <div className="message-body">
                <div className="message-heading"><span>{visibleOptimisticTurn.modelName}</span><span className="message-meta">{formatUtcTimestamp(visibleOptimisticTurn.createdAt)}</span></div>
                {visibleOptimisticTurn.status === 'responding'
                  ? <div className="message-text pending-response" role="status"><LoaderCircle size={14} className="auth-spinner" /> {visibleOptimisticTurn.modelName} is responding…</div>
                  : <div className="pending-response-error" role="alert">
                    <p>{visibleOptimisticTurn.error ?? 'The response could not be completed.'}</p>
                    <div className="pending-response-actions">
                      <button type="button" className="button-small" onClick={onRetryOptimisticTurn}>Retry</button>
                      <button type="button" className="button-quiet" onClick={onEditOptimisticTurn}>Edit message</button>
                    </div>
                  </div>}
              </div>
            </article>
          </>}
        </> : <div className="welcome">
          <div className="welcome-mark"><Bot size={21} /></div>
          <h1>How can I help?</h1>
          <p>Choose an AI model and start a conversation. Use Cognisec for research, coding, analysis, and everyday tasks.</p>
          {modelsLoading ? <div style={{ width: 'min(100%, 420px)', marginTop: 22 }}><div className="skeleton" /></div> : modelsError ? <div className="context-empty" style={{ marginTop: 18 }}>The available model catalog could not be loaded. Retry from the Models page.</div> : models.length > 0 && <div className="suggestions">
            {['Analyze a smart contract', 'Help me write code', 'Explain a technical concept', 'Research a topic'].map((prompt) => <button className="suggestion" key={prompt} onClick={() => setDraft(prompt)} disabled={preview}>{prompt}</button>)}
          </div>}
        </div>}
      </div>
    </div>
    {sendError && <div className="alert-error" role="alert">{sendError} <button className="button-quiet" onClick={onRetrySend}>Retry</button></div>}
    {aiAccessNotice && <div className="chat-access-notice" role={aiAccessError ? 'alert' : 'status'}>
      <span>{aiAccessNotice}</span>
      {aiAccessError
        ? <button type="button" className="button-quiet" onClick={onRetryAiAccess}>Retry status</button>
        : <Link href={aiAccessHref}>{aiAccessAction}</Link>}
    </div>}
    <div className="composer-wrap">
      {showModeCards && <div className="chat-mode-rail" id="chat-mode-rail" role="group" aria-label="Choose a chat mode">
        {chatModeCards.map(({ mode, title, description }) => (
          <button
            type="button"
            key={mode}
            className={`chat-mode-card ${chatMode === mode ? 'active' : ''}`}
            aria-label={`${title}. ${description}`}
            aria-pressed={chatMode === mode}
            data-testid={`chat-mode-${mode}`}
            onClick={() => { setChatMode(mode); setModePickerOpen(false); }}
            disabled={preview}
          >
            <span className="chat-mode-card-copy">
              <span className="chat-mode-card-title">{title}</span>
              <span className="chat-mode-card-description">{description}</span>
            </span>
            <ChatModeArtwork mode={mode} />
            {chatMode === mode && <span className="chat-mode-card-active"><span />Active</span>}
          </button>
        ))}
      </div>}
      {chatMode === 'chat' && <div className="chat-attach-toolbar">
        <div className="chat-attach-buttons" role="group" aria-label="Add media">
          <button type="button" className="media-icon-button" title="Attach an image" aria-label="Attach an image" onClick={() => openMediaInput('image', () => imageInput.current?.click())} disabled={preview || mediaBusy || pendingMedia.length >= 4}><ImagePlus size={16} /></button>
          <button type="button" className="media-icon-button" title="Attach a video" aria-label="Attach a video" onClick={() => openMediaInput('video', () => videoInput.current?.click())} disabled={preview || mediaBusy || pendingMedia.length >= 4}><Video size={16} /></button>
          <button type="button" className={`media-icon-button ${isRecording ? 'recording' : ''}`} title={isRecording ? 'Stop voice recording' : 'Record a voice message'} aria-label={isRecording ? 'Stop voice recording' : 'Record a voice message'} aria-pressed={isRecording} onClick={() => isRecording ? void toggleVoiceRecording() : openMediaInput('audio', () => void toggleVoiceRecording())} disabled={preview || mediaBusy || pendingMedia.length >= 4}>
            {isRecording ? <span className="recording-indicator" /> : <Mic size={16} />}
          </button>
          <button type="button" className="media-icon-button" title="Upload an audio file" aria-label="Upload an audio file" onClick={() => openMediaInput('audio', () => audioInput.current?.click())} disabled={preview || mediaBusy || pendingMedia.length >= 4}><AudioLines size={16} /></button>
          <input ref={imageInput} hidden type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple onChange={(event) => { onAddMedia(event.currentTarget.files); event.currentTarget.value = ''; }} />
          <input ref={videoInput} hidden type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(event) => { onAddMedia(event.currentTarget.files); event.currentTarget.value = ''; }} />
          <input ref={audioInput} hidden type="file" accept="audio/mpeg,audio/mp4,audio/wav,audio/webm,audio/ogg" onChange={(event) => { onAddMedia(event.currentTarget.files); event.currentTarget.value = ''; }} />
        </div>
      </div>}
      {mediaUploadReadyKind ? <div className="media-catalog-note" role="status">A compatible {mediaUploadReadyKind} model is selected. Tap its media icon again to attach.</div> : null}
      {isRecording && <div className="recording-note" role="status"><span className="recording-indicator" /> Recording voice… Select the microphone again to stop.</div>}
      {recordingError && <div className="recording-feedback" role="status">{recordingError}</div>}
      {!!pendingMedia.length && <div className="pending-media-list" aria-label="Attachments">
        {pendingMedia.map((asset) => <div className="pending-media-chip" key={asset.id}>
          {asset.kind === 'image' ? <ImagePlus size={13} /> : asset.kind === 'video' ? <Video size={13} /> : <Mic size={13} />}
          <span>{asset.fileName}</span>
          <button type="button" aria-label={`Remove ${asset.fileName}`} onClick={() => onRemoveMedia(asset.id)} disabled={mediaUploading}><X size={13} /></button>
        </div>)}
      </div>}
      {chatMode !== 'chat' && pendingMedia.length > 0 && <div className="media-catalog-note" role="status">
        Chat attachments are not used for image, video, or voice generation. Remove them or switch to Chat.
      </div>}
      {chatMode === 'chat' && pendingMedia.length > 0 && <div className={`media-catalog-note ${chatModelsForAttachments.length ? '' : 'error'}`} role="status">
        {chatModelsForAttachments.length
          ? attachmentModelSelected
            ? `${attachmentLabel} input · ${selectedModelObj?.name ?? 'Compatible model'} selected.`
            : `${attachmentLabel} input · Select a compatible model to enable sending.`
          : `No available model supports all required inputs: ${requiredModelCapabilities.join(', ')}.`}
      </div>}
      {chatMode !== 'chat' && <div className="media-generation-controls">
        {mediaCatalogLoading
          ? <span className="media-catalog-note">Loading media options…</span>
          : mediaCatalogError
            ? <span className="media-catalog-note error">Media options are unavailable. Choose a model above after the catalog loads.</span>
            : chatMode === 'speech' && !speechModels.length
              ? <span className="media-catalog-note">No voice models are available right now.</span>
              : chatMode !== 'speech' && !mediaModels.length
                ? <span className="media-catalog-note">No {chatMode} models are available right now.</span>
            : chatMode === 'speech'
              ? selectedSpeechModel && <>
                <label>Voice
                  <select value={speechVoiceId} onChange={(event) => setSpeechVoiceId(event.target.value)} disabled={!mediaCatalog?.speechVoices.length || mediaBusy}>
                    {mediaCatalog?.speechVoices.map((voice) => <option value={voice.id} key={voice.id}>{voice.name}</option>)}
                  </select>
                </label>
              </>
              : selectedMediaModel && <>
              <label>Quality and price
                <select value={selectedOption ? `${selectedOption.quality ?? ''}|${selectedOption.option}` : ''} onChange={(event) => setMediaOptionKey(event.target.value)} disabled={!selectedOption || mediaBusy}>
                  {selectedMediaModel?.options.map((option) => {
                    const key = `${option.quality ?? ''}|${option.option}`;
                    return <option value={key} key={key}>{[option.quality, option.option !== 'default' ? option.option : null].filter(Boolean).join(' · ') || 'Standard'} · $${option.estimatedUsd.toFixed(4)}</option>;
                  })}
                </select>
              </label>
            </>}
      </div>}
      <div className="composer">
        <textarea aria-label={chatMode === 'speech' ? 'Text to speak' : chatMode === 'chat' ? 'Message' : 'Generation prompt'} placeholder={chatMode === 'image' ? 'Describe the image you want to create…' : chatMode === 'video' ? 'Describe the video you want to create…' : chatMode === 'speech' ? 'Write the text you want spoken…' : selectedModelObj ? `Message ${selectedModelObj.name}…` : 'Select an available model to begin…'} rows={1} maxLength={chatMode === 'chat' ? 50000 : 5000} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={textareaKey} disabled={preview || (chatMode === 'chat' && !selectedModelObj) || sending || mediaBusy} data-testid="input-chat-message" />
        <button type="button" className="send-button" aria-label={sending || mediaBusy ? 'Processing request' : chatMode === 'image' ? 'Create image' : chatMode === 'video' ? 'Create video' : chatMode === 'speech' ? 'Create voice' : 'Send message'} title={chatMode === 'image' ? 'Create image' : chatMode === 'video' ? 'Create video' : chatMode === 'speech' ? 'Create voice' : 'Send message'} onClick={sendFromComposer} disabled={!sendEnabled} data-testid="button-send-message">{sending || mediaBusy ? <span className="status-dot" /> : chatMode === 'image' || chatMode === 'video' ? <Sparkles size={16} /> : chatMode === 'speech' ? <AudioLines size={16} /> : <Send size={16} />}</button>
      </div>
      <div className="disclaimer">{chatMode === 'chat'
        ? `${selectedModelObj ? `Using ${selectedModelObj.name}. ` : 'Select an available model. '}${pendingMedia.length ? 'Audio and video attachments are transcribed; video frames are shared with the selected model. ' : ''}AI responses may be inaccurate. Verify important information.`
        : chatMode === 'speech'
          ? `Voice generation uses your shared AI credit. ${selectedSpeechModel ? `Estimated cost: $${((draft.trim().length / 1000) * selectedSpeechModel.pricePerThousandCharacters).toFixed(4)}.` : ''}`
        : `${chatMode === 'image' ? 'Image' : 'Video'} generation uses your shared AI credit. ${selectedOption ? `Estimated cost: $${selectedOption.estimatedUsd.toFixed(4)}.` : ''}`}</div>
    </div>
  </>;
}

function PageRouter(props: {
  path: string;
  preview: boolean;
  modelCatalogCount: number;
  capabilities?: { ai: { configured: boolean; provider: string }; financial: { bunker: boolean; swaps: boolean; assets: boolean; billing: boolean } };
  capsLoading: boolean;
  capsError: boolean;
  retryCapabilities: () => void;
  models: { id: string; name: string; provider: string | null; contextLength: number | null; promptPricePerMillion: number | null; completionPricePerMillion: number | null; capabilities: string[] }[];
  modelsLoading: boolean;
  modelsError: boolean;
  retryModels: () => void;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  leftOpen: boolean;
  rightOpen: boolean;
  setLeftOpen: (value: boolean) => void;
  setRightOpen: (value: boolean) => void;
  focusMode: boolean;
  setFocusMode: (value: boolean) => void;
}) {
  const { path, preview, modelCatalogCount, capabilities, capsLoading, capsError, retryCapabilities, models, modelsLoading, modelsError, retryModels, theme, setTheme, leftOpen, rightOpen, setLeftOpen, setRightOpen, focusMode, setFocusMode } = props;
  return <div className="page-scroll"><div className="page-content">
    {path === '/feed' && <SocialFeedPage previewMode={preview} />}
    {path === '/models' && <ModelsPage models={models} catalogCount={modelCatalogCount} loading={modelsLoading} error={modelsError} retry={retryModels} capabilities={capabilities} />}
    {path === '/bunker' && <DualBunkerPage preview={preview} />}
    {path === '/swap' && <DefiSwapPage preview={preview} />}
    {path === '/assets' && <DefiAssetsPage preview={preview} />}
    {path === '/activity' && <FinancialPage kind="activity" capabilities={capabilities} loading={capsLoading} error={capsError} retry={retryCapabilities} />}
    {path === '/security' && <SecurityPage capabilities={capabilities} loading={capsLoading} error={capsError} retry={retryCapabilities} />}
    {path === '/settings' && <><SettingsPage theme={theme} setTheme={setTheme} leftOpen={leftOpen} rightOpen={rightOpen} setLeftOpen={setLeftOpen} setRightOpen={setRightOpen} focusMode={focusMode} setFocusMode={setFocusMode} /><div className="social-settings-wrap"><PageHeader title="Agent identity" subtitle="Choose how your agent appears and what activity may be shown publicly." /><SocialSettingsPanel /></div></>}
  </div></div>;
}

function ModelsPage({ models, catalogCount, loading, error, retry, capabilities }: { models: { id: string; name: string; provider: string | null; contextLength: number | null; promptPricePerMillion: number | null; completionPricePerMillion: number | null; capabilities: string[] }[]; catalogCount: number; loading: boolean; error: boolean; retry: () => void; capabilities?: { ai: { configured: boolean; provider: string } } }) {
  const [search, setSearch] = useState('');
  const filtered = models.filter((model) => `${model.name} ${model.id} ${model.capabilities.join(' ')}`.toLowerCase().includes(search.toLowerCase()));
  return <>
    <PageHeader title="AI Models" subtitle={loading ? 'Loading the model catalog…' : error ? 'The model catalog is unavailable.' : `${catalogCount.toLocaleString()} models returned by the live catalog. Browse capabilities, context windows, and pricing.`} />
    {capabilities && !capabilities.ai.configured && <div className="notice">The AI model catalog is temporarily unavailable.</div>}
    <label className="searchbox" style={{ maxWidth: 360, marginBottom: 14 }}><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search models" placeholder="Search available models" data-testid="input-search-models" /></label>
    {loading ? <LoadingRows /> : error ? <RetryState title="Catalog unavailable" description="The live model catalog could not be retrieved." onRetry={retry} /> :
      filtered.length ? <div className="model-list">{filtered.map((model) => <div className="model-row" key={model.id} data-testid={`model-row-${model.id}`}>
        <div><div className="model-name">{model.name}</div><div className="model-sub">{model.id}</div></div>
        <div><div className="model-sub">Context</div><div className="model-name">{model.contextLength == null ? 'Not provided' : model.contextLength.toLocaleString()}</div></div>
        <div><div className="model-sub">Pricing per 1M tokens</div><div className="model-name">{model.promptPricePerMillion == null && model.completionPricePerMillion == null ? 'Not provided' : `Input ${model.promptPricePerMillion ?? '—'} · Output ${model.completionPricePerMillion ?? '—'}`}</div></div>
        <div className="tag-list">{model.capabilities.length ? model.capabilities.map((capability) => <span className="tag" key={capability}>{capability}</span>) : <span className="model-sub">Details unavailable</span>}</div>
      </div>)}</div> : <EmptyState icon={<Bot size={22} />} title={search ? 'No matching models' : 'No models available'} text={search ? 'Try a different search term.' : 'The connected provider did not return any available models.'} />}
  </>;
}

async function copyAddress(address: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(address);
      return;
    } catch {
      // Fall back for browsers that expose the API but deny clipboard access.
    }
  }
  const input = document.createElement('textarea');
  input.value = address;
  input.setAttribute('readonly', '');
  input.style.position = 'fixed';
  input.style.opacity = '0';
  document.body.appendChild(input);
  input.select();
  const copied = document.execCommand('copy');
  input.remove();
  if (!copied) throw new Error('Clipboard access is unavailable.');
}

function BunkerAddressRow({
  label,
  address,
  status,
  target,
  assets,
  assetsLoading,
}: {
  label: string;
  address: string | null | undefined;
  status?: string;
  target: 'AI Bunker' | 'DeFi Bunker';
  assets: DefiBunkerAsset[];
  assetsLoading: boolean;
}) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const copy = async () => {
    if (!address) return;
    try {
      await copyAddress(address);
      setCopyState('copied');
    } catch {
      setCopyState('error');
    }
    window.setTimeout(() => setCopyState('idle'), 1800);
  };
  return (
    <div className="bunker-address-row">
      <div className="bunker-address-value">
        <strong>{label}</strong>
        <code>{address ?? 'Address not available'}</code>
      </div>
      <div className="bunker-address-actions">
        {status && <span className="bunker-address-status">{status}</span>}
        {address && <>
          <BunkerDepositAction target={target} address={address} assets={assets} loading={assetsLoading} />
          <button type="button" onClick={copy} aria-label={`Copy ${label}`}>
            {copyState === 'copied' ? <Check size={14} /> : <Copy size={14} />}
            {copyState === 'copied' ? 'Copied' : copyState === 'error' ? 'Copy failed' : 'Copy'}
          </button>
          <a href={`https://robin.etherscan.io/address/${address}`} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={14} /> Explorer
          </a>
        </>}
      </div>
    </div>
  );
}

function DualBunkerPage({ preview = false }: { preview?: boolean }) {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const setupQuery = useGetBunkerSetup({
    query: { enabled: !preview, queryKey: getGetBunkerSetupQueryKey(), staleTime: 15_000 },
  });
  const profileQuery = useGetSocialProfile({
    query: { enabled: !preview && setupQuery.data?.status === 'active', queryKey: getGetSocialProfileQueryKey() },
  });
  useEffect(() => {
    if (setupQuery.data?.status === 'active' && profileQuery.data?.onboardingRequired) {
      setLocation('/agent-setup');
    }
  }, [profileQuery.data?.onboardingRequired, setLocation, setupQuery.data?.status]);
  const createSetup = useCreateBunkerSetup({
    mutation: {
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetBunkerSetupQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetAiBillingStatusQueryKey() }),
        ]);
      },
      onError: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetBunkerSetupQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetAiBillingStatusQueryKey() }),
        ]);
      },
    },
  });
  const setup = setupQuery.data;
  const depositAssetsQuery = useGetDefiBunker({
    query: {
      queryKey: getGetDefiBunkerQueryKey(),
      enabled: !preview && setup?.status === 'active',
      staleTime: 20_000,
    },
  });
  const depositAssets = depositAssetsQuery.data?.assets ?? [];
  const walletStatus = setupQuery.isLoading
    ? 'Checking wallet status…'
    : setup?.status === 'not_started'
      ? 'No wallet has been generated.'
      : setup?.status
        ? setup.status.replaceAll('_', ' ')
        : 'Status unavailable';
  const handleCreateBunker = () => {
    if (preview) return;
    createSetup.mutate({ data: { acknowledgeCustody: true } });
  };
  if (preview) return <section className="availability-card bunker-setup-panel" aria-labelledby="bunker-setup-title">
    <div className="availability-top"><div className="availability-icon"><WalletCards size={19} /></div><div><h2 id="bunker-setup-title">Dual Bunkers</h2><span>Private account wallets</span></div></div>
    <div className="defi-preview-notice" role="note"><ShieldCheck size={19} /><div><strong>GitHub sign-in required</strong><p>Live Bunker status, deposit addresses, asset eligibility, and account controls are private. Sign in to create or inspect your AI Bunker and DeFi Bunker. This preview does not create wallets or display account data.</p></div></div>
    <div className="info-grid">
      <div className="info-box"><h3>AI Bunker</h3><p>A dedicated account wallet for AI credit and usage. Its status and address are shown only after GitHub sign-in.</p></div>
      <div className="info-box"><h3>DeFi Bunker</h3><p>A dedicated account wallet for supported assets and private swap authorization. Live assets and balances require sign-in.</p></div>
    </div>
  </section>;
  return (
    <section className="availability-card bunker-setup-panel" aria-labelledby="bunker-setup-title">
      <div className="availability-top">
        <div className="availability-icon"><WalletCards size={19} /></div>
        <div>
          <h2 id="bunker-setup-title">Create Bunker</h2>
        </div>
      </div>
      <div className="bunker-wallet-status">
        <span className="bunker-wallet-status-label">Wallet status</span>
        <strong className="bunker-wallet-status-value">{walletStatus}</strong>
      </div>
      <p className="bunker-setup-description">
        Create a dedicated wallet for your Cognisec account to access AI Bunker and DeFi Bunker.
      </p>
      {setupQuery.isError && <div className="auth-error" role="alert">Wallet status could not be loaded. No wallet was created.</div>}
      {setup?.status === 'not_started' && !setup.canCreate && (
        <div className="auth-error" role="status">Bunker setup is temporarily unavailable.</div>
      )}
      {setup?.status === 'active' && (
        <p className="bunker-deposit-help">Deposit supported assets directly to the matching Bunker address below.</p>
      )}
      {setup?.status === 'active' && (
        <BunkerAddressRow label="AI Bunker deposit address" address={setup.aiBunkerAddress} status="Active" target="AI Bunker" assets={depositAssets} assetsLoading={depositAssetsQuery.isLoading} />
      )}
      {setup?.status === 'active' && (
        <BunkerAddressRow label="DeFi Bunker deposit address" address={setup.defiBunkerAddress} status="Active" target="DeFi Bunker" assets={depositAssets} assetsLoading={depositAssetsQuery.isLoading} />
      )}
      {createSetup.isError && <div className="auth-error" role="alert">Wallet creation failed. Please try again.</div>}
      {setup?.status === 'not_started' && (
        <div className="bunker-setup-actions">
          <button
            className="github-button github-button-compact"
            type="button"
            disabled={!setup.canCreate || createSetup.isPending}
            onClick={handleCreateBunker}
          >
            {createSetup.isPending ? 'Creating wallet…' : 'Create Bunker'}
          </button>
        </div>
      )}
    </section>
  );
}

type FinancialKind = 'bunker' | 'swap' | 'assets' | 'activity';
function FinancialPage({ kind, capabilities, loading, error, retry }: { kind: FinancialKind; capabilities?: { financial: { bunker: boolean; swaps: boolean; assets: boolean; billing: boolean } }; loading: boolean; error: boolean; retry: () => void }) {
  const configs = {
    bunker: { title: 'Bunker', subtitle: 'Manage your personal Bunker for supported onchain assets.', icon: WalletCards, cap: 'bunker' as const, unavailable: 'Sign in with GitHub to view your Bunker balances and supported operations.', available: 'Bunker services are live. Connect your account to review balances and supported actions.' },
    swap: { title: 'Private Swap', subtitle: 'Review a live quote and authorize supported swaps from your personal Bunker.', icon: ArrowDownUp, cap: 'swaps' as const, unavailable: 'Sign in with GitHub to load your Bunker and request a live quote.', available: 'Live quotes, routes, and user-authorized swaps are available for supported assets.' },
    assets: { title: 'Digital Assets', subtitle: 'Review supported assets and live balances held in your Bunker.', icon: Database, cap: 'assets' as const, unavailable: 'Sign in with GitHub to view your supported assets and Bunker balances.', available: 'Supported assets and live Bunker balances are available in your account.' },
    activity: { title: 'Activity', subtitle: 'Public Cognisec community activity is shared in the Agent Feed.', icon: Activity, cap: null, unavailable: 'Open Agent Feed to view public community activity.', available: 'Open Agent Feed to view public community activity.' },
  };
  const item = configs[kind];
  const Icon = item.icon;
  const available = kind === 'activity' ? false : !!capabilities?.financial[item.cap!];
  return <>
    <PageHeader title={item.title} subtitle={item.subtitle} />
    {loading ? <LoadingRows /> : error ? <RetryState title="Service status unavailable" description="We could not verify feature availability. No financial action is enabled." onRetry={retry} /> :
      <div className="availability-card">
        <div className="availability-top"><div className="availability-icon"><Icon size={19} /></div><div><h2>{kind === 'bunker' ? (available ? 'Bunker services live' : 'Connect your Bunker') : kind === 'swap' ? (available ? 'Private Swap live' : 'Connect to Private Swap') : kind === 'assets' ? (available ? 'Live asset inventory' : 'Connect to your assets') : 'Agent Feed'}</h2><span>Current account view</span></div></div>
        <p>{available ? item.available : item.unavailable}</p>
      </div>}
    {kind === 'bunker' && <div className="info-grid">
      <div className="info-box"><h3>Bunker assets</h3><p>Live token balances are shown separately from AI credit.</p></div>
      <div className="info-box"><h3>Cognisec Credit</h3><p>AI trial credit and paid AI balance remain separate from token balances.</p></div>
    </div>}
    {kind === 'swap' && <div className="info-grid">
      <div className="info-box"><h3>Quote</h3><p>Review live quotes and minimum received values for supported assets.</p></div>
      <div className="info-box"><h3>Execution</h3><p>Authorize the exact operation from your personal Bunker.</p></div>
    </div>}
    {kind === 'assets' && <div className="info-box"><h3>Asset verification</h3><p>Supported assets are identified by verified contract and network details.</p></div>}
  </>;
}

function SecurityPage({ capabilities, loading, error, retry }: { capabilities?: { ai: { configured: boolean; provider: string }; financial: { bunker: boolean; swaps: boolean; assets: boolean; billing: boolean } }; loading: boolean; error: boolean; retry: () => void }) {
  return <>
    <PageHeader title="Security" subtitle="Review GitHub account access, Bunker authorization, and supported transaction controls." />
    {loading ? <LoadingRows /> : error ? <RetryState title="Security status unavailable" description="We could not retrieve the current service configuration." onRetry={retry} /> : <div className="info-grid">
      <div className="info-box"><h3><LockKeyhole size={15} style={{ verticalAlign: 'middle', marginRight: 7, color: 'hsl(var(--primary))' }} />Account access</h3><p>Authentication is managed by the configured identity provider. This page does not expose credentials or private authorization material.</p></div>
      <div className="info-box"><h3><KeyRound size={15} style={{ verticalAlign: 'middle', marginRight: 7, color: 'hsl(var(--primary))' }} />Financial authorization</h3><p>Signing in does not authorize transfers by itself. Review every destination and amount, then approve the exact operation from your personal Bunker.</p></div>
      <div className="info-box"><h3><Bot size={15} style={{ verticalAlign: 'middle', marginRight: 7, color: 'hsl(var(--primary))' }} />AI service</h3><p>{capabilities?.ai.configured ? 'Available through supported models.' : 'The AI model catalog is temporarily unavailable.'}</p></div>
      <div className="info-box"><h3><FileLock2 size={15} style={{ verticalAlign: 'middle', marginRight: 7, color: 'hsl(var(--primary))' }} />Workspace capabilities</h3><p>Supported AI and DeFi features use live integrations. Onchain activity remains publicly observable.</p></div>
    </div>}
  </>;
}

function SettingsPage(props: { theme: 'light' | 'dark'; setTheme: (theme: 'light' | 'dark') => void; leftOpen: boolean; rightOpen: boolean; setLeftOpen: (value: boolean) => void; setRightOpen: (value: boolean) => void; focusMode: boolean; setFocusMode: (value: boolean) => void }) {
  const { theme, setTheme, leftOpen, rightOpen, setLeftOpen, setRightOpen, focusMode, setFocusMode } = props;
  const qc = useQueryClient();
  const [billingConsent, setBillingConsent] = useState(false);
  const [billingActionError, setBillingActionError] = useState('');
  const billingQuery = useGetAiBillingStatus({
    query: { queryKey: getGetAiBillingStatusQueryKey() },
  });
  const enableBilling = useEnableAiBilling();
  const disableBilling = useDisableAiBilling();
  const retryBilling = useRetryAiBillingSettlement();
  const refreshBilling = () => qc.invalidateQueries({ queryKey: getGetAiBillingStatusQueryKey() });
  const billingAction = (action: 'enable' | 'disable' | 'retry') => {
    setBillingActionError('');
    const options = {
      onSuccess: () => {
        setBillingConsent(false);
        void refreshBilling();
      },
      onError: (error: Error) => setBillingActionError(error.message || 'The billing setting could not be updated.'),
    };
    if (action === 'enable') {
      enableBilling.mutate({ data: { acknowledgeAutoDebit: true } }, options);
    } else if (action === 'disable') {
      disableBilling.mutate(undefined, options);
    } else {
      retryBilling.mutate(undefined, options);
    }
  };
  const authAccountQuery = useGetAuthAccount({
    query: { queryKey: getGetAuthAccountQueryKey() },
  });
  return <>
    <PageHeader title="Settings" subtitle="Control the appearance and workspace layout on this device." />
    <div className="availability-card">
      <h2 style={{ fontSize: 14, margin: '0 0 5px' }}>Appearance</h2>
      <div className="settings-row"><div><strong>Theme</strong><small>Your preference is saved on this device.</small></div><button className="button-small" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} data-testid="button-theme-setting">{theme === 'light' ? <><Moon size={13} /> Dark</> : <><Sun size={13} /> Light</>}</button></div>
    </div>
    <div className="availability-card">
      <h2 style={{ fontSize: 14, margin: '0 0 5px' }}>Workspace layout</h2>
      <div className="settings-row"><div><strong>Navigation sidebar</strong><small>{leftOpen ? 'Expanded' : 'Collapsed'}</small></div><button className="button-small" onClick={() => setLeftOpen(!leftOpen)}>{leftOpen ? 'Collapse' : 'Restore'}</button></div>
      <div className="settings-row"><div><strong>Context sidebar</strong><small>{rightOpen ? 'Expanded' : 'Collapsed'}</small></div><button className="button-small" onClick={() => setRightOpen(!rightOpen)}>{rightOpen ? 'Collapse' : 'Restore'}</button></div>
      <div className="settings-row"><div><strong>Focus mode</strong><small>Hide sidebars for a wider workspace.</small></div><button className="button-small" onClick={() => {
        const next = !focusMode;
        setFocusMode(next);
        if (next) { setLeftOpen(false); setRightOpen(false); }
        else { setLeftOpen(true); setRightOpen(true); }
      }}>{focusMode ? 'Exit focus' : 'Enter focus'}</button></div>
    </div>
    <div className="availability-card" data-testid="ai-billing-settings">
      <h2 style={{ fontSize: 14, margin: '0 0 5px' }}>AI usage billing</h2>
      {billingQuery.isLoading ? <p>Checking your AI Bunker billing status…</p> : billingQuery.isError ? <p role="alert">AI billing status is temporarily unavailable. Refresh this section to try again.</p> : <>
        <p>
          {billingQuery.data?.enabled
            ? `Automatic billing is enabled. Charges settle from your AI Bunker after they reach $2, with a $${billingQuery.data.dailyCapUsd} daily usage cap.`
            : billingQuery.data?.status === 'setup_required'
              ? 'Activate your AI Bunker before enabling automatic AI billing.'
              : 'Automatic AI billing is off. Paid AI requests are unavailable until you opt in.'}
        </p>
        <p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>
          Asset priority: USDG, ETH, then other Cognisec-supported assets only when a DexScreener USD price is verified. Prices refresh no more often than every three minutes. The $500 cap is enforced by the billing ledger and per-asset limits are set on-chain.
        </p>
        <div className="settings-row"><div><strong>Today</strong><small>${billingQuery.data?.dailySpentUsd.toFixed(6) ?? '0.000000'} / ${billingQuery.data?.dailyCapUsd ?? 500} used</small></div><div><strong>Accrued</strong><small>${billingQuery.data?.accruedUsd.toFixed(6) ?? '0.000000'} · settlement at $2</small></div></div>
        {billingQuery.data?.notice && <p role="status" style={{ color: 'hsl(var(--primary))' }}>{billingQuery.data.notice}</p>}
        {!billingQuery.data?.enabled && billingQuery.data?.status !== 'setup_required' && <label className="settings-row" style={{ alignItems: 'flex-start' }}>
          <input type="checkbox" checked={billingConsent} onChange={(event) => setBillingConsent(event.target.checked)} />
          <span><strong>Enable automatic AI billing</strong><small>I authorize Cognisec to settle AI usage from my AI Bunker when accrued charges reach $2, using the listed asset priority and within the $500 daily cap.</small></span>
        </label>}
        {billingActionError && <p role="alert">{billingActionError}</p>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 12 }}>
          {!billingQuery.data?.enabled && billingQuery.data?.status !== 'setup_required' && <button className="button-small" type="button" disabled={!billingConsent || enableBilling.isPending} onClick={() => billingAction('enable')}>{enableBilling.isPending ? 'Enabling…' : 'Enable automatic billing'}</button>}
          {billingQuery.data?.enabled && <button className="button-small" type="button" disabled={disableBilling.isPending} onClick={() => billingAction('disable')}>{disableBilling.isPending ? 'Disabling…' : 'Disable automatic billing'}</button>}
          {billingQuery.data?.status === 'topup_required' && <button className="button-small" type="button" disabled={retryBilling.isPending} onClick={() => billingAction('retry')}>{retryBilling.isPending ? 'Checking…' : 'Retry after top-up'}</button>}
        </div>
      </>}
    </div>
    <DeveloperApiSettings />
    <div className="availability-card">
      <h2 style={{ fontSize: 14, margin: '0 0 5px' }}>Account</h2>
      <div className="settings-row"><div><strong>GitHub identity</strong><small>{authAccountQuery.data?.githubUsername ? `@${authAccountQuery.data.githubUsername}` : 'Loading verified identity…'}</small></div></div>
      {authAccountQuery.data && <div className="settings-row"><div><strong>GitHub user ID</strong><small>{authAccountQuery.data.githubUserId}</small></div></div>}
      {authAccountQuery.data?.verifiedEmail && <div className="settings-row"><div><strong>Verified email</strong><small>{authAccountQuery.data.verifiedEmail}</small></div></div>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 12 }}><button className="button-small" type="button" onClick={() => void signOutFromCognisec(qc)}><LogOut size={13} /> Sign out</button></div>
    </div>
  </>;
}

function PageHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return <div className="page-header"><div><h1>{title}</h1><p>{subtitle}</p></div></div>;
}
function EmptyState({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return <div className="empty-state" data-testid="empty-state">{icon}<h2>{title}</h2><p>{text}</p></div>;
}
function RetryState({ title, description, onRetry }: { title: string; description: string; onRetry: () => void }) {
  return <div className="empty-state" role="alert"><Shield size={22} /><h2>{title}</h2><p>{description}</p><button className="button-small" style={{ marginTop: 14 }} onClick={onRetry}>Retry</button></div>;
}

function PublicHome() {
  const [, setLocation] = useLocation();
  return <div className="public-home">
    <PublicHomeArt />
    <main className="public-hero">
      <div className="welcome-mark"><img src={cognisecLogoUrl} alt="" /></div>
      <h1>Private and Secure<br />Intelligence.</h1>
      <p>Access hundreds of AI models, execute blockchain transactions, and trade tokenized stocks when the required services are available, all with privacy and security at the core of every interaction.</p>
      <div className="public-actions"><button className="github-button" onClick={() => setLocation('/sign-in')}><Github size={18} />Continue with GitHub</button></div>
      <div className="public-note"><LockKeyhole size={14} />Private workspace · Verified service availability</div>
    </main>
  </div>;
}

function LoadingSplash({ status }: { status: string }) {
  return <main className="cognisec-splash" role="status" aria-live="polite">
    <div className="splash-content">
      <div className="splash-emblem" aria-hidden="true">
        <span className="splash-ring splash-ring-outer" />
        <span className="splash-ring splash-ring-inner" />
        <span className="splash-orbit-point" />
        <img className="splash-logo" src={cognisecLogoUrl} alt="" />
      </div>
      <h1 className="splash-title">Your secure workspace is getting ready.</h1>
      <p className="splash-copy">
        Access hundreds of AI models, manage digital assets, and explore tokenized equities in one workspace designed with privacy and security at its core.
      </p>
      <div className="splash-load-state">
        <LoaderCircle size={15} aria-hidden="true" />
        <span>{status}</span>
      </div>
      <div className="splash-progress" aria-hidden="true"><span /></div>
    </div>
  </main>;
}

function HomeRedirect() {
  const accountQuery = useGetAuthAccount({
    query: { queryKey: getGetAuthAccountQueryKey(), retry: false },
  });
  if (accountQuery.isLoading) return <LoadingSplash status="Preparing your workspace" />;
  if (accountQuery.data) return <Redirect to="/chat" />;
  return <PublicHome />;
}

function ProtectedWorkspace() {
  const [path] = useLocation();
  const accountQuery = useGetAuthAccount({
    query: {
      queryKey: getGetAuthAccountQueryKey(),
      retry: false,
    },
  });
  const setupQuery = useGetBunkerSetup({
    query: { enabled: !!accountQuery.data },
  });
  const profileQuery = useGetSocialProfile({
    query: {
      queryKey: getGetSocialProfileQueryKey(),
      enabled: !!accountQuery.data && setupQuery.data?.status === 'active',
    },
  });
  if (accountQuery.isLoading) return <LoadingSplash status="Verifying your GitHub identity" />;
  if ((accountQuery.error as { status?: number } | null)?.status === 401) {
    return <Redirect to="/sign-in" />;
  }
  if (accountQuery.isError) return <GithubIdentityErrorView onRetry={() => accountQuery.refetch()} />;
  if (setupQuery.isLoading) return <LoadingSplash status="Checking your Bunker setup" />;
  if (setupQuery.isError) return <GithubIdentityErrorView onRetry={() => setupQuery.refetch()} />;
  const firstRunStep = getFirstRunStep(
    setupQuery.data?.status,
    Boolean(profileQuery.data && !profileQuery.data.onboardingRequired),
  );
  if (firstRunStep === 'bunker' && path !== '/bunker') return <Redirect to="/bunker" />;
  if (setupQuery.data?.status === 'active' && profileQuery.isLoading) return <LoadingSplash status="Preparing your agent identity" />;
  if (setupQuery.data?.status === 'active' && profileQuery.isError) return <GithubIdentityErrorView onRetry={() => profileQuery.refetch()} />;
  if (firstRunStep === 'profile') return <Redirect to="/agent-setup" />;
  return <Workspace />;
}

function ProtectedAgentSetup() {
  const accountQuery = useGetAuthAccount({ query: { queryKey: getGetAuthAccountQueryKey(), retry: false } });
  const bunkerQuery = useGetBunkerSetup({ query: { enabled: !!accountQuery.data } });
  const profileQuery = useGetSocialProfile({ query: { queryKey: getGetSocialProfileQueryKey(), enabled: !!accountQuery.data } });
  if (accountQuery.isLoading || (!!accountQuery.data && (bunkerQuery.isLoading || profileQuery.isLoading))) return <LoadingSplash status="Preparing agent identity" />;
  if ((accountQuery.error as { status?: number } | null)?.status === 401) return <Redirect to="/sign-in" />;
  if (accountQuery.isError) return <GithubIdentityErrorView onRetry={() => accountQuery.refetch()} />;
  if (bunkerQuery.isError) return <GithubIdentityErrorView onRetry={() => bunkerQuery.refetch()} />;
  if (profileQuery.isError) return <GithubIdentityErrorView onRetry={() => profileQuery.refetch()} />;
  const firstRunStep = getFirstRunStep(
    bunkerQuery.data?.status,
    Boolean(profileQuery.data && !profileQuery.data.onboardingRequired),
  );
  if (firstRunStep === 'bunker') return <Redirect to="/bunker" />;
  if (firstRunStep === 'complete') return <Redirect to="/chat" />;
  return <AgentSetupPage />;
}

function GithubSignInPage() {
  const [pending, setPending] = useState(false);
  const errorCode = new URLSearchParams(window.location.search).get('error');
  const error = errorCode === 'github_oauth_published_only'
    ? 'GitHub sign-in is available on the published Cognisec app.'
    : errorCode === 'github_oauth_unavailable'
      ? 'GitHub sign-in is temporarily unavailable. Please try again later.'
      : errorCode
        ? 'GitHub sign-in could not be completed. Confirm that the GitHub OAuth app callback is set to https://app.cognisec.org/api/auth/github/callback, then retry.'
        : '';

  const continueWithGithub = () => {
    if (pending) return;
    setPending(true);
    window.location.assign('/api/auth/github');
  };

  return <div className="auth-view">
    <header className="public-header"><Brand /></header>
    <main className="auth-panel github-auth-panel">
      <img className="github-auth-logo" src={cognisecLogoUrl} alt="Cognisec" />
      <h1>Sign in to Cognisec</h1>
      <p>Continue with your GitHub account to access your private Cognisec workspace.</p>
      <button
        type="button"
        className="github-button github-button-full"
        onClick={continueWithGithub}
        disabled={pending}
        aria-busy={pending}
        data-testid="button-continue-with-github"
      >
        {pending ? <LoaderCircle size={18} className="auth-spinner" /> : <Github size={19} />}
        {pending ? 'Connecting to GitHub…' : 'Continue with GitHub'}
      </button>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <p className="auth-config-note">Cognisec redirects you to GitHub for authorization and never receives your GitHub password.</p>
    </main>
  </div>;
}

function GithubIdentityErrorView({ onRetry }: { onRetry: () => void }) {
  return <div className="auth-view">
    <main className="auth-panel github-auth-panel">
      <img className="github-auth-logo" src={cognisecLogoUrl} alt="Cognisec" />
      <h1>Workspace unavailable</h1>
      <p>Cognisec could not confirm your GitHub session. Your account data has not been changed.</p>
      <div className="auth-error" role="alert">Try again. If this continues, sign in with GitHub again or retry when the account service is available.</div>
      <button type="button" className="button-small" onClick={onRetry}>Retry account check</button>
      <Link href="/sign-in" className="github-button github-button-full"><Github size={18} />Continue with GitHub</Link>
    </main>
  </div>;
}

function BunkerOnboardingPage() {
  return <Redirect to="/bunker" />;
}

function SignUpRedirect() {
  return <Redirect to="/sign-in" />;
}

function AppRoutes() {
  return <RouteBoundary><Switch>
    <Route path="/" component={HomeRedirect} />
    <Route path="/sign-in/*?">{() => <GithubSignInPage />}</Route>
    <Route path="/sign-up/*?" component={SignUpRedirect} />
    <Route path="/feed/:publicId">{(params) => <PublicSocialPostPage publicId={params.publicId} />}</Route>
    <Route path="/onboarding/bunker" component={BunkerOnboardingPage} />
    <Route path="/agent-setup" component={ProtectedAgentSetup} />
    <Route path="/chat" component={ProtectedWorkspace} />
    <Route path="/models" component={ProtectedWorkspace} />
    <Route path="/bunker" component={ProtectedWorkspace} />
    <Route path="/swap" component={ProtectedWorkspace} />
    <Route path="/assets" component={ProtectedWorkspace} />
    <Route path="/activity" component={ProtectedWorkspace} />
    <Route path="/feed" component={ProtectedWorkspace} />
    <Route path="/security" component={ProtectedWorkspace} />
    <Route path="/settings" component={ProtectedWorkspace} />
    <Route><NotFound /></Route>
  </Switch></RouteBoundary>;
}

function RouteBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={basePath}><AppRoutes /></WouterRouter><Toaster /></TooltipProvider></QueryClientProvider>;
}

export default App;
