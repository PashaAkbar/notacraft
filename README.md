# NotaCraft: Local-First Multi-Currency Invoice & Tax Studio

A client-side React + TypeScript + Vite web utility for generating clean A4 invoices, receipts, and quotations with zero backend cost (`$0/month` hosting on Vercel or Cloudflare Pages).

## What It Does
- **Multi-currency formatting:** USD, IDR (0 decimals), EUR, GBP, and SGD using `Intl.NumberFormat`.
- **Tax and withholding math:** Built-in presets for Indonesia PPN 11%, PPN 12%, PPN 11% + PPh 23 (-2%), UK/EU VAT 20%, and Singapore GST 9%, plus custom rates and percentage or fixed discounts.
- **WYSIWYG A4 PDF export:** Dedicated `@media print` stylesheet outputs clean A4 PDFs directly from any modern browser.
- **Local-first storage:** Auto-saves active drafts, invoice archive, and sender profiles in `localStorage`, with JSON backup/restore.
- **Built-in Pro monetization (offline keys):** Unlocks Excel-ready CSV ledger export, removal of the NotaCraft footer credit, 2 additional paper templates (`Swiss Ledger` and `Executive Band`), and unlimited sender profiles.

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
```

## Configuring Your Checkout Links & Issuing Pro Keys
1. Create your one-time digital product listing:
   - **Global (USD):** Lemon Squeezy or Gumroad (`$9 one-time`)
   - **Indonesia (IDR):** Lynk.id or Mayar.id (`Rp 79.000 sekali bayar`, QRIS / Virtual Account)
2. Generate offline license keys to upload into your store's license key pool:
   ```bash
   node scripts/generate-keys.mjs 50
   ```
3. Paste your live checkout URLs into `src/config/checkout.ts` (`globalUsdUrl` and `indonesiaIdrUrl`).
4. Deploy the `notacraft/` folder to **Vercel** or **Cloudflare Pages** (free tier).

## License
MIT (Lite core) / Commercial Pro Unlock for hosted & extended templates.
