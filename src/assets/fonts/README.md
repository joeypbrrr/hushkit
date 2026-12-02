# Self-hosted fonts

Both families are licensed under the SIL Open Font License 1.1 (OFL). The full licence text and
copyright notices are committed next to the font files and must stay with them.

| File | Family | Source | Licence file |
| --- | --- | --- | --- |
| `inter-latin-wght-normal.woff2` | Inter (variable, wght 100-900, latin subset) | `@fontsource-variable/inter` 5.3.0 → https://github.com/rsms/inter | `OFL-Inter.txt` |
| `jetbrains-mono-latin-wght-normal.woff2` | JetBrains Mono (variable, wght 100-800, latin subset) | `@fontsource-variable/jetbrains-mono` 5.3.0 → https://github.com/JetBrains/JetBrainsMono | `OFL-JetBrainsMono.txt` |

Only the `latin` subset is shipped (Fontsource's `latin` unicode-range, U+0000-00FF etc.).
Fontsource only supplies the unmodified upstream glyph outlines re-encoded to WOFF2 subsets.
No `latin-ext`, italic, or other-script files are included, to stay inside the performance budget.
The npm packages remain devDependencies purely as the provenance record; nothing is imported from them at runtime.
