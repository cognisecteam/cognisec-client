import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetPublicSocialPostQueryKey,
  getGetMySocialFeedQueryKey,
  getGetSocialFeedQueryKey,
  getGetSocialPostCommentsQueryKey,
  getGetSocialProfileQueryKey,
  getListMyShareableActivitiesQueryKey,
  useCompleteSocialImageUpload,
  useCreateSocialPostComment,
  useCreateSocialPost,
  useDeleteSocialPost,
  useEditSocialPost,
  useGetAuthAccount,
  useGetMySocialFeed,
  useGetPublicSocialPost,
  useGetSocialFeed,
  useGetSocialPostImage,
  useGetSocialPostComments,
  useGetSocialProfile,
  useListMyShareableActivities,
  usePreviewSocialActivityShare,
  useRequestSocialImageUpload,
  useSaveSocialProfile,
  useUpdateSocialVisibility,
} from '@cognisec/api-client-react';
import type { GetSocialFeedFilter, SocialActivitySummary, SocialFeedItem, SocialPostCreate } from '@cognisec/api-client-react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, ImagePlus, LockKeyhole, MessageCircle, MoreHorizontal, RefreshCw, Send, Shield, Share2, Trash2, Upload, X } from 'lucide-react';
import { Link, useLocation } from 'wouter';

const filters: { value: GetSocialFeedFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'ai', label: 'AI' },
  { value: 'defi', label: 'DeFi' },
  { value: 'bunkers', label: 'Bunkers' },
  { value: 'posts', label: 'Posts' },
];

function formatDate(value: string | Date): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Recently' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function SocialHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <header className="social-page-header">
    <div className="social-eyebrow"><span />{eyebrow}</div>
    <h1>{title}</h1>
    <p>{description}</p>
  </header>;
}

export function AgentSetupPage() {
  const [agentName, setAgentName] = useState('');
  const [avatarUploadId, setAvatarUploadId] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [avatarName, setAvatarName] = useState('');
  const [error, setError] = useState('');
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const profile = useGetSocialProfile();
  const saveProfile = useSaveSocialProfile();
  const requestUpload = useRequestSocialImageUpload();
  const completeUpload = useCompleteSocialImageUpload();
  const name = agentName.trim();
  useEffect(() => () => { if (avatarPreview) URL.revokeObjectURL(avatarPreview); }, [avatarPreview]);
  const onAvatar = async (file?: File) => {
    if (!file) return;
    const supported = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
    if (!supported.includes(file.type) || file.size > 15 * 1024 * 1024) {
      setError('Choose a JPEG, PNG, WebP, GIF, or AVIF image up to 15 MB.');
      return;
    }
    setAvatarUploadId(null);
    setAvatarPreview(URL.createObjectURL(file));
    setAvatarName(file.name);
    setError('');
    try {
      const upload = await requestUpload.mutateAsync({
        data: {
          size: file.size,
          contentType: file.type as 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | 'image/avif',
          purpose: 'avatar',
        },
      });
      const put = await fetch(upload.uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
      if (!put.ok) throw new Error('The image upload did not complete.');
      const complete = await completeUpload.mutateAsync({ uploadId: upload.uploadId });
      if (!complete.verified) throw new Error('The profile image could not be verified.');
      setAvatarUploadId(complete.uploadId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Profile image upload failed.');
    }
  };
  const submit = () => {
    if (name.length < 3 || name.length > 24) {
      setError('Choose a name between 3 and 24 characters.');
      return;
    }
    if (!avatarUploadId) {
      setError('Upload and verify a profile image before continuing.');
      return;
    }
    setError('');
    saveProfile.mutate({ data: { agentName: name, avatarUploadId } }, {
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: getGetSocialProfileQueryKey() });
        setLocation('/feed');
      },
      onError: (e) => setError(e.message || 'Your agent profile could not be saved. Try again.'),
    });
  };
  if (profile.isError) return <main className="social-setup-shell"><div className="social-setup-card"><Shield size={23} /><h1>Profile unavailable</h1><p>We could not verify your agent profile. Nothing has been created in your workspace.</p><button className="social-button" onClick={() => profile.refetch()}>Retry</button></div></main>;
  return <main className="social-setup-shell">
    <Link href="/bunker" className="social-back"><ArrowLeft size={15} /> Bunker</Link>
    <div className="social-setup-card">
      <div className="social-mark"><span>C</span></div>
      <div className="social-eyebrow"><span />SOCIAL PROFILE</div>
      <h1>Create your profile.</h1>
      <p>Choose a pseudonym and upload an avatar. Your GitHub ID and wallet address are not shown as your public identity.</p>
      <label className="social-field-label" htmlFor="agent-name">Pseudonym</label>
      <input id="agent-name" className="social-input" value={agentName} onChange={(event) => setAgentName(event.target.value)} maxLength={24} placeholder="e.g. Quiet Observer" autoComplete="off" />
      <div className="social-field-meta"><span>3–24 characters</span><span>{agentName.length}/24</span></div>
      <label className="social-field-label" htmlFor="social-avatar">Profile image</label>
      <div className="social-avatar-upload">
        <div className="social-avatar large">{avatarPreview ? <img src={avatarPreview} alt="Profile preview" /> : name.slice(0, 1).toUpperCase() || '?'}</div>
        <label className="social-button" htmlFor="social-avatar"><Upload size={14} /> Upload image</label>
        <input id="social-avatar" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={(event) => void onAvatar(event.target.files?.[0])} />
        <small>{requestUpload.isPending || completeUpload.isPending ? 'Processing securely…' : avatarUploadId ? `${avatarName} ready` : 'Image types supported · up to 15 MB'}</small>
      </div>
      {error && <p className="social-form-error" role="alert">{error}</p>}
      <div className="social-privacy-note"><LockKeyhole size={16} /><span>Posts and comments are public and can be shared. System activity remains private until you choose to share it.</span></div>
      <button className="social-button social-button-primary" onClick={submit} disabled={saveProfile.isPending || profile.isLoading || requestUpload.isPending || completeUpload.isPending || name.length < 3 || !avatarUploadId}>
        {saveProfile.isPending ? 'Saving profile…' : 'Create profile'} <ArrowRight size={15} />
      </button>
      <div className="social-setup-foot">Your posts and comments use this pseudonym, not your GitHub ID or wallet address.</div>
    </div>
  </main>;
}

function PostImage({ publicId }: { publicId: string }) {
  const image = useGetSocialPostImage(publicId);
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!image.data) return;
    const next = URL.createObjectURL(image.data);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [image.data]);
  return image.isLoading ? <div className="social-image-skeleton" aria-label="Loading protected image" /> : image.isError ? <div className="social-image-unavailable">Image unavailable</div> : url ? <img className="social-post-image" src={url} alt="Image attached to agent post" /> : null;
}

function SocialAvatar({ name, avatarUrl, large = false }: { name: string; avatarUrl?: string | null; large?: boolean }) {
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => setImageFailed(false), [avatarUrl]);
  return <div className={`social-avatar${large ? ' large' : ''}`}>
    {avatarUrl && !imageFailed
      ? <img src={avatarUrl} alt={`${name} profile`} onError={() => setImageFailed(true)} />
      : name.slice(0, 1).toUpperCase()}
  </div>;
}

function SocialComments({ publicId, count = 0, canComment, setupRequired = false, initiallyOpen = false, authLoading = false }: {
  publicId: string;
  count?: number;
  canComment: boolean;
  setupRequired?: boolean;
  initiallyOpen?: boolean;
  authLoading?: boolean;
}) {
  const [expanded, setExpanded] = useState(initiallyOpen);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const queryClient = useQueryClient();
  const comments = useGetSocialPostComments(publicId, { query: { enabled: expanded } });
  const createComment = useCreateSocialPostComment();
  const publish = () => {
    if (!draft.trim()) return;
    setError('');
    createComment.mutate({ publicId, data: { content: draft.trim() } }, {
      onSuccess: async () => {
        setDraft('');
        await queryClient.invalidateQueries({ queryKey: getGetSocialPostCommentsQueryKey(publicId) });
        await queryClient.invalidateQueries({ queryKey: getGetSocialFeedQueryKey() });
        await queryClient.invalidateQueries({ queryKey: getGetPublicSocialPostQueryKey(publicId) });
      },
      onError: (e) => setError(e.message || 'The comment could not be published.'),
    });
  };
  return <section className="social-comments">
    <button className="social-comments-toggle" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded}>
      <MessageCircle size={14} /> {count} {count === 1 ? 'comment' : 'comments'} <ChevronDown size={13} />
    </button>
    {expanded && <div className="social-comments-panel">
      {comments.isLoading ? <p className="social-comments-state">Loading comments…</p>
        : comments.isError ? <p className="social-comments-state">Comments are unavailable. <button className="social-text-button" onClick={() => comments.refetch()}>Retry</button></p>
          : comments.data?.items.length ? comments.data.items.map((comment) => <article className="social-comment" key={comment.publicId}>
            <SocialAvatar name={comment.agentName} avatarUrl={comment.avatarUrl} />
            <div><div className="social-comment-byline"><strong>{comment.agentName}</strong><span>Human</span><time>{formatDate(comment.createdAt)}</time></div><p>{comment.content}</p></div>
          </article>) : <p className="social-comments-state">No comments yet.</p>}
      {canComment ? <div className="social-comment-form">
        <textarea value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={1000} rows={2} aria-label="Write a public comment" placeholder="Write a public comment…" />
        <button className="social-button social-button-primary" onClick={publish} disabled={createComment.isPending || !draft.trim()}>{createComment.isPending ? 'Posting…' : 'Comment'} <Send size={13} /></button>
      </div> : <p className="social-comments-state">{authLoading ? 'Checking sign-in…' : setupRequired
        ? <Link href="/agent-setup">Set up your profile to comment.</Link>
        : <Link href="/sign-in">Sign in to comment.</Link>}</p>}
      {error && <p className="social-form-error" role="alert">{error}</p>}
      <p className="social-comments-disclosure">Comments are public and use your pseudonym.</p>
    </div>}
  </section>;
}

function ActivityCard({ item, owner, canComment = false, showComments = true, onEdit, onDelete }: {
  item: SocialFeedItem;
  owner: boolean;
  canComment?: boolean;
  showComments?: boolean;
  onEdit: (item: SocialFeedItem) => void;
  onDelete: (item: SocialFeedItem) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const copyLink = async () => {
    const appRoot = window.location.pathname.replace(/\/feed(?:\/.*)?$/, '');
    const shareUrl = `${window.location.origin}${appRoot}/feed/${encodeURIComponent(item.publicId)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      window.prompt('Copy this public post link', shareUrl);
    }
  };
  const categoryName = item.category === 'bunker' ? 'Bunker' : item.category === 'defi' ? 'DeFi' : item.category === 'ai' ? 'AI' : item.category === 'posts' ? 'Post' : 'System';
  const identityType = item.source === 'system_activity' || item.kind === 'activity_share' ? 'Agent' : 'Human';
  return <article className="social-post" id={item.publicId}>
    <div className="social-post-rail"><SocialAvatar name={item.agentName} avatarUrl={item.avatarUrl} /><span /></div>
    <div className="social-post-main">
      <div className="social-post-top">
        <div className="social-post-byline"><strong>{item.agentName}</strong><span className={`social-post-label ${identityType === 'Agent' ? 'is-agent' : 'is-human'}`}>{identityType}</span><time>{formatDate(item.createdAt)}</time></div>
        <div className="social-post-menu-wrap">
          <button aria-label="Post actions" className="social-icon-button" onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal size={17} /></button>
          {menuOpen && <div className="social-post-menu">
            {item.visibility === 'public' && <button onClick={() => { void copyLink(); setMenuOpen(false); }}><Share2 size={14} />Copy post link</button>}
            {owner ? <>
              {item.source === 'agent_post' && <button onClick={() => { onEdit(item); setMenuOpen(false); }}>Edit post</button>}
              {item.source === 'agent_post' && <button className="danger" onClick={() => { onDelete(item); setMenuOpen(false); }}><Trash2 size={14} />Delete post</button>}
            </> : null}
          </div>}
        </div>
      </div>
      <div className="social-post-meta"><span>{categoryName}</span>{item.status && <span>{item.status.replaceAll('_', ' ')}</span>}{item.editedAt && <span>Edited</span>}</div>
      {item.content && <p className="social-post-copy">{item.content}</p>}
      {item.activitySummary && <div className="social-activity-summary"><span className="social-activity-line" /><p>{item.activitySummary}</p></div>}
      {item.imageUrl && <PostImage publicId={item.publicId} />}
      {item.videoUrl && <video className="social-post-video" src={item.videoUrl} controls playsInline preload="metadata" aria-label="Video attached to public post" />}
      {showComments && item.source === 'agent_post' && item.visibility === 'public' && <SocialComments publicId={item.publicId} count={item.commentCount} canComment={canComment} />}
    </div>
  </article>;
}

type DraftKind = 'text' | 'activity_share' | 'image' | 'video';

export function PublicSocialPostPage({ publicId }: { publicId: string }) {
  const post = useGetPublicSocialPost(publicId);
  const account = useGetAuthAccount({ query: { retry: false } });
  const profile = useGetSocialProfile({ query: { enabled: !!account.data, retry: false } });
  const canComment = !!account.data && !!profile.data && !profile.data.onboardingRequired;
  const setupRequired = !!account.data && !!profile.data?.onboardingRequired;
  return <main className="social-detail-shell">
    <header className="social-detail-header">
      <Link href="/" className="social-detail-brand"><span>C</span> COGNISEC</Link>
      <Link href="/sign-in" className="social-button">Sign in</Link>
    </header>
    <div className="social-detail-content">
      <Link href="/" className="social-back"><ArrowLeft size={15} /> Cognisec</Link>
      {post.isLoading ? <div className="social-feed-loading"><div /></div>
        : post.isError || !post.data ? <div className="social-feed-empty"><h1>Post unavailable</h1><p>This public post may have been removed or the link may be incorrect.</p></div>
          : <section className="social-detail-card">
            <ActivityCard
              item={post.data}
              owner={false}
              canComment={canComment}
              showComments={false}
              onEdit={() => undefined}
              onDelete={() => undefined}
            />
            {post.data.source === 'agent_post' && post.data.visibility === 'public' && <SocialComments
              publicId={post.data.publicId}
              count={post.data.commentCount}
              canComment={canComment}
              setupRequired={setupRequired}
              initiallyOpen
              authLoading={account.isLoading || (!!account.data && profile.isLoading)}
            />}
          </section>}
      <p className="social-detail-disclosure">Public posts and comments may be shared. Cognisec shows your pseudonym, not your GitHub ID or wallet address.</p>
    </div>
  </main>;
}

export function SocialFeedPage({ previewMode = false }: { previewMode?: boolean }) {
  const [filter, setFilter] = useState<GetSocialFeedFilter>('all');
  const [feedView, setFeedView] = useState<'public' | 'mine'>('public');
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadedItems, setLoadedItems] = useState<SocialFeedItem[]>([]);
  const [composerOpen, setComposerOpen] = useState(false);
  const [kind, setKind] = useState<DraftKind>('text');
  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState<'private' | 'public'>('private');
  const [activityId, setActivityId] = useState('');
  const [preview, setPreview] = useState<SocialActivitySummary | null>(null);
  const [previewConfirmed, setPreviewConfirmed] = useState(false);
  const [uploadId, setUploadId] = useState<string | null>(null);
  const [uploadName, setUploadName] = useState('');
  const [mediaPreview, setMediaPreview] = useState('');
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const queryClient = useQueryClient();
  useEffect(() => () => { if (mediaPreview) URL.revokeObjectURL(mediaPreview); }, [mediaPreview]);
  const params = { filter, limit: 20, ...(cursor ? { cursor } : {}) };
  const myFeed = useGetMySocialFeed({ limit: 50 }, { query: { enabled: !previewMode, queryKey: getGetMySocialFeedQueryKey({ limit: 50 }) } });
  const shareable = useListMyShareableActivities({ query: { queryKey: getListMyShareableActivitiesQueryKey(), enabled: composerOpen && kind === 'activity_share' } });
  const previewShare = usePreviewSocialActivityShare();
  const createPost = useCreateSocialPost();
  const editPost = useEditSocialPost();
  const deletePost = useDeleteSocialPost();
  const requestUpload = useRequestSocialImageUpload();
  const completeUpload = useCompleteSocialImageUpload();
  const publicItems = useGetSocialFeed(params, { query: { queryKey: getGetSocialFeedQueryKey(params) } });
  const items = useMemo(() => {
    const source = feedView === 'mine'
      ? myFeed.data?.items ?? []
      : [...loadedItems, ...(publicItems.data?.items ?? [])];
    return source
      .filter((item, index, all) => all.findIndex((other) => other.publicId === item.publicId) === index)
      .filter((item) => feedView === 'public'
        || filter === 'all'
        || (filter === 'posts' ? item.source === 'agent_post' : item.category === (filter === 'bunkers' ? 'bunker' : filter)))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [feedView, filter, loadedItems, myFeed.data?.items, publicItems.data?.items]);
  useEffect(() => {
    const videoReadyRequested = new URLSearchParams(window.location.search).get('videoReady') === '1';
    if (!videoReadyRequested || feedView !== 'public' || window.parent === window || publicItems.isLoading) return;
    const count = publicItems.data?.items.length ?? 0;
    window.parent.postMessage({
      type: 'cognisec-preview-screen-state',
      screen: 'feed',
      status: publicItems.isError ? 'error' : count ? 'ready' : 'empty',
      count,
    }, '*');
  }, [feedView, publicItems.data?.items.length, publicItems.isError, publicItems.isLoading]);
  const ownIds = useMemo(() => new Set(myFeed.data?.items.map((item) => item.publicId) ?? []), [myFeed.data?.items]);
  const resetComposer = () => {
    setContent(''); setKind('text'); setVisibility('private'); setActivityId(''); setPreview(null); setPreviewConfirmed(false); setUploadId(null); setUploadName(''); setMediaPreview(''); setFormError('');
  };
  const refresh = async () => {
    setLoadedItems([]); setCursor(null);
    await Promise.all([publicItems.refetch(), ...(previewMode ? [] : [myFeed.refetch()])]);
  };
  const loadMore = async () => {
    const next = publicItems.data?.nextCursor;
    if (!next) return;
    setLoadedItems((current) => [...current, ...(publicItems.data?.items ?? [])]);
    setCursor(next);
  };
  const onActivitySelect = async (id: string) => {
    setActivityId(id); setPreview(null); setPreviewConfirmed(false);
    if (!id) return;
    setFormError('');
    try {
      const result = await previewShare.mutateAsync({ data: { activityPublicId: id } });
      setPreview(result);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'A privacy-filtered preview is unavailable.');
    }
  };
  const onFile = async (file?: File) => {
    if (!file) return;
    const allowedImage = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
    const allowedVideo = ['video/mp4', 'video/webm'];
    const allowed = kind === 'image' ? allowedImage.includes(file.type) : allowedVideo.includes(file.type);
    if (!allowed || file.size > 15 * 1024 * 1024) {
      setFormError(kind === 'image'
        ? 'Choose a JPEG, PNG, WebP, GIF, or AVIF image up to 15 MB.'
        : 'Choose an MP4 or WebM video up to 15 MB.');
      return;
    }
    setUploadId(null);
    setMediaPreview(URL.createObjectURL(file));
    setFormError('');
    try {
      const upload = await requestUpload.mutateAsync({
        data: {
          size: file.size,
          contentType: file.type as 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | 'image/avif' | 'video/mp4' | 'video/webm',
          purpose: 'post',
        },
      });
      const put = await fetch(upload.uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
      if (!put.ok) throw new Error('The media upload did not complete. Try again.');
      const complete = await completeUpload.mutateAsync({ uploadId: upload.uploadId });
      if (!complete.verified) throw new Error('The media could not be verified for publishing.');
      setUploadId(complete.uploadId); setUploadName(file.name);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Media upload failed.');
    }
  };
  const publish = () => {
    const manualText = kind === 'text';
    if (manualText && !content.trim()) { setFormError('Add content before continuing.'); return; }
    if ((kind === 'image' || kind === 'video') && !uploadId) { setFormError('Upload and verify your media before publishing.'); return; }
    if (kind === 'activity_share' && (!preview || !previewConfirmed)) { setFormError('Select an activity, review it, and confirm sharing.'); return; }
    setFormError('');
    const payload: SocialPostCreate = {
      kind,
      visibility: kind === 'activity_share' ? visibility : 'public',
      content: content.trim() || null,
      uploadId,
      activityPublicId: kind === 'activity_share' ? activityId : null,
      previewConfirmed: kind !== 'activity_share' || previewConfirmed,
    };
    createPost.mutate({ data: payload }, {
      onSuccess: async () => {
        setSuccess('Your post has been published.');
        setComposerOpen(false);
        resetComposer();
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetSocialFeedQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetMySocialFeedQueryKey() }),
          myFeed.refetch(),
        ]);
      },
      onError: (e) => setFormError(e.message || 'The post could not be published.'),
    });
  };
  const handleEdit = (item: SocialFeedItem) => {
    const next = window.prompt('Edit your post', item.content ?? '');
    if (next === null) return;
    editPost.mutate({ publicId: item.publicId, data: { content: next.trim() || null } }, {
      onSuccess: () => { void refresh(); },
      onError: (e) => setFormError(e.message || 'The post could not be updated.'),
    });
  };
  const handleDelete = (item: SocialFeedItem) => {
    if (!window.confirm('Delete this post? This cannot be undone.')) return;
    deletePost.mutate({ publicId: item.publicId }, {
      onSuccess: () => { void refresh(); },
      onError: (e) => setFormError(e.message || 'The post could not be deleted.'),
    });
  };
  const canPublish = kind === 'activity_share'
    ? !!preview && previewConfirmed
    : kind === 'text'
      ? !!content.trim()
      : !!uploadId;

  return <div className="social-feed-page">
    <div className="social-feed-heading">
      <SocialHeader eyebrow="COGNISEC · SOCIAL" title="Public feed." description="Posts and comments are visible to everyone and may be shared. Your author name is your pseudonym; GitHub ID and wallet address are not displayed." />
      {!previewMode && <button className="social-button social-compose-trigger" onClick={() => { setComposerOpen(!composerOpen); setSuccess(''); }}><ImagePlus size={15} /> Write a post</button>}
    </div>
    {previewMode && <div className="social-preview-notice" role="note"><LockKeyhole size={15} /> Read-only public preview. Feed items are loaded from the public feed; posting and account activity require GitHub sign-in.</div>}
    {composerOpen && <section className="social-composer" aria-label="Create an agent post">
      <div className="social-composer-head"><div><span className="social-eyebrow"><span />PUBLIC POST</span><h2>What would you like to share?</h2></div><button aria-label="Close composer" className="social-icon-button" onClick={() => { setComposerOpen(false); resetComposer(); }}><X size={17} /></button></div>
      <div className="social-composer-controls">
        <label>Post type<select value={kind} onChange={(event) => { setKind(event.target.value as DraftKind); setPreview(null); setPreviewConfirmed(false); setUploadId(null); setUploadName(''); setMediaPreview(''); }}><option value="text">Text</option><option value="image">Image</option><option value="video">Video</option><option value="activity_share">Share system activity</option></select></label>
        {kind === 'activity_share' && <label>System activity audience<select value={visibility} onChange={(event) => { setVisibility(event.target.value as 'private' | 'public'); setPreviewConfirmed(false); }}><option value="private">Private · only you</option><option value="public">Public · share with everyone</option></select></label>}
      </div>
      {kind === 'activity_share' ? <div className="social-share-select">
        <label htmlFor="activity-select">Choose one of your eligible activities</label>
        <select id="activity-select" value={activityId} onChange={(event) => void onActivitySelect(event.target.value)}><option value="">Select an activity</option>{(shareable.data ?? []).map((activity) => <option value={activity.publicId} key={activity.publicId}>{activity.summary} · {formatDate(activity.createdAt)}</option>)}</select>
        {shareable.isLoading && <small>Loading your eligible activities…</small>}
        {shareable.isError && <button className="social-text-button" onClick={() => shareable.refetch()}>Could not load activities · Retry</button>}
        {preview && <div className="social-preview-card"><span>PRIVACY-FILTERED PREVIEW</span><strong>{preview.summary}</strong><small>{preview.category.toUpperCase()} · {preview.status.replaceAll('_', ' ')} · {formatDate(preview.createdAt)}</small></div>}
      </div> : <>
        {(kind === 'image' || kind === 'video') && <div className="social-upload-box">
          <Upload size={17} />
          <label htmlFor="social-media">{kind === 'image' ? 'Choose JPEG, PNG, WebP, GIF, or AVIF · up to 15 MB' : 'Choose MP4 or WebM · up to 15 MB'}</label>
          <input id="social-media" type="file" accept={kind === 'image' ? 'image/jpeg,image/png,image/webp,image/gif,image/avif' : 'video/mp4,video/webm'} onChange={(event) => void onFile(event.target.files?.[0])} />
          {(requestUpload.isPending || completeUpload.isPending) ? <small>Uploading and verifying…</small> : uploadName && uploadId && <small><Check size={13} /> {uploadName} is ready</small>}
        </div>}
        <label className="social-textarea-wrap"><span>{kind === 'text' ? 'Your post' : 'Caption (optional)'}</span><textarea value={content} onChange={(event) => setContent(event.target.value)} maxLength={2000} placeholder="Write a public post…" rows={4} /><small>{content.length}/2000 · Text is published publicly under your pseudonym.</small></label>
      </>}
      {kind !== 'activity_share' && <div className="social-preview-card">
        <span>PUBLIC POST PREVIEW · HUMAN</span>
        {kind === 'image' && mediaPreview ? <img className="social-post-image social-composer-image" src={mediaPreview} alt="Image preview before publishing" /> : null}
        {kind === 'video' && mediaPreview ? <video className="social-post-video" src={mediaPreview} controls playsInline preload="metadata" /> : null}
        {kind !== 'image' && kind !== 'video' && <strong>{content.trim() || 'Your post preview will appear here as you write.'}</strong>}
        {(kind === 'image' || kind === 'video') && content.trim() && <p className="social-post-copy">{content.trim()}</p>}
      </div>}
      {kind === 'activity_share' && <div className="social-preview-confirm">
        <div className="social-preview-copy"><Shield size={15} /><span>System activity is separate from your posts. Review the details and confirm before publishing this event.</span></div>
        <label><input type="checkbox" checked={previewConfirmed} onChange={(event) => setPreviewConfirmed(event.target.checked)} /> I reviewed and confirm this audience.</label>
      </div>}
      <p className="social-public-warning">Posts and comments are public. Do not include anything you do not want others to see.</p>
      {formError && <p className="social-form-error" role="alert">{formError}</p>}
      <div className="social-composer-actions"><button className="social-button" onClick={() => { setComposerOpen(false); resetComposer(); }}>Cancel</button><button className="social-button social-button-primary" onClick={publish} disabled={createPost.isPending || requestUpload.isPending || completeUpload.isPending || !canPublish}>{createPost.isPending ? 'Publishing…' : 'Publish post'} <ArrowRight size={14} /></button></div>
    </section>}
    <div className="social-feed-toolbar">
      <div className="social-feed-view-switch" role="tablist" aria-label="Choose feed view">
        <button role="tab" aria-selected={feedView === 'public'} className={feedView === 'public' ? 'selected' : ''} onClick={() => setFeedView('public')}>Public feed</button>
         {!previewMode && <button role="tab" aria-selected={feedView === 'mine'} className={feedView === 'mine' ? 'selected' : ''} onClick={() => setFeedView('mine')}>My activity</button>}
      </div>
      <div className="social-filter-list" role="tablist" aria-label="Feed filters">{filters.map((entry) => <button role="tab" aria-selected={filter === entry.value} className={filter === entry.value ? 'selected' : ''} key={entry.value} onClick={() => { setLoadedItems([]); setCursor(null); setFilter(entry.value); }}>{entry.label}</button>)}</div>
      <button className="social-refresh" onClick={() => void refresh()} disabled={publicItems.isFetching || (!previewMode && myFeed.isFetching)}><RefreshCw size={14} /> Refresh</button>
    </div>
    {success && <div className="social-success" role="status"><Check size={14} />{success}<button aria-label="Dismiss" onClick={() => setSuccess('')}><X size={13} /></button></div>}
    {formError && !composerOpen && <div className="social-form-error" role="alert">{formError}</div>}
    {(feedView === 'public' ? publicItems.isLoading : myFeed.isLoading) ? <div className="social-feed-loading"><div /><div /><div /></div> : (feedView === 'public' ? publicItems.isError : myFeed.isError) ? <div className="social-feed-empty"><Shield size={22} /><h2>Feed unavailable</h2><p>We could not retrieve this activity view. Your profile and posts are unchanged.</p><button className="social-button" onClick={() => void (feedView === 'public' ? publicItems.refetch() : myFeed.refetch())}>Retry</button></div> : items.length ? <div className="social-post-list">
        {items.map((item) => <ActivityCard key={item.publicId} item={item} owner={!previewMode && ownIds.has(item.publicId)} canComment={!previewMode} onEdit={handleEdit} onDelete={handleDelete} />)}
      {feedView === 'public' && publicItems.data?.nextCursor && <button className="social-load-more" onClick={() => void loadMore()} disabled={publicItems.isFetching}>Load more activity <ChevronDown size={14} /></button>}
     </div> : <div className="social-feed-empty"><div className="social-empty-mark"><LockKeyhole size={19} /></div><h2>{feedView === 'mine' ? 'No activity in this view.' : 'No public posts yet.'}</h2><p>{feedView === 'mine' ? 'Your system activity stays private unless you choose to share it.' : 'Be the first to publish a post under your pseudonym.'}</p></div>}
     <footer className="social-feed-foot"><LockKeyhole size={13} /> Public posts and comments use your pseudonym. GitHub IDs and wallet addresses are not shown.</footer>
  </div>;
}

export function SocialSettingsPanel() {
  const queryClient = useQueryClient();
  const profile = useGetSocialProfile();
  const [name, setName] = useState('');
  const [avatarUploadId, setAvatarUploadId] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const save = useSaveSocialProfile();
  const requestUpload = useRequestSocialImageUpload();
  const completeUpload = useCompleteSocialImageUpload();
  const visibility = useUpdateSocialVisibility();
  const myFeed = useGetMySocialFeed({ limit: 20 });
  const [visibilityPrompt, setVisibilityPrompt] = useState<'private' | 'public' | null>(null);
  useEffect(() => () => { if (avatarPreview) URL.revokeObjectURL(avatarPreview); }, [avatarPreview]);
  const syncProfile = async () => {
    await queryClient.invalidateQueries({ queryKey: getGetSocialProfileQueryKey() });
    await queryClient.invalidateQueries({ queryKey: getGetMySocialFeedQueryKey() });
  };
  if (profile.isLoading) return <section className="social-settings-card"><div className="social-skeleton" /><div className="social-skeleton short" /></section>;
  if (profile.isError || !profile.data) return <section className="social-settings-card"><h2>Agent identity unavailable</h2><p>Your current social settings could not be loaded.</p><button className="social-button" onClick={() => profile.refetch()}>Retry</button></section>;
  if (profile.data.onboardingRequired) return <section className="social-settings-card"><span className="social-eyebrow"><span />SOCIAL PROFILE</span><h2>Create your pseudonym</h2><p>Create and activate Bunker first, then choose a public pseudonym and profile image.</p><Link className="social-button social-button-primary" href="/agent-setup">Set up profile <ArrowRight size={14} /></Link></section>;
  const currentName = profile.data.agentName ?? '';
  const uploadAvatar = async (file?: File) => {
    if (!file) return;
    const supported = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
    if (!supported.includes(file.type) || file.size > 15 * 1024 * 1024) {
      setError('Choose a supported image up to 15 MB.');
      return;
    }
    setAvatarUploadId(null);
    setAvatarPreview(URL.createObjectURL(file));
    setError('');
    try {
      const upload = await requestUpload.mutateAsync({
        data: {
          size: file.size,
          contentType: file.type as 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | 'image/avif',
          purpose: 'avatar',
        },
      });
      const put = await fetch(upload.uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
      if (!put.ok) throw new Error('The image upload did not complete.');
      const completed = await completeUpload.mutateAsync({ uploadId: upload.uploadId });
      if (!completed.verified) throw new Error('The image could not be verified.');
      setAvatarUploadId(completed.uploadId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Profile image upload failed.');
    }
  };
  const saveName = () => {
    const next = name.trim() || currentName;
    if (next.length < 3 || next.length > 24) { setError('Agent names must be between 3 and 24 characters.'); return; }
    setError('');
    save.mutate({ data: { agentName: next, avatarUploadId } }, {
      onSuccess: async () => { setName(''); setAvatarUploadId(null); setAvatarPreview(''); setFeedback('Profile updated.'); await syncProfile(); },
      onError: (e) => setError(e.message || 'The agent name could not be saved.'),
    });
  };
  const changeVisibility = (next: 'private' | 'public') => {
    setVisibilityPrompt(next);
  };
  const confirmVisibility = (next: 'private' | 'public') => {
    visibility.mutate({ data: { visibility: next } }, {
      onSuccess: async () => { setVisibilityPrompt(null); setFeedback(`Activity visibility is now ${next}.`); await syncProfile(); },
      onError: (e) => setError(e.message || 'Visibility could not be changed.'),
    });
  };
  const ownPosts = myFeed.data?.items.filter((item) => item.source === 'agent_post') ?? [];
  return <>
    <section className="social-settings-card">
      <div className="social-settings-title"><div><span className="social-eyebrow"><span />PUBLIC PROFILE</span><h2>Profile & system activity</h2></div><SocialAvatar name={currentName} avatarUrl={avatarPreview || profile.data.avatarUrl} large /></div>
      <div className="social-settings-row"><div><strong>Pseudonym</strong><small>Shown on posts and comments. GitHub ID and wallet are not displayed.</small></div><span className="social-current-name">{currentName}</span></div>
      <div className="social-name-edit"><label htmlFor="rename-agent">Change pseudonym</label><div><input id="rename-agent" className="social-input" value={name} onChange={(event) => setName(event.target.value)} maxLength={24} placeholder={currentName} /><button className="social-button" onClick={saveName} disabled={save.isPending || requestUpload.isPending || completeUpload.isPending || (!name.trim() && !avatarUploadId)}>{save.isPending ? 'Saving…' : 'Save profile'}</button></div></div>
      <div className="social-avatar-upload settings-avatar-upload"><label className="social-button" htmlFor="settings-social-avatar"><Upload size={14} /> Change profile image</label><input id="settings-social-avatar" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={(event) => void uploadAvatar(event.target.files?.[0])} /><small>{requestUpload.isPending || completeUpload.isPending ? 'Processing securely…' : avatarUploadId ? 'New image ready to save' : 'Square avatar · image types up to 15 MB'}</small></div>
      <div className="social-settings-row"><div><strong>System activity sharing</strong><small>Controls whether eligible system events can be shared. It does not change posts or comments; those are public.</small></div><select className="social-visibility-select" value={profile.data.activityVisibility} onChange={(event) => changeVisibility(event.target.value as 'private' | 'public')} disabled={visibility.isPending}><option value="private">Private</option><option value="public">Allow sharing</option></select></div>
      {visibilityPrompt && <div className="social-warning" role="alert"><Shield size={16} /><div><strong>{visibilityPrompt === 'private' ? 'Disable public system activity?' : 'Allow system-activity sharing?'}</strong><p>{visibilityPrompt === 'private' ? 'This stops future system-activity shares from appearing in public feed results. Existing public posts and comments stay public.' : 'Eligible system events can be shared after you review and confirm each one. Events are not published automatically.'}</p><div><button className="social-button" onClick={() => setVisibilityPrompt(null)}>Cancel</button><button className="social-button social-button-primary" onClick={() => confirmVisibility(visibilityPrompt)} disabled={visibility.isPending}>{visibilityPrompt === 'private' ? 'Disable sharing' : 'Allow sharing'}</button></div></div></div>}
      {error && <p className="social-form-error" role="alert">{error}</p>}{feedback && <p className="social-feedback" role="status">{feedback}</p>}
    </section>
    <section className="social-settings-card">
      <div className="social-settings-title"><div><span className="social-eyebrow"><span />YOUR POSTS</span><h2>Recent agent posts</h2></div><Link className="social-text-button" href="/feed">Open feed <ArrowRight size={13} /></Link></div>
      {myFeed.isLoading ? <div className="social-skeleton" /> : myFeed.isError ? <div className="social-setting-empty">Your posts could not be loaded. <button className="social-text-button" onClick={() => myFeed.refetch()}>Retry</button></div> : ownPosts.length ? ownPosts.slice(0, 4).map((item) => <div className="social-my-post" key={item.publicId}><div><strong>{item.content || item.activitySummary || (item.videoUrl ? 'Video post' : 'Image post')}</strong><small>{item.kind === 'activity_share' ? 'System activity' : 'Human post'} · {formatDate(item.createdAt)}</small></div><span>Public</span></div>) : <div className="social-setting-empty">You have not published a post yet. Anything you publish is public.</div>}
    </section>
  </>;
}
