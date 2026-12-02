const assert = require('node:assert/strict');
const test = require('node:test');
const { httpClient } = require('../dist/src/lib/secure-http.js');
const { submitVideoAction } = require('../dist/src/lib/actions/submit-video.js');
const { getGrokTask } = require('../dist/src/lib/actions/get-task.js');
const { cases } = require('../scripts/ce-fixture-cases.json');
const auth = { secret_text: 'fixture-key' };
const actions = { submit_video: submitVideoAction, get_grok_task: getGrokTask };

for (const fixture of cases) {
  test(fixture.name, async () => {
    const original = httpClient.sendRequest;
    const requests = [];
    httpClient.sendRequest = async (request) => {
      requests.push(request);
      assert.ok(fixture.response);
      if (fixture.response.status >= 400)
        throw new Error(`Ace Data Cloud HTTP ${fixture.response.status}.`);
      return fixture.response;
    };
    try {
      const action = actions[fixture.action];
      const run = action.run({ auth, propsValue: fixture.input });
      if (fixture.error) await assert.rejects(run, new RegExp(fixture.error));
      else assert.deepEqual(await run, fixture.expected);
      assert.equal(requests.length, fixture.request ? 1 : 0);
      if (!fixture.request) return;
      const [request] = requests;
      assert.equal(request.url, `https://api.acedata.cloud${fixture.route}`);
      assert.equal(request.method, 'POST');
      assert.equal(request.headers.Authorization, 'Bearer fixture-key');
      assert.deepEqual(request.body, fixture.request);
    } finally {
      httpClient.sendRequest = original;
    }
  });
}

test('mapped input cannot override the fixed model or resolution', async () => {
  const original = httpClient.sendRequest;
  let requests = 0;
  httpClient.sendRequest = async () => {
    requests++;
    return { status: 200, body: {} };
  };
  try {
    const propsValue = { prompt: 'A piece of paper.', confirmed: true, model: 'Invalid' };
    await assert.rejects(
      submitVideoAction.run({ auth, propsValue }),
      /Grok Imagine 1.5 Fast at 720p/
    );
    await assert.rejects(
      submitVideoAction.run({
        auth,
        propsValue: {
          ...propsValue,
          model: 'grok-imagine-video-1.5-fast:reverse',
          resolution: '1080p'
        }
      }),
      /Grok Imagine 1.5 Fast at 720p/
    );
    assert.equal(requests, 0);
  } finally {
    httpClient.sendRequest = original;
  }
});

test('rejects a local reference before dispatch', async () => {
  const original = httpClient.sendRequest;
  let requests = 0;
  httpClient.sendRequest = async () => {
    requests++;
    return { status: 200, body: {} };
  };
  try {
    await assert.rejects(
      submitVideoAction.run({
        auth,
        propsValue: {
          prompt: 'A piece of paper.',
          confirmed: true,
          referenceImageUrl: 'https://localhost/picture.png'
        }
      }),
      /public HTTPS reference/
    );
    assert.equal(requests, 0);
  } finally {
    httpClient.sendRequest = original;
  }
});
