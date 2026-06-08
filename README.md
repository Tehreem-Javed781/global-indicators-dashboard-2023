# Global Health Statistics Dashboard
### DSC327 – Data Visualization Techniques | BDS 6

An interactive web-based dashboard built with **D3.js v7** exploring the Kaggle [World Data 2023](https://www.kaggle.com/datasets/nelgiriyewithana/countries-of-the-world-2023) dataset across **14 visualizations**.

---

## Project Structure

```
global-health-viz/
│
├── index.html                  ← Main dashboard (open this in browser)
│
├── preprocessing.py            ← Step 1: Clean raw CSV → data/data.js
├── eda.py                      ← Step 2: EDA charts → eda_outputs/
│
├── css/
│   └── style.css               ← Dark theme stylesheet
│
├── js/
│   ├── main.js                 ← Entry point, stats, utilities, nav
│   ├── chart1_choropleth.js    ← World choropleth map
│   ├── chart2_bubble.js        ← GDP vs Life Expectancy bubble
│   ├── chart3_gdpbar.js        ← GDP rankings horizontal bar
│   ├── chart4_scatter_birth.js ← Birth rate vs Infant mortality
│   ├── chart5_heatmap.js       ← Correlation heatmap
│   ├── chart6_histogram.js     ← Life expectancy distribution + KDE
│   ├── chart7_treemap.js       ← Population treemap (zoomable)
│   ├── chart8_physicians.js    ← Healthcare access scatter
│   ├── chart9_co2.js           ← CO₂ emissions bar
│   ├── chart10_urban.js        ← Urbanization vs wealth scatter
│   ├── chart11_unemployment.js ← Unemployment lollipop
│   ├── chart12_education.js    ← Education enrollment grouped bars
│   ├── chart13_fertility.js    ← Fertility rate strip plot
│   └── chart14_parallel.js     ← Parallel coordinates
│
├── data/                       ← Created by preprocessing.py
│   ├── world-data-2023.csv     ← ← ← PUT KAGGLE CSV HERE
│   ├── world_data_clean.csv    ← Cleaned data (auto-generated)
│   └── data.js                 ← JS data file (auto-generated)
│
└── eda_outputs/                ← Created by eda.py
    ├── 01_missing_values.png
    ├── 02_distributions.png
    ├── 03_correlation_heatmap.png
    ├── 04_life_exp_gdp.png
    ├── 05_top_gdp.png
    ├── 06_boxplots_continent.png
    ├── 07_birth_infant.png
    └── eda_summary.txt
```

---

## Quick Setup (5 Steps)

### Step 1 — Download the Dataset

1. Go to: https://www.kaggle.com/datasets/nelgiriyewithana/countries-of-the-world-2023
2. Click **Download** (you need a free Kaggle account)
3. Extract the ZIP → you get `world-data-2023.csv`
4. **Place `world-data-2023.csv` inside the `data/` folder**

```
data/world-data-2023.csv    ← must be exactly here
```

---

### Step 2 — Install Python Dependencies

You need Python 3.8+ with these libraries:

```bash
pip install pandas numpy matplotlib seaborn scipy
```

Or with conda:

```bash
conda install pandas numpy matplotlib seaborn scipy
```

---

### Step 3 — Run Preprocessing

```bash
cd global-health-viz
python preprocessing.py
```

**Expected output:**
```
[✓] Loaded: data/world-data-2023.csv  (195 rows × 35 cols)
[✓] Dropped N rows missing essential columns. Remaining: ~170+
[✓] Saved: data/world_data_clean.csv
[✓] Saved: data/data.js  (~170 records)
[✓] Preprocessing complete. Open index.html in a browser.
```

This creates `data/data.js` which the dashboard loads.

---

### Step 4 — Run EDA (Optional but Recommended)

```bash
python eda.py
```

Generates 7 EDA charts into `eda_outputs/` and a summary text file.
These are **static matplotlib charts** for your report/documentation.

---

### Step 5 — Open the Dashboard

**Option A – Direct file (simplest):**
Just double-click `index.html` or drag it into Chrome/Firefox.

> The choropleth map loads GeoJSON from GitHub CDN — internet connection required for that chart only. All other charts work fully offline.

**Option B – Local server (recommended for all features):**

Using Python:
```bash
cd global-health-viz
python -m http.server 8080
# Then open: http://localhost:8080
```

Using Node.js:
```bash
npx serve .
# Then open the URL shown in terminal
```

Using VS Code:
- Install **Live Server** extension
- Right-click `index.html` → **Open with Live Server**

---

## Visualizations (14 Charts)

| # | Chart | Type | Key Interaction |
|---|-------|------|----------------|
| 1 | Global Life Expectancy | **Choropleth Map** | Zoom/pan, metric switcher |
| 2 | Population Treemap | **Treemap** | Click continent to zoom in |
| 3 | GDP Rankings | **Horizontal Bar** | Top N selector, metric toggle |
| 4 | GDP vs Life Expectancy | **Bubble Chart** | Continent filter, hover |
| 5 | Urbanization & Wealth | **Scatter Plot** | Hover tooltips |
| 6 | Birth Rate vs Infant Mortality | **Scatter Plot** | Life exp. color scale |
| 7 | Healthcare Access | **Scatter Plot** | GDP color scale |
| 8 | Life Exp. Distribution | **Histogram + KDE** | Continent filter |
| 9 | Fertility by Continent | **Strip Plot** | Hover per country |
| 10 | CO₂ Emissions | **Horizontal Bar** | Total vs per-capita toggle |
| 11 | Unemployment Rates | **Lollipop Chart** | Hover details |
| 12 | Education Enrollment | **Grouped Bar** | Primary vs Tertiary |
| 13 | Correlation Heatmap | **Heatmap** | Hover for r-value |
| 14 | Parallel Coordinates | **Parallel Coords** | Drag axes, brush to filter |

---

## Design Decisions

- **Dark theme** (`#080a0f` base) for reduced eye strain and modern aesthetic
- **D3.js v7** for all interactive visualizations
- **Syne** (headings) + **DM Mono** (data labels) + **DM Sans** (body) typography
- Continent color palette: Orange=Africa, Cyan=Asia, Purple=Europe, Green=N.America, Yellow=S.America, Pink=Oceania
- All charts include hover tooltips with multi-field country details
- Sidebar navigation with scroll-spy active state

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Dashboard shows "Run preprocessing.py first" | Run `python preprocessing.py` and check `data/data.js` was created |
| CSV not found error | Make sure file is at `data/world-data-2023.csv` (exact filename) |
| Map doesn't load | Needs internet. Try Option B (local server) |
| Charts look cut off | Use Option B (local server) instead of opening file directly |
| Python import error | Run `pip install pandas numpy matplotlib seaborn scipy` |
| EDA fails | Must run `preprocessing.py` first |

---

## Dependencies

| Library | Version | CDN |
|---------|---------|-----|
| D3.js | v7 | d3js.org |
| TopoJSON | v3 | jsdelivr |
| Google Fonts | Syne, DM Mono, DM Sans | fonts.googleapis.com |

No npm/webpack needed. Everything loads from CDN + local files.

---

## Team

Course: DSC327 – Data Visualization Techniques  
Class: BDS 6  
Due Date: 17-06-2026

Members: Tehreem Javed (FA23-BDS-041)

         Harram Mansoor Khan (FA23-BDS-014)

---

## Dataset Citation

Giriyewithana, N. (2023). *Countries of the World 2023*. Kaggle.  
https://www.kaggle.com/datasets/nelgiriyewithana/countries-of-the-world-2023
