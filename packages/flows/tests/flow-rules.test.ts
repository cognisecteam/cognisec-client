import assert from 'node:assert/strict';
import test from 'node:test';
import {
  attachmentModelConfirmationKey,
  getFirstRunStep,
  getProfileAvatarAccess,
  hasConfirmedAttachmentModel,
  isSwapAmountWithinBalance,
  isSwapOutputWithinSlippage,
  normalizeSwapAmount,
  parseSwapAmountUnits,
  requiredChatInputCapabilities,
  supportsChatInputCapabilities,
} from '../src/index';

test('comma and period decimals represent the same swap amount', () => {
  assert.equal(normalizeSwapAmount('0,001'), '0.001');
  assert.equal(normalizeSwapAmount(' 0.001 '), '0.001');
  assert.equal(
    parseSwapAmountUnits('0,001', 18),
    parseSwapAmountUnits('0.001', 18),
  );
  assert.equal(isSwapAmountWithinBalance('0,001', '0.0015', 18), true);
  assert.equal(isSwapAmountWithinBalance('0,0015', '0.0015', 18), true);
  assert.equal(isSwapAmountWithinBalance('0.001', '0.0015', 18), true);
  assert.equal(isSwapAmountWithinBalance('0,002', '0.0015', 18), false);
  assert.equal(isSwapAmountWithinBalance('0,001', '0.0015', 3), false);
  assert.equal(normalizeSwapAmount('0,001.0'), null);
});

test('swap quote and built output may differ only within the fixed slippage bound', () => {
  assert.equal(isSwapOutputWithinSlippage('3473826', '3473825', 200), true);
  assert.equal(isSwapOutputWithinSlippage('3473826', '3404350', 200), true);
  assert.equal(isSwapOutputWithinSlippage('3473826', '3404349', 200), false);
  assert.equal(isSwapOutputWithinSlippage('3473826', '3473825', 0), false);
  assert.equal(isSwapOutputWithinSlippage('0', '0', 50), false);
  assert.equal(isSwapOutputWithinSlippage('3.4', '3', 50), false);
  assert.equal(isSwapOutputWithinSlippage('100', '99', 10_000), false);
});

test('image, audio, and video require the corresponding chat capabilities', () => {
  assert.deepEqual(requiredChatInputCapabilities([{ kind: 'image' }]), ['Image input']);
  assert.deepEqual(requiredChatInputCapabilities([{ kind: 'audio' }]), ['Audio input']);
  assert.deepEqual(requiredChatInputCapabilities([{ kind: 'video' }]), ['Video input', 'Image input']);
});

test('mixed attachments require every distinct capability', () => {
  assert.deepEqual(
    requiredChatInputCapabilities([
      { kind: 'image' },
      { kind: 'audio' },
      { kind: 'video' },
      { kind: 'video' },
    ]),
    ['Image input', 'Audio input', 'Video input'],
  );
});

test('video models must support sampled image frames as well as video', () => {
  const required = requiredChatInputCapabilities([{ kind: 'video' }]);
  assert.equal(supportsChatInputCapabilities({ capabilities: ['Video input'] }, required), false);
  assert.equal(supportsChatInputCapabilities({ capabilities: ['Image input'] }, required), false);
  assert.equal(supportsChatInputCapabilities({ capabilities: ['Video input', 'Image input'] }, required), true);
});

test('sending attached media requires an explicit compatible model selection', () => {
  const required = requiredChatInputCapabilities([{ kind: 'image' }]);
  const imageModel = { id: 'vision-model', capabilities: ['Image input'] };
  const textModel = { id: 'text-model', capabilities: ['Text input'] };
  const confirmation = attachmentModelConfirmationKey(imageModel.id, required);

  assert.equal(hasConfirmedAttachmentModel(imageModel, required, confirmation), true);
  assert.equal(hasConfirmedAttachmentModel(imageModel, required, ''), false);
  assert.equal(hasConfirmedAttachmentModel(textModel, required, confirmation), false);
  assert.equal(hasConfirmedAttachmentModel({ ...imageModel, id: 'another-model' }, required, confirmation), false);
  assert.equal(hasConfirmedAttachmentModel(undefined, [], ''), true);
});

test('new accounts must complete Bunker setup before their profile', () => {
  assert.equal(getFirstRunStep('not_created', false), 'bunker');
  assert.equal(getFirstRunStep('not_created', true), 'bunker');
  assert.equal(getFirstRunStep('active', false), 'profile');
  assert.equal(getFirstRunStep('active', true), 'complete');
});

test('avatar access follows visible public content without exposing private-only profiles', () => {
  const privateProfile = {
    isOwner: false,
    activityVisibility: 'private',
    hasPublicPost: false,
    hasPublicComment: false,
    hasPublicActivity: false,
  };

  assert.equal(getProfileAvatarAccess(privateProfile), 'denied');
  assert.equal(getProfileAvatarAccess({ ...privateProfile, isOwner: true }), 'private');
  assert.equal(getProfileAvatarAccess({ ...privateProfile, activityVisibility: 'public' }), 'public');
  assert.equal(getProfileAvatarAccess({ ...privateProfile, hasPublicPost: true }), 'public');
  assert.equal(getProfileAvatarAccess({ ...privateProfile, hasPublicComment: true }), 'public');
  assert.equal(getProfileAvatarAccess({ ...privateProfile, hasPublicActivity: true }), 'public');
});
