# KaamTools

Free, private, browser-only tools for paperwork in India.

- Exam photo and signature resizer
- MSME delayed-payment interest calculator and demand letter
- Export-of-services invoice generator
- Foreign payment cost calculator

No server, no dependencies. The site is the `docs/` folder.

    node build.mjs                 # regenerate the HTML after editing page content
    node --test tests/*.test.mjs   # unit tests
    node tests/e2e.mjs             # browser test (needs Edge or Chrome)

For another host or domain, rebuild with `SITE_URL=https://example.com node build.mjs`.

## Keeping facts current

- RBI bank rate: `docs/msme-interest/logic.js` (`BANK_RATES`, `RATES_CHECKED`). Add a line after each RBI change.
  Two places in `build.mjs` also state the current rate.
- Exam sizes: `docs/photo-resizer/logic.js` (`PRESETS`). Mark `verified` only when taken from the official notice.
