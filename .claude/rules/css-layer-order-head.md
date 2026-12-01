---
paths:
  - "app/assets/styles/setup/index.css"
  - "nuxt.config.ts"
---

# Keep the `@layer` order statement first in `<head>`

Keep the `@layer reset, …, consumer;` statement as the first line of
`app/assets/styles/setup/index.css`, and keep the `srcdev-layer-order` entry (`tagPriority:
"critical"`) in `nuxt.config.ts` `app.head.style`, which reads that line. Change the order in
`setup/index.css` only; never hardcode the list in `nuxt.config.ts`.

Why: cascade layer priority is fixed by the first `@layer` the browser meets. Nuxt inlines
component styles (`@layer components`) into `<head>` ahead of the entry stylesheet, so without the
head tag `components` became the lowest layer under Nuxt and `reset` beat component rules (outlined
fields collapsed). Storybook doesn't show this. Detail: skill `consumer-layer-upgrade.md`,
"Upgrading to the layer-order release".
