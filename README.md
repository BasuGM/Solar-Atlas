# SolarAtlas

SolarAtlas is an interactive visual documentary about the adoption and economics of solar power. The Growth and Cost explorers use bundled historical snapshots. The Studio lets visitors change the assumptions behind solar scenarios.

## Run locally

With Node.js 22+, npm and Python 3.11+ installed:

```sh
npm ci
npm run dev
```

To build and serve the production export:

```sh
npm run build
npm run serve
```

Open [localhost:8080](http://127.0.0.1:8080/). The export uses trailing-slash routes and works with a plain HTTP server, including `python3 -m http.server 8080 --directory out`. Deploy the contents of `out/` at the origin root. Charts, data, geography, fonts and illustrations are bundled. Source and methodology links point to their publishers.

## Refresh the data

```sh
npm run data:refresh
npm run test
npm run build
```

The refresh downloads the public inputs, validates source columns, metadata and workbook units before replacing the pinned inputs, records SHA-256 digests, and writes the normalized JSON and CSVs to `public/data/`. This is the only step that requires internet access after dependency installation. Review diffs in coverage, hashes and source definitions before shipping a refreshed build. Change Ember's cutoff in `scripts/prepare-data.ts` when the publisher identifies a newer observed vintage. Its bundled 2025 rows lack row-level estimate flags.

Run `npm run data:prepare` to rebuild with the already downloaded inputs. This checks the input bytes against the manifest and preserves the snapshot date. The cost-report workbook, the module-price import, and the MNRE API response are kept in the ignored `.data-cache/`; a fresh checkout needs `data:refresh` to reacquire them. Production builds read the checked-in normalized snapshots and require neither the raw inputs nor the cache. Raw snapshots cleared for redistribution are in `data/raw/`.

### Sources and reuse

| Series | Source | Coverage | Reuse |
| --- | --- | --- | --- |
| Grid-connected solar PV capacity | © IRENA 2026, processed by Our World in Data | 2000–2025 | [IRENA attribution terms](https://www.irena.org/terms-and-conditions) |
| Solar electricity and generation share | Ember Yearly Electricity Data | 2000–2024 in this edition | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Population | World Bank WDI, SP.POP.TOTL | Joined PV and population years to 2025 | [World Bank dataset terms](https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets) |
| Module prices | Our World in Data’s compiled, inflation-adjusted output, with Nemet, Farmer & Lafond, IRENA and pvXchange attribution | 1975–2025 | [OWID source and reuse terms](https://ourworldindata.org/grapher/solar-pv-prices) |
| Utility-scale installed cost and LCOE | © IRENA 2026, *Renewable power generation costs in 2025*, Figures 3.1 and S.2 | 2010–2025 | [IRENA publication](https://www.irena.org/Publications/2026/Jul/Renewable-Power-Generation-Costs-in-2025) |
| India state and union-territory capacity | MNRE monthly physical achievements, via MoSPI eSankhyiki | 31 October 2026 | [MNRE source terms](https://nrep.mnre.gov.in/copyright-policy) |
| Map geometry | Natural Earth 1:110m Admin 0 v5.1.2 | 176 mapped areas | [Public domain](https://www.naturalearthdata.com/about/terms-of-use/) |

The [source manifest](public/data/manifest.json) records the original URLs, currency bases, retrieval dates and checksums. Geist fonts ship under the [SIL Open Font License](public/assets/geist-OFL.txt). The solar field and model illustrations are original.

## Method assumptions

- Net capacity change requires observations for both the selected calendar year and the preceding calendar year. Negative changes are preserved. Per-person capacity divides grid-connected watts by positive midyear population.
- Module prices are constant 2025 USD/W. The source switches from historical studies to European benchmark series in 2010. Installed cost is constant 2025 USD/kW. LCOE is constant 2025 USD/MWh. Both utility-scale series use IRENA's weighted averages for newly commissioned projects.
- The India state comparison uses a separate location-based October 2026 snapshot, including off-grid solar. The annual India charts use IRENA and Ember calendar-year series.
- The historical learning fit uses ordinary least squares on log price and log PV capacity over positive overlapping years. The modeled price after each doubling multiplies the previous price by one minus the selected learning rate.
- Rooftop generation is capacity × peak sun hours/day × 365 × performance ratio. Annual savings add self-consumed and exported kWh at their respective tariffs. Simple payback divides net upfront cost by positive annual savings. Monthly generation is the annual average divided by 12. Prices, tariffs and subsidies are editable INR assumptions. The undiscounted curve assumes constant output and excludes financing, maintenance, replacements and degradation.
- 24 Hours of Solar uses a synthetic 06:00–18:00 day and a synthetic demand profile. Solar at Scale divides the generation target by the modeled annual yield per kW, rounds the module count up and estimates module surface area from rated power and efficiency.

## Verification

```sh
npm run lint
npm run typecheck
npm run test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright serves only `out/` on loopback. It verifies direct route loads at 1280×850, 390×844 and 1280×630, blocks all non-local browser requests, and exercises keyboard interaction, state, downloads and simulator outputs.
