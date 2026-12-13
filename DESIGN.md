# NotaCraft Design Direction (DESIGN.md)

## Identity & Character
- **Product:** NotaCraft, a local-first multi-currency invoice, tax (PPN, PPh, VAT, GST), and receipt studio for independent developers, freelancers, and small businesses in Indonesia and globally.
- **Mood:** Warm archival stationery paired with Swiss tabular precision. Calm, trustworthy, and practical.
- **Liveliness Dials:** ENERGY 2 (measured editorial contrast), RHYTHM 2 (split workbench + paper canvas with distinct typography registers), MOTION 1 (subtle, functional state transitions only; zero decorative loops).

## Color System (R-29: 2 core + 1 accent + neutrals)
### Light Theme (Default)
- Canvas background: `#F6F3EC` (warm archival paper, reduces screen glare during billing work)
- Elevated surface / invoice sheet: `#FFFFFF` (clean paper contrast for the live A4 preview and form cards)
- Recessed control surface: `#ECE7DC` (separates secondary bars and table headers without heavy shadows)
- Primary ink: `#1A1916` (17.5:1 on `#FFFFFF`, 15.8:1 on `#F6F3EC`)
- Muted ink: `#57534A` (7.6:1 on `#FFFFFF`, 6.8:1 on `#F6F3EC`)
- Structural hairline: `#D8D1C3`
- Control border (non-text 3:1+): `#766F62`
- Primary accent (Ledger Pine): `#1B5E43` with `#FFFFFF` ink (7.8:1 contrast); hover `#144833`
- Pro highlight (Warm Brass): `#8A5A00` ink on `#FDF3DC` surface (5.8:1 contrast)
- Error / destructive: `#A62626` with `#FFFFFF` ink (6.7:1 contrast)

### Dark Theme (Working Toggle, R-21 & R-34)
- Canvas background: `#161614`
- Elevated surface: `#201F1C`
- Recessed control surface: `#2A2824`
- Primary ink: `#F4F1EA` (16.2:1 on `#161614`)
- Muted ink: `#BDB7AA` (8.5:1 on `#201F1C`)
- Control border: `#857E71`
- Primary accent: `#3BA97C` with `#0F1A15` ink (7.2:1 contrast)
- Live A4 Invoice Sheet: always remains `#FFFFFF` with `#1A1916` ink so print/PDF output matches the screen 1:1.

## Typography (R-06)
- **Display & Document Headings:** `Newsreader` (serif) for editorial warmth and financial credibility.
- **UI & Forms:** `Plus Jakarta Sans` (sans-serif) for crisp readability in both English and Indonesian labels.
- **Amounts, Dates & Document Numbers:** `IBM Plex Mono` with `font-variant-numeric: tabular-nums` so currency columns align vertically.

## Radii, Elevation & Motion (R-11, R-12, R-19)
- Radii: `6px` for inputs/buttons, `10px` for cards/drawers, `2px` for the A4 paper preview sheet (deliberate hierarchy, zero pill spam).
- Shadow: used strictly on the live A4 paper preview and open modal dialogs to distinguish floating paper from the flat workbench.
- Motion: 150ms ease transitions on interactive states only, disabled under `prefers-reduced-motion: reduce`.

## Decision Log (R-31)
- **Why warm cream + pine green instead of dark-purple SaaS?** Financial documents belong on stationery tones; deep pine reads as established ledger ink.
- **Why split workbench on desktop and tabbed switcher on tablet/mobile?** Desktop users compare edits live against the A4 document; phone users need full-width inputs and a dedicated preview tab with zero horizontal overflow.
- **Why tabular mono for numbers?** Unaligned currency columns look amateur on invoices, especially with long IDR figures like `Rp 12.500.000`.
