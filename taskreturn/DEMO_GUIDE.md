# TaskReturn Demo and Verification Guide

## Local launch

```bash
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4193
```

Open `http://127.0.0.1:4193/demo`. The production build bundles required code, fonts, icons, shaders, and procedural geometry locally. Keep the terminal open. Do not open `dist/index.html` through `file://`; client routing requires a local HTTP server.

## Two product modes

- **Demo Mode** — `/demo`: anonymous quick start, customizable demo, intervention gallery, simulator, Recovery Journey, reset, and synthetic researcher showcase.
- **Research Mode** — `/research/setup`: the preserved controlled research workflow. It remains a frontend prototype and must not collect actual participant records.

Legacy `/symposium`, `/symposium/live`, and `/symposium/interventions` links redirect to the equivalent Demo Mode routes.

## Two-to-three-minute demonstration

1. Choose **Start Demo** on the landing page.
2. Choose **Quick Start**.
3. Review the temporary browser-visibility notice and select **Agree and start demo**.
4. Read the task, switch to another tab for at least six seconds, and return.
5. Observe the genuine reminder, then make a valid task action to complete recovery measurement.
6. End the session and inspect the Recovery Journey.
7. Select **Reset Demo** before the next visitor.

Browser visibility records whether the page was hidden or visible. It does not prove attention.

## Intervention verification

- **The Nudge:** first qualifying return with no higher-priority adaptive condition.
- **Time Mirror:** at least 30 seconds away, or the second qualifying interruption.
- **Self-Ghost:** third qualifying interruption plus eligible completed history from the same task type at equivalent elapsed time. Simulator history is explicitly labeled and never enters genuine measurements.
- **Micro Mission:** a previous reminder followed by at least 15 seconds of visible inactivity, then another qualifying departure and return.

Use `/demo/interventions` to inspect visual transformations. Gallery previews are not behavioral measurements. Use genuine browser switching for behavioral verification and the simulator for deterministic rule inspection.

## Presenter controller

The collapsed presenter controller appears only within Demo Mode and demo session/results screens. It never appears on the landing page or in Research Mode.

| Key | Destination |
| --- | --- |
| `H` | Demo home |
| `D` | Quick Start |
| `I` | Intervention Gallery |
| `A` | Decision Inspector criteria |
| `J` | Recovery Journey after a result exists |
| `R` | Synthetic Researcher Command Center |
| `X` | Reset Demo |

Shortcuts are ignored while typing in an input, textarea, select, or editable element.

## Reset and isolation

Reset Demo unmounts the workspace, removes its timer and visibility listener, clears answers, intervention state, replay state, feedback, simulator state, and anonymous demo history, then returns to `/demo`. The built-in synthetic showcase remains available.

## Researcher showcase

Open **Researcher Command Center** from Demo Mode. Keep the environment on Synthetic showcase and retain the permanent label:

> SYNTHETIC SHOWCASE DATA — NOT RESEARCH FINDINGS

## Browser or WebGL recovery

If WebGL is unavailable or its context is lost, TaskReturn displays functional alternatives for the Recovery Core, Intervention Gallery, Recovery Journey, and Research Constellation. Task controls, reminder behavior, measurements, playback controls, and participant/session navigation remain available.

If rendering stalls, reset the demo and reload the local URL. Close other graphics-heavy tabs and disable browser Energy Saver before measuring frame rate.

## Final checks

```bash
npm run test:interventions
npm run test:results
npm run test:research
npm run test:demo
npm run build
```

Before the event, complete ten rendered start/reset cycles, test the four genuine behavioral sequences, inspect desktop/tablet/mobile layouts, force a WebGL failure where browser tooling permits, and disconnect Wi-Fi before reloading the locally served build.

## Limitations

- This is an in-memory frontend prototype without a backend, authentication, or durable visitor records.
- Browser visibility cannot establish attention or intent.
- Simulator and gallery activity are not genuine participant behavior.
- Actual research collection requires institutional approval, approved consent, secure storage, authentication, and access controls.
- Frame rate depends on browser, display scaling, thermals, and other active applications.
- No remote deployment has been configured for offline reload; the local production server is the reliable fallback.
