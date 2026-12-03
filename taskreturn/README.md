# TaskReturn

A frontend-only HCI research landing page built with React, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide, React Router, and Three.js.

## Run

```sh
npm install
npm run dev
```

## Production

```sh
npm run build
npm run preview
```

The hero is live geometry: a machined laptop with individual keyboard keys, physical materials, lighting, cables, a particle globe, and rotating rings. The glass panels, charts, reminder card, navigation, and buttons are HTML/CSS/SVG. No bitmap images, external assets, accounts, tracking, or backend services are used.

The Continue button previews a reminder response and can be replayed. Navigation anchors connect to the study and measurement sections. Future routes (`/demo`, `/research/setup`, `/workspace`, `/results`, `/researcher/dashboard`) deliberately show clearly identified next-phase screens. No study data or proven outcomes are implied.

Motion respects `prefers-reduced-motion`. The 3D scene is lazy loaded, caps rendering resolution and frame rate, pauses when hidden, and disposes its GPU resources on unmount. A CSS device is available when WebGL is unsupported. Privacy uses a native modal dialog with keyboard dismissal and focus management.


## Cinematic visual layer

The expanded hero adds a glass shield with streamed particles, an anatomically inspired neural point network with traveling synapses and cortical ridges, spatial waveform graphs, and helical light ribbons. An HDR bloom and tone-mapping pipeline gives the illuminated geometry a photographic light response. Rendering uses up to 2× device pixel density on desktop and a lower mobile budget; desktop animation targets 60 frames per second while mobile is capped at 30. Actual frame rate depends on the device.

`createVfx.ts` owns the procedural visual objects. `LiveWaveform.tsx` continuously changes the SVG chart geometry without React renders. Hidden scenes stop rendering; reduced-motion preferences produce a static composition. The visible motion control pauses the scene, graphs, and decorative CSS animations. Continue triggers a short particle light response.
