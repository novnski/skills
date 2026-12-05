# Typography

Set the actual words before choosing a family. Consider the sound of the name, the language and its glyphs, the period or material, the reading distance, and how much information must fit. Compare a few real settings in context. Judge letter shapes, spacing, texture, punctuation and how the words break at different widths. Keep the one that belongs here. A system face, drawn mark, expressive typesetting or licensed font can each be right. The request's spelling places no restriction on the choice.

Use scale, alignment, weight and placement to direct attention. Decide where lettering participates in the image and where reading needs quiet. Large type needs optical spacing, separation between words and a plan for narrow screens. Tight display spacing should never make words run together. Reserve long measures for content that benefits. Test enlarged text, translation, numerals, awkward names, fallback and real mobile wrapping.

For repeated work, establish clear text roles and stable alignment. Use tabular figures where comparisons benefit, appropriate shaping and direction for every script, and comfortable line height for sustained reading. Keep important text accessible even if an identity uses custom outlines. Respect reduced motion and give moving words enough time to read.

## Loading fonts

Self-hosting is fastest and avoids third-party requests. Use a Fontsource package, or `next/font` in Next.js, which self-hosts and adjusts fallback metrics automatically.

```css
@font-face {
  font-family: "Text";
  src: url("/fonts/text-variable.woff2") format("woff2");
  font-weight: 100 900;
  font-display: swap;
}

:root {
  --font-text: "Text", system-ui, sans-serif;
}
```

From a hosted service, connect early and request only what is used:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=FAMILY:wght@400;600&display=swap">
```

- Compare the actual subset and file sizes. A variable font can cover multiple weights in one request.
- Always give a fallback stack of the same class (sans, serif, mono).
- To stop the layout shifting when the web font arrives, match the fallback's metrics with `size-adjust` and `ascent-override` on a fallback `@font-face`.
- Preload only the one or two files used on the first screen.
