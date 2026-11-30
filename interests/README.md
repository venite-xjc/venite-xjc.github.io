# Beyond Research

`<homepage-interests id="interests">` renders the personal interests section
after Honors. Copy and styles stay within this directory; the component reuses
the existing section spacing, title annotation, and mobile layout.

English and Chinese text use the homepage's `data-lang-panel` convention. Its
module loads before DOMContentLoaded, so the existing language switch includes
both panels without adding another handler. The page navigation labels the
section "Interests" and links to `#interests`.
