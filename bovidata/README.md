# BoviData Portal Mockup

Serverless static HTML + JS mockup for BoviData veterinary metabolic and calf health analytics dashboards (`file://` compatible, no backend or HTTP server required).

## Quick Start

1. Clone or download this repository.
2. Open `BoviData_Portal_Menu.html` directly in a modern browser (Edge / Chrome).
3. Navigate dashboards, Measurement Calendar, Test Results, User Profile, and Settings without running a web server.

## Structure

- `BoviData_Portal_Menu.html`: Main portal shell (sidebar navigation, Test Results with live `DIM` / `WOA` / `Parity` editing synced via `postMessage` & `localStorage`, Measurement Calendar, User Profile, Settings)
- Individual slide views:
  - `BoviData_Transition.html`
  - `BoviData_DownerCow.html`
  - `BoviData_LiverFunction.html` (supports `Liver Fxn 2` and `Liver Fxn 3` with measured-item display filtering)
  - `BoviData_NutriBalance_Plot.html`, `BoviData_NutriBalance_Table.html`
  - `BoviData_CalfNutri_Colostrum.html`, `BoviData_CalfNutri_Plot.html` (`1-16w` Weeks of Age scale)
- `js/bovidata-common.js`, `css/*.css`: Shared utilities, branding configuration, and stylesheets
- `data/*.data.js`: Anonymized EU Top 50 dataset bundled as global JS variables (`>= 2023-01-01`, excluding legacy `Downer Cow`):
  - `portal_menu_records.data.js`: 3,301 records across 50 anonymized farms (`Farm_01`–`Farm_50`)
  - `transition.data.js`: 15,900 parameter points
  - `downer_cow.data.js`: 148 records (`Downer Cow 3`)
  - `liver_function.data.js`: 188 records (`Liver Fxn 2`: 186, `Liver Fxn 3`: 2)
  - `nutri_balance_plot.data.js`, `nutri_balance_table.data.js`: 166 records each
  - `calf_nutri_plot.data.js`, `calf_nutri_colostrum.data.js`: 149 records each
- `logo/logo_klevet.jpeg`: Clinic header/PDF logo asset

## UI Architecture & Component Boundaries

### 1. Global Header (`css/bovidata-header.css`, `js/bovidata-common.js` -> `BoviData.buildHeaderHtml`)
- **Shared Slide Header (7 Views)**:
  - Transition (`BoviData_Transition.html`)
  - Nutri Balance Plot (`BoviData_NutriBalance_Plot.html`)
  - Nutri Balance Table (`BoviData_NutriBalance_Table.html`)
  - Calf Nutri Plot (`BoviData_CalfNutri_Plot.html`)
  - Calf Nutri Colostrum (`BoviData_CalfNutri_Colostrum.html`)
  - Downer Cow (`BoviData_DownerCow.html`)
  - Liver Function (`BoviData_LiverFunction.html`)
  - *Features*: Unified sticky header, slide switching dropdown (`Transition`, `Nutri Balance`, `Calf Nutri`, `Downer Cow`, `Liver Function`), dynamic view tabs (`Colostrum` / `Data table` / `Chart` / `Test Results`), and Report Basket drawer integration.
- **Portal Shell Header (`BoviData_Portal_Menu.html`)**:
  - Independent master portal header tailored for clinic administration, test results registry, and master settings (intentionally isolated from slide-navigation tabs).

### 2. Toolbar Boundaries (`BoviData.buildToolbarHtml`)
- **Scatter Plot Views (Shared)**:
  - Transition, Nutri Balance Plot, Calf Nutri Plot share `BoviData.buildToolbarHtml` (Farm selection, Date preset/filter, DIM/Date toggle, Stage filter).
- **Specialized Views (Dedicated Toolbars)**:
  - Downer Cow & Liver Function: Diagnostic cards, stage evaluators, parameter drawers.
  - Nutri Balance Table & Calf Nutri Colostrum: Passive immunity & nutritional tabular search/filters.
