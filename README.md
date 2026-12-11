# SolarAtlas

![Node.js 22](https://img.shields.io/badge/Node.js-22-43853D?logo=nodedotjs&logoColor=white)
![Next.js 16](https://img.shields.io/badge/Next.js-16-111827?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-0F766E?logo=tailwindcss&logoColor=white)
![Apache ECharts 6](https://img.shields.io/badge/Apache_ECharts-6-A91B60?logo=apacheecharts&logoColor=white)
[![Next.js CI](https://github.com/BasuGM/Solar-Atlas/actions/workflows/nextjs.yml/badge.svg)](https://github.com/BasuGM/Solar-Atlas/actions/workflows/nextjs.yml)

**More power. Less cost.** SolarAtlas is an interactive visual documentary about the adoption and economics of solar power.

- **Follow the buildout.** Scrub through annual PV capacity, compare countries, and download the observations behind the charts.
- **Explore falling costs.** Switch between absolute and indexed module prices, and compare the cost of new utility-scale generation.
- **Try a scenario.** Estimate rooftop generation and payback, adjust a learning curve, model a day of solar output, or size a solar array.

![SolarAtlas home page with a yellow sun above an illustrated photovoltaic array](docs/images/hero.jpg)

**Home.** The landing page introduces the data and links to the Growth Explorer and Solar Studio.

## Quick start

Use Node.js 22 or later. Python 3.11 or later serves the static export locally.

```sh
npm ci
npm run dev
```

Open [SolarAtlas in development](http://127.0.0.1:3000). Build and preview the production export with these commands.

```sh
npm run build
npm run serve
```

Open [the static preview](http://127.0.0.1:8080/). The build writes the site to `out/`. Use a static host with directory indexes for the trailing-slash routes. Charts, data, map geometry, fonts and illustrations are bundled for offline use after the build.

## Screens

![Growth Explorer world map highlighting India alongside a country ranking for installed PV capacity](docs/images/growth.jpg)

**Growth Explorer.** Choose a metric and a year, then pick countries on the map or in the ranking. The comparison chart and data table follow the same filters.

![Cost Explorer with historical solar module prices and controls for dates, index and scale](docs/images/cost.jpg)

**Cost Explorer.** Select a time range to see how its starting and ending prices compare. Switch to an index or a logarithmic scale to inspect changes across decades.

![Solar Studio rooftop simulator with INR inputs, generation and payback readouts, and a solar roof illustration](docs/images/studio.jpg)

**Solar Studio.** Adjust system size, sunlight, tariffs and subsidy to see estimated generation, annual savings and simple payback update.

![Technology page showing an exploded solar module with its photovoltaic cells selected](docs/images/technology.jpg)

**Technology.** Select a layer in the exploded module to see how the glass, cells, encapsulant and other components work together.

![India page showing the October 2026 MNRE state and union-territory comparison, with Rajasthan selected](docs/images/india.jpg)

**India.** Compare state and union-territory capacity by solar category. The October 2026 MNRE snapshot includes off-grid capacity.

## Stack

| Area | Tools |
| --- | --- |
| Application | Next.js App Router, React, Node.js |
| Language and styling | TypeScript, Tailwind CSS, Geist |
| Charts and maps | Apache ECharts, D3-geo, SVG, Natural Earth |
| Inputs and preferences | Zustand, Zod, browser local storage |
| Data preparation | Papa Parse, fast-xml-parser, fflate |
| Testing and delivery | ESLint, Vitest, Playwright, GitHub Actions, GitHub Pages |

## Refresh the data

```sh
npm run data:refresh
npm run test
npm run build
```

The refresh downloads the public inputs, validates source columns, metadata and workbook units before replacing the pinned inputs, records SHA-256 digests, and writes the normalized JSON and CSVs to `public/data/`. A production build uses the checked-in snapshots. Review diffs in coverage, hashes and source definitions before shipping a refreshed build. Change Ember's cutoff in `scripts/prepare-data.ts` when the publisher identifies a newer observed vintage. The upstream 2025 rows lack row-level estimate flags and are excluded from the observed series.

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

## GitHub Actions and Pages

[Next.js CI](.github/workflows/nextjs.yml) runs lint, type checks, unit tests, the static build and Chromium tests on pushes and pull requests to `main`. It verifies both origin-root and Pages project-path builds.

[Deploy SolarAtlas to Pages](.github/workflows/pages.yml) builds `out/` with GitHub Pages’ configured base path and deploys it through the `github-pages` environment. It runs on pushes to `main` and can also be run manually from that branch. The repository’s Pages source is set under **Settings → Pages → Build and deployment → Source → GitHub Actions**. [GitHub Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

To preview the project-site export locally, pass the same path to the build and server.

```sh
NEXT_PUBLIC_BASE_PATH=/Solar-Atlas npm run build
NEXT_PUBLIC_BASE_PATH=/Solar-Atlas npm run serve
```

Open [the project-site preview](http://127.0.0.1:8080/Solar-Atlas/). For an origin-root export, omit the variable from both commands. Set `SOLARATLAS_PORT` to choose a different local preview port.
