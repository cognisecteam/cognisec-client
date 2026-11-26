export type MediaInputKind = 'image' | 'audio' | 'video';
export type ChatInputCapability = 'Image input' | 'Audio input' | 'Video input';

export function normalizeSwapAmount(value: string): string | null {
  const trimmed = value.trim();
  if (!/^\d+(?:[.,]\d+)?$/.test(trimmed)) return null;
  return trimmed.replace(',', '.');
}

export function parseSwapAmountUnits(value: string, decimals: number): bigint | null {
  const normalized = normalizeSwapAmount(value);
  if (!normalized || !Number.isSafeInteger(decimals) || decimals < 0 || decimals > 255) return null;
  const [whole, fraction = ''] = normalized.split('.');
  if (fraction.length > decimals) return null;
  try {
    return BigInt(whole) * (10n ** BigInt(decimals))
      + BigInt((fraction + '0'.repeat(decimals)).slice(0, decimals) || '0');
  } catch {
    return null;
  }
}

export function isSwapAmountWithinBalance(
  amount: string,
  balance: string,
  decimals: number,
): boolean {
  const requested = parseSwapAmountUnits(amount, decimals);
  const available = parseSwapAmountUnits(balance, decimals);
  return requested !== null && requested > 0n
    && available !== null && requested <= available;
}

export function isSwapOutputWithinSlippage(
  quotedOutputRaw: string,
  builtOutputRaw: string,
  slippageBps: number,
): boolean {
  if (
    !/^\d+$/.test(quotedOutputRaw) ||
    !/^\d+$/.test(builtOutputRaw) ||
    !Number.isSafeInteger(slippageBps) ||
    slippageBps < 0 ||
    slippageBps >= 10_000
  ) {
    return false;
  }

  try {
    const quoted = BigInt(quotedOutputRaw);
    const built = BigInt(builtOutputRaw);
    if (quoted <= 0n || built <= 0n) return false;
    const slippageMultiplier = BigInt(10_000 - slippageBps);
    const minimumAllowed = (quoted * slippageMultiplier + 9_999n) / 10_000n;
    return built >= minimumAllowed;
  } catch {
    return false;
  }
}

export function requiredChatInputCapabilities(
  assets: readonly { kind: MediaInputKind }[],
): ChatInputCapability[] {
  const required = new Set<ChatInputCapability>();
  for (const asset of assets) {
    if (asset.kind === 'image') required.add('Image input');
    if (asset.kind === 'audio') required.add('Audio input');
    if (asset.kind === 'video') {
      required.add('Video input');
      required.add('Image input');
    }
  }
  return [...required];
}

export function supportsChatInputCapabilities(
  model: { capabilities: readonly string[] },
  required: readonly ChatInputCapability[],
): boolean {
  return required.every((capability) => model.capabilities.includes(capability));
}

export function attachmentModelConfirmationKey(
  modelId: string | null | undefined,
  required: readonly ChatInputCapability[],
): string {
  return modelId ? `${modelId}::${[...required].sort().join('|')}` : '';
}

export function hasConfirmedAttachmentModel(
  model: { id: string; capabilities: readonly string[] } | null | undefined,
  required: readonly ChatInputCapability[],
  confirmationKey: string,
): boolean {
  if (!required.length) return true;
  return Boolean(
    model &&
    supportsChatInputCapabilities(model, required) &&
    confirmationKey === attachmentModelConfirmationKey(model.id, required),
  );
}

export type FirstRunStep = 'bunker' | 'profile' | 'complete';

export function getFirstRunStep(
  bunkerStatus: string | null | undefined,
  profileReady: boolean,
): FirstRunStep {
  if (bunkerStatus !== 'active') return 'bunker';
  return profileReady ? 'complete' : 'profile';
}

export type ProfileAvatarAccessInput = {
  isOwner: boolean;
  activityVisibility: string | null | undefined;
  hasPublicPost: boolean;
  hasPublicComment: boolean;
  hasPublicActivity: boolean;
};

export type ProfileAvatarAccess = 'public' | 'private' | 'denied';

export function getProfileAvatarAccess(
  input: ProfileAvatarAccessInput,
): ProfileAvatarAccess {
  if (
    input.activityVisibility === 'public' ||
    input.hasPublicPost ||
    input.hasPublicComment ||
    input.hasPublicActivity
  ) {
    return 'public';
  }
  return input.isOwner ? 'private' : 'denied';
}
