import { createPiece } from '@activepieces/pieces-framework';
import { aceAuth } from './lib/auth';
import { submitVideoAction } from './lib/actions/submit-video';
import { getGrokTask } from './lib/actions/get-task';

export const aceGrok = createPiece({
  displayName: 'Ace Data Cloud Grok Video',
  description:
    'Create a Grok video from text or one reference image and retrieve the original task.',
  logoUrl: 'https://cdn.acedata.cloud/p1ge98.png',
  authors: ['Ace Data Cloud'],
  minimumSupportedRelease: '0.94.0',
  auth: aceAuth,
  actions: [submitVideoAction, getGrokTask],
  triggers: []
});
