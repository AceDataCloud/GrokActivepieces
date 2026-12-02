import { createAction, Property } from '@activepieces/pieces-framework';
import { aceAuth } from '../auth';
import { ratios, submitVideo } from '../client';

export const submitVideoAction = createAction({
  name: 'submit_video',
  displayName: 'Submit Grok video',
  description:
    'Submit one confirmed 720p Grok Imagine 1.5 Fast video and return the original task ID.',
  auth: aceAuth,
  props: {
    prompt: Property.LongText({ displayName: 'Video prompt', required: true }),
    duration: Property.Number({
      displayName: 'Duration in seconds',
      description: '6 to 30 seconds. Defaults to 6.',
      required: false
    }),
    ratio: Property.StaticDropdown({
      displayName: 'Aspect ratio',
      required: false,
      options: { options: ratios.map((value) => ({ label: value, value })) }
    }),
    referenceImageUrl: Property.ShortText({
      displayName: 'Public HTTPS reference image URL',
      required: false
    }),
    confirmed: Property.Checkbox({
      displayName: 'Confirm billable generation',
      description: 'Confirm before submitting a new task.',
      required: false
    })
  },
  async run({ auth, propsValue }) {
    return submitVideo(propsValue, auth.secret_text);
  }
});
