"""
eda.py
Exploratory Data Analysis – Global Health Statistics
DSC327 – Data Visualization Techniques

Run AFTER preprocessing.py:
    python eda.py

Outputs:  eda_outputs/01_missing_values.png
          eda_outputs/02_distributions.png
          eda_outputs/03_correlation_heatmap.png
          eda_outputs/04_life_exp_gdp.png
          eda_outputs/05_top_gdp.png
          eda_outputs/06_boxplots_continent.png
          eda_outputs/07_birth_infant.png
          eda_outputs/eda_summary.txt
"""

import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import matplotlib.gridspec as gridspec
from matplotlib.ticker import FuncFormatter
import seaborn as sns
import os, warnings
warnings.filterwarnings('ignore')

# ── Load ──────────────────────────────────────────────────────────────────────
CSV = 'data/world_data_clean.csv'
if not os.path.exists(CSV):
    raise FileNotFoundError(f"Run preprocessing.py first — '{CSV}' not found.")

df = pd.read_csv(CSV, low_memory=False)
os.makedirs('eda_outputs', exist_ok=True)

# ── Dark style ────────────────────────────────────────────────────────────────
plt.style.use('dark_background')
PALETTE = ['#00d4ff','#00ff88','#ff6b35','#ff3d7f','#ffd60a','#9b5de5','#4361ee']
BG   = '#0a0b0f'
CARD = '#13151c'
sns.set_palette(PALETTE)

def savefig(name):
    path = f'eda_outputs/{name}'
    plt.savefig(path, dpi=150, bbox_inches='tight', facecolor=BG)
    plt.close()
    print(f'  [✓] {path}')

# ─── FIGURE 1 – MISSING VALUES ───────────────────────────────────────────────
print('[1] Missing Values...')
mv = (df.isnull().sum() / len(df) * 100).sort_values(ascending=False)
mv = mv[mv > 0]

fig, ax = plt.subplots(figsize=(14, 5), facecolor=BG)
ax.set_facecolor(CARD)
bars = ax.bar(range(len(mv)), mv.values, color=PALETTE[2], edgecolor='none', width=0.7)
ax.set_xticks(range(len(mv)))
ax.set_xticklabels([c.replace('_', ' ') for c in mv.index], rotation=45, ha='right', fontsize=9)
ax.set_ylabel('Missing (%)', color='#aaa')
ax.set_title('Missing Values by Column', fontsize=14, color='white', pad=12, fontweight='bold')
ax.tick_params(colors='#888')
for spine in ax.spines.values():
    spine.set_edgecolor('#333')
ax.yaxis.grid(True, color='#222', linewidth=0.5)
ax.set_axisbelow(True)
for bar, val in zip(bars, mv.values):
    if val > 2:
        ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.5,
                f'{val:.1f}%', ha='center', va='bottom', fontsize=8, color='#ccc')
plt.tight_layout()
savefig('01_missing_values.png')

# ─── FIGURE 2 – DISTRIBUTIONS ────────────────────────────────────────────────
print('[2] Distributions...')
key_vars = [
    ('Life_Expectancy',            'Life Expectancy (years)',         PALETTE[0]),
    ('GDP_Per_Capita',             'GDP per Capita (USD)',            PALETTE[1]),
    ('Birth_Rate',                 'Birth Rate (per 1000)',           PALETTE[2]),
    ('Infant_Mortality',           'Infant Mortality (per 1000)',     PALETTE[3]),
    ('Physicians_Per_Thousand',    'Physicians per 1000',            PALETTE[4]),
    ('Fertility_Rate',             'Fertility Rate',                 PALETTE[5]),
]
fig, axes = plt.subplots(2, 3, figsize=(16, 9), facecolor=BG)
axes = axes.flatten()
for i, (col, label, color) in enumerate(key_vars):
    ax = axes[i]
    ax.set_facecolor(CARD)
    data = df[col].dropna()
    n, bins, _ = ax.hist(data, bins=30, color=color, alpha=0.75, edgecolor='none')
    # KDE overlay
    from scipy.stats import gaussian_kde
    kde = gaussian_kde(data)
    xs = np.linspace(data.min(), data.max(), 200)
    ax2 = ax.twinx()
    ax2.plot(xs, kde(xs), color='white', lw=1.5, alpha=0.7)
    ax2.set_yticks([])
    ax2.set_facecolor(CARD)
    ax.axvline(data.mean(),   color='white',   ls='--', lw=1.2, label=f'Mean  {data.mean():.1f}')
    ax.axvline(data.median(), color='#ffd60a', ls=':',  lw=1.2, label=f'Median {data.median():.1f}')
    ax.set_title(label, color='white', fontsize=10, fontweight='bold')
    ax.tick_params(colors='#888', labelsize=8)
    ax.legend(fontsize=7, loc='upper right')
    for spine in ax.spines.values():
        spine.set_edgecolor('#333')
    ax.set_facecolor(CARD)
plt.suptitle('Distribution of Key Indicators', fontsize=16, color='white', y=1.01, fontweight='bold')
plt.tight_layout()
savefig('02_distributions.png')

# ─── FIGURE 3 – CORRELATION HEATMAP ─────────────────────────────────────────
print('[3] Correlation heatmap...')
corr_cols = [c for c in [
    'Life_Expectancy','GDP_Per_Capita','Birth_Rate','Infant_Mortality',
    'Physicians_Per_Thousand','Fertility_Rate','Primary_Education_Enrollment',
    'Tertiary_Education_Enrollment','Urban_Population_Pct','CO2_Emissions',
    'Unemployment_Rate','OOP_Health_Expenditure','Maternal_Mortality_Ratio',
] if c in df.columns]

corr = df[corr_cols].corr()
labels = [c.replace('_', '\n') for c in corr_cols]

fig, ax = plt.subplots(figsize=(13, 11), facecolor=BG)
ax.set_facecolor(BG)
mask = np.triu(np.ones_like(corr, dtype=bool))
cmap = sns.diverging_palette(240, 10, as_cmap=True)
sns.heatmap(corr, mask=mask, annot=True, fmt='.2f', cmap=cmap, center=0,
            ax=ax, linewidths=0.4, linecolor='#1a1a2a',
            annot_kws={'size': 8, 'color': 'white'},
            xticklabels=labels, yticklabels=labels,
            cbar_kws={'shrink': 0.7})
ax.tick_params(colors='#aaa', labelsize=8)
ax.set_title('Correlation Matrix – Key Health & Economic Indicators',
             fontsize=14, color='white', pad=16, fontweight='bold')
plt.tight_layout()
savefig('03_correlation_heatmap.png')

# ─── FIGURE 4 – LIFE EXP vs GDP ─────────────────────────────────────────────
print('[4] Life Expectancy vs GDP...')
sub = df.dropna(subset=['Life_Expectancy','GDP_Per_Capita','Birth_Rate','Continent'])
fig, ax = plt.subplots(figsize=(13, 8), facecolor=BG)
ax.set_facecolor(CARD)
continents = sub['Continent'].unique()
c_colors = dict(zip(continents, PALETTE[:len(continents)]))
for cont in continents:
    s = sub[sub['Continent'] == cont]
    ax.scatter(np.log10(s['GDP_Per_Capita'].clip(lower=1)),
               s['Life_Expectancy'],
               c=c_colors[cont], label=cont, alpha=0.8, s=55, edgecolors='none')
# Trend line
x = np.log10(sub['GDP_Per_Capita'].clip(lower=1))
y = sub['Life_Expectancy']
z = np.polyfit(x, y, 1)
p = np.poly1d(z)
xs = np.linspace(x.min(), x.max(), 200)
ax.plot(xs, p(xs), color='white', lw=1.5, ls='--', alpha=0.6, label='Trend')
ax.set_xlabel('Log₁₀(GDP per Capita USD)', color='#aaa', fontsize=11)
ax.set_ylabel('Life Expectancy (years)', color='#aaa', fontsize=11)
ax.set_title('Life Expectancy vs GDP per Capita', fontsize=14, color='white', fontweight='bold')
ax.legend(fontsize=9)
ax.tick_params(colors='#888')
ax.yaxis.grid(True, color='#222', linewidth=0.5)
ax.xaxis.grid(True, color='#222', linewidth=0.5)
ax.set_axisbelow(True)
for spine in ax.spines.values():
    spine.set_edgecolor('#333')
plt.tight_layout()
savefig('04_life_exp_gdp.png')

# ─── FIGURE 5 – TOP 20 GDP COUNTRIES ─────────────────────────────────────────
print('[5] Top 20 GDP countries...')
top = df.nlargest(20, 'GDP')[['Country', 'GDP']].dropna()
fig, ax = plt.subplots(figsize=(12, 8), facecolor=BG)
ax.set_facecolor(CARD)
colors_bar = [PALETTE[0] if i < 3 else PALETTE[1] if i < 7 else '#555' for i in range(len(top))]
bars = ax.barh(top['Country'], top['GDP'] / 1e12, color=colors_bar, edgecolor='none', height=0.65)
for bar, val in zip(bars, top['GDP'].values):
    ax.text(bar.get_width() + 0.05, bar.get_y() + bar.get_height()/2,
            f'${val/1e12:.2f}T', va='center', fontsize=8.5, color='#ccc')
ax.set_xlabel('GDP (Trillion USD)', color='#aaa', fontsize=11)
ax.set_title('Top 20 Countries by GDP', fontsize=14, color='white', fontweight='bold')
ax.tick_params(colors='#aaa', labelsize=9)
ax.xaxis.grid(True, color='#222', linewidth=0.5)
ax.set_axisbelow(True)
for spine in ax.spines.values():
    spine.set_edgecolor('#333')
plt.gca().invert_yaxis()
plt.tight_layout()
savefig('05_top_gdp.png')

# ─── FIGURE 6 – BOX PLOTS BY CONTINENT ───────────────────────────────────────
print('[6] Life Expectancy box plots by continent...')
sub = df.dropna(subset=['Life_Expectancy','Continent'])
sub = sub[sub['Continent'] != 'Other']
fig, ax = plt.subplots(figsize=(13, 7), facecolor=BG)
ax.set_facecolor(CARD)
conts = sub['Continent'].unique()
for i, cont in enumerate(sorted(conts)):
    data = sub[sub['Continent']==cont]['Life_Expectancy']
    bp = ax.boxplot(data, positions=[i], widths=0.5,
                    patch_artist=True,
                    boxprops=dict(facecolor=PALETTE[i % len(PALETTE)], alpha=0.7),
                    medianprops=dict(color='white', lw=2),
                    whiskerprops=dict(color='#888'),
                    capprops=dict(color='#888'),
                    flierprops=dict(marker='o', color='#888', markersize=3, alpha=0.5))
ax.set_xticks(range(len(sorted(conts))))
ax.set_xticklabels(sorted(conts), rotation=20, ha='right', color='#aaa', fontsize=10)
ax.set_ylabel('Life Expectancy (years)', color='#aaa', fontsize=11)
ax.set_title('Life Expectancy Distribution by Continent', fontsize=14, color='white', fontweight='bold')
ax.tick_params(colors='#888')
ax.yaxis.grid(True, color='#222', linewidth=0.5)
ax.set_axisbelow(True)
for spine in ax.spines.values():
    spine.set_edgecolor('#333')
plt.tight_layout()
savefig('06_boxplots_continent.png')

# ─── FIGURE 7 – BIRTH RATE vs INFANT MORTALITY ───────────────────────────────
print('[7] Birth Rate vs Infant Mortality...')
sub = df.dropna(subset=['Birth_Rate','Infant_Mortality','Life_Expectancy'])
fig, ax = plt.subplots(figsize=(12, 8), facecolor=BG)
ax.set_facecolor(CARD)
sc = ax.scatter(sub['Birth_Rate'], sub['Infant_Mortality'],
                c=sub['Life_Expectancy'], cmap='RdYlGn', s=60,
                alpha=0.8, edgecolors='none', vmin=50, vmax=85)
cbar = plt.colorbar(sc, ax=ax, shrink=0.7)
cbar.set_label('Life Expectancy (years)', color='#aaa', fontsize=10)
cbar.ax.yaxis.set_tick_params(color='#888')
plt.setp(cbar.ax.yaxis.get_ticklabels(), color='#888')
ax.set_xlabel('Birth Rate (per 1,000 population)', color='#aaa', fontsize=11)
ax.set_ylabel('Infant Mortality (per 1,000 live births)', color='#aaa', fontsize=11)
ax.set_title('Birth Rate vs Infant Mortality\n(colored by Life Expectancy)', fontsize=13,
             color='white', fontweight='bold')
ax.tick_params(colors='#888')
ax.yaxis.grid(True, color='#222', lw=0.5); ax.xaxis.grid(True, color='#222', lw=0.5)
ax.set_axisbelow(True)
for spine in ax.spines.values():
    spine.set_edgecolor('#333')
plt.tight_layout()
savefig('07_birth_infant.png')

# ─── SUMMARY TEXT ─────────────────────────────────────────────────────────────
print('[8] Writing summary text...')
with open('eda_outputs/eda_summary.txt', 'w') as f:
    f.write('='*60 + '\n')
    f.write('EDA SUMMARY — Global Health Statistics\n')
    f.write('='*60 + '\n\n')
    f.write(f'Dataset shape   : {df.shape}\n')
    f.write(f'Countries       : {df["Country"].nunique()}\n')
    f.write(f'Continents      : {df["Continent"].nunique()}\n\n')
    f.write('Key Statistics:\n' + '-'*40 + '\n')
    key = ['Life_Expectancy','GDP_Per_Capita','Birth_Rate','Infant_Mortality',
           'Physicians_Per_Thousand','Fertility_Rate','CO2_Emissions']
    key = [c for c in key if c in df.columns]
    f.write(df[key].describe().round(2).to_string())
    f.write('\n\nMissing Values:\n' + '-'*40 + '\n')
    mv = df.isnull().sum().sort_values(ascending=False)
    f.write(mv[mv > 0].to_string())
    f.write('\n\nTop 5 by Life Expectancy:\n' + '-'*40 + '\n')
    f.write(df.nlargest(5,'Life_Expectancy')[['Country','Life_Expectancy','GDP_Per_Capita']].to_string(index=False))
    f.write('\n\nBottom 5 by Life Expectancy:\n' + '-'*40 + '\n')
    f.write(df.nsmallest(5,'Life_Expectancy')[['Country','Life_Expectancy','GDP_Per_Capita']].to_string(index=False))
    f.write('\n\nTop 5 by GDP per Capita:\n' + '-'*40 + '\n')
    f.write(df.nlargest(5,'GDP_Per_Capita')[['Country','GDP_Per_Capita','Life_Expectancy']].to_string(index=False))

print('\n✅ EDA complete. All outputs saved in eda_outputs/')
