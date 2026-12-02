import { createAction, Property } from '@activepieces/pieces-framework';
import { aceAuth } from '../auth';
import { retrieveTask } from '../client';

export const getGrokTask = createAction({
  name: 'get_grok_task',
  displayName: 'Get Grok task',
  description: 'Retrieve status and the completed HTTPS video by its original Grok task ID.',
  auth: aceAuth,
  props: { taskId: Property.ShortText({ displayName: 'Original Grok task ID', required: true }) },
  async run({ auth, propsValue }) {
    return retrieveTask(propsValue.taskId, auth.secret_text);
  }
});
