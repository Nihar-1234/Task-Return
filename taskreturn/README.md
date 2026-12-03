# TaskReturn 2.0

TaskReturn is a frontend prototype for studying how people resume reading and logic tasks after leaving a browser tab. Demo Mode includes a short task, four adaptive reminders, a presenter simulator, and an interactive recovery replay. Research Mode provides prototype assignment, scheduling, task materials, and standardized feedback. Live research collection is disabled.

## Local development

```sh
npm install
npm run dev
```

## Local production preview

```sh
npm run build
npm run preview
```

Open Demo Mode from the homepage. Quick Start takes three minutes and requires explicit consent before tab visibility is measured. The Research Dashboard opens from the homepage’s researcher section. Its built-in dataset is synthetic.

## Vercel deployment

The application root is `taskreturn`. Use the Vite framework preset, `npm ci` as the install command, `npm run build` as the build command, and `dist` as the output directory. No environment variables are required. The included `vercel.json` rewrites application routes to the SPA entry while leaving assets untouched.

For an offline symposium backup, run `npm run build` and keep the resulting `dist` directory with the source tree. `npm run preview` serves the production bundle locally. Research Mode is a prototype: live participant collection is disabled, datasets are synthetic or in-memory, and no external analytics or backend is configured.

The production build bundles its fonts, geometry, textures, and scripts for local use without a CDN. The laptop and Demo Recovery Core use procedural Three.js geometry, shared studio lighting, reduced-motion handling, and a WebGL fallback.

## Checks

```sh
npm run test:interventions
npm run test:results
npm run test:research
npm run test:demo
npm run build
```
