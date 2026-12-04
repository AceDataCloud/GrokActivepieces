# Ace Data Cloud Grok Video for Activepieces

Create a 720p Grok Imagine 1.5 Fast video from a text prompt, optionally with one public HTTPS reference image. Use the same task ID to get the completed result. [Public API](https://docs.acedata.cloud/openapi/grok.json)

## Quick start

1. Install `@acedatacloud/piece-grok` in Activepieces CE 0.94.0 or later.
2. Add **Submit Grok video**. Configure your Ace Data Cloud application key, enter a prompt, choose an aspect ratio and a duration between 6 and 30 seconds, and confirm the billable generation. Leave step retries off. [Applications](https://platform.acedata.cloud/console/applications?utm_source=activepieces&utm_medium=referral&utm_campaign=evergreen)
3. Save the returned `taskId` and map it into **Get Grok task** using the same application key. This action returns pending until the task has a completion time, then returns an HTTPS `videoUrl` after success. An invalid completion time is reported as an error. Check application history after a submission timeout before sending another create request.

The manual quickstart shows the original task ID mapping. It starts with an empty connection and billing confirmation disabled. [Quickstart](examples/grok-quickstart.json)

## Development

Use Node.js 24. Run `npm ci`, `npm test`, and `npm pack --dry-run`. The tests use fixtures. [MIT license](LICENSE)
