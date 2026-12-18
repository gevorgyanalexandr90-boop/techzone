// Vercel serverless entry point: every request is routed here by vercel.json.
// Locally the API still starts with `npm run dev` (src/index.ts).
import { createApp } from '../src/app';

const app = createApp();

export default app;
