"""
preprocessing.py
Global Health Statistics – Data Cleaning & Preparation
DSC327 – Data Visualization Techniques

Run: python preprocessing.py
Input : world-data-2023.csv   (Kaggle download, placed in project root)
Output: data/world_data_clean.csv
        data/data.js           (JS variable – loaded directly by index.html)
"""

import pandas as pd
import numpy as np
import json, os, sys, re

# ─── 1. LOAD ──────────────────────────────────────────────────────────────────
CSV_CANDIDATES = ['world-data-2023.csv', 'data/world-data-2023.csv',
                  'world_data_2023.csv',  'data/world_data_2023.csv']

df = None
for path in CSV_CANDIDATES:
    if os.path.exists(path):
        df = pd.read_csv(path, encoding='utf-8', low_memory=False)
        print(f"[✓] Loaded: {path}  ({df.shape[0]} rows × {df.shape[1]} cols)")
        break

if df is None:
    sys.exit("❌  CSV not found. Place 'world-data-2023.csv' in the project root and re-run.")

# ─── 2. CLEAN COLUMN NAMES ───────────────────────────────────────────────────
# Strip whitespace and newlines in headers
df.columns = [c.strip().replace('\n', ' ') for c in df.columns]

# Flexible rename map (handles slight naming differences across Kaggle versions)
RENAME = {
    'Density (P/Km2)':                           'Density',
    'Density\n(P/Km2)':                          'Density',
    'Agricultural Land( %)':                     'Agricultural_Land_Pct',
    'Agricultural Land (%)':                     'Agricultural_Land_Pct',
    'Land Area(Km2)':                            'Land_Area_Km2',
    'Land Area (Km2)':                           'Land_Area_Km2',
    'Armed Forces size':                         'Armed_Forces_Size',
    'Armed Forces Size':                         'Armed_Forces_Size',
    'Birth Rate':                                'Birth_Rate',
    'Calling Code':                              'Calling_Code',
    'Capital/Major City':                        'Capital_City',
    'Co2-Emissions':                             'CO2_Emissions',
    'CO2-Emissions':                             'CO2_Emissions',
    'CPI Change (%)':                            'CPI_Change_Pct',
    'Currency-Code':                             'Currency_Code',
    'Currency Code':                             'Currency_Code',
    'Fertility Rate':                            'Fertility_Rate',
    'Forested Area (%)':                         'Forested_Area_Pct',
    'Gasoline Price':                            'Gasoline_Price',
    'Gross primary education enrollment (%)':    'Primary_Education_Enrollment',
    'Gross tertiary education enrollment (%)':   'Tertiary_Education_Enrollment',
    'Infant mortality':                          'Infant_Mortality',
    'Infant Mortality':                          'Infant_Mortality',
    'Largest city':                              'Largest_City',
    'Largest City':                              'Largest_City',
    'Life expectancy':                           'Life_Expectancy',
    'Life Expectancy':                           'Life_Expectancy',
    'Maternal mortality ratio':                  'Maternal_Mortality_Ratio',
    'Maternal Mortality Ratio':                  'Maternal_Mortality_Ratio',
    'Minimum wage':                              'Minimum_Wage',
    'Minimum Wage':                              'Minimum_Wage',
    'Official language':                         'Official_Language',
    'Official Language':                         'Official_Language',
    'Out of pocket health expenditure':          'OOP_Health_Expenditure',
    'Out of Pocket Health Expenditure':          'OOP_Health_Expenditure',
    'Physicians per thousand':                   'Physicians_Per_Thousand',
    'Physicians Per Thousand':                   'Physicians_Per_Thousand',
    'Population: Labor force participation (%)': 'Labor_Force_Participation',
    'Population Labor force participation (%)':  'Labor_Force_Participation',
    'Tax revenue (%)':                           'Tax_Revenue_Pct',
    'Tax Revenue (%)':                           'Tax_Revenue_Pct',
    'Total tax rate':                            'Total_Tax_Rate',
    'Total Tax Rate':                            'Total_Tax_Rate',
    'Unemployment rate':                         'Unemployment_Rate',
    'Unemployment Rate':                         'Unemployment_Rate',
    'Urban_population':                          'Urban_Population',
    'Urban Population':                          'Urban_Population',
}
df = df.rename(columns={k: v for k, v in RENAME.items() if k in df.columns})

# ─── 3. CLEAN NUMERIC VALUES ─────────────────────────────────────────────────
NUMERIC_COLS = [
    'Density', 'Agricultural_Land_Pct', 'Land_Area_Km2', 'Armed_Forces_Size',
    'Birth_Rate', 'CO2_Emissions', 'CPI', 'CPI_Change_Pct', 'Fertility_Rate',
    'Forested_Area_Pct', 'Gasoline_Price', 'GDP',
    'Primary_Education_Enrollment', 'Tertiary_Education_Enrollment',
    'Infant_Mortality', 'Life_Expectancy', 'Maternal_Mortality_Ratio',
    'OOP_Health_Expenditure', 'Physicians_Per_Thousand', 'Population',
    'Labor_Force_Participation', 'Tax_Revenue_Pct', 'Total_Tax_Rate',
    'Unemployment_Rate', 'Urban_Population', 'Latitude', 'Longitude',
]

def parse_numeric(series):
    """Remove commas, %, $, and other non-numeric chars, then cast to float."""
    s = series.astype(str).str.strip()
    s = s.str.replace(r'[$,%]', '', regex=True)
    s = s.str.replace(r'\s', '', regex=True)
    s = s.str.replace(r',', '', regex=False)
    s = s.replace({'nan': np.nan, 'None': np.nan, '': np.nan, 'N/A': np.nan, '-': np.nan})
    return pd.to_numeric(s, errors='coerce')

for col in NUMERIC_COLS:
    if col in df.columns:
        df[col] = parse_numeric(df[col])

# ─── 4. DERIVED COLUMNS ───────────────────────────────────────────────────────
df['GDP_Per_Capita']      = np.where(df['Population'] > 0, df['GDP'] / df['Population'], np.nan)
df['Urban_Population_Pct']= np.where(df['Population'] > 0,
                                      df['Urban_Population'] / df['Population'] * 100, np.nan)

# ─── 5. CONTINENT MAPPING ────────────────────────────────────────────────────
CONTINENT = {
    # Africa
    **{c: 'Africa' for c in [
        'Algeria','Angola','Benin','Botswana','Burkina Faso','Burundi','Cabo Verde',
        'Cameroon','Central African Republic','Chad','Comoros','Congo',
        'Democratic Republic of the Congo','Republic of the Congo','Djibouti','Egypt',
        'Equatorial Guinea','Eritrea','Eswatini','Ethiopia','Gabon','Gambia','Ghana',
        'Guinea','Guinea-Bissau','Ivory Coast',"Côte d'Ivoire",'Kenya','Lesotho',
        'Liberia','Libya','Madagascar','Malawi','Mali','Mauritania','Mauritius',
        'Morocco','Mozambique','Namibia','Niger','Nigeria','Rwanda',
        'Sao Tome and Principe','São Tomé and Príncipe','Senegal','Seychelles',
        'Sierra Leone','Somalia','South Africa','South Sudan','Sudan','Tanzania',
        'Togo','Tunisia','Uganda','Zambia','Zimbabwe',
    ]},
    # Asia
    **{c: 'Asia' for c in [
        'Afghanistan','Armenia','Azerbaijan','Bahrain','Bangladesh','Bhutan','Brunei',
        'Cambodia','China','Cyprus','Georgia','India','Indonesia','Iran','Iraq',
        'Israel','Japan','Jordan','Kazakhstan','Kuwait','Kyrgyzstan','Laos','Lebanon',
        'Malaysia','Maldives','Mongolia','Myanmar','Nepal','North Korea','Oman',
        'Pakistan','Palestine','Philippines','Qatar','Saudi Arabia','Singapore',
        'South Korea','Sri Lanka','Syria','Taiwan','Tajikistan','Thailand',
        'Timor-Leste','Turkey','Turkmenistan','United Arab Emirates','Uzbekistan',
        'Vietnam','Yemen',
    ]},
    # Europe
    **{c: 'Europe' for c in [
        'Albania','Andorra','Austria','Belarus','Belgium','Bosnia and Herzegovina',
        'Bulgaria','Croatia','Czech Republic','Czechia','Denmark','Estonia','Finland',
        'France','Germany','Greece','Hungary','Iceland','Ireland','Italy','Kosovo',
        'Latvia','Liechtenstein','Lithuania','Luxembourg','Malta','Moldova','Monaco',
        'Montenegro','Netherlands','North Macedonia','Norway','Poland','Portugal',
        'Romania','Russia','San Marino','Serbia','Slovakia','Slovenia','Spain',
        'Sweden','Switzerland','Ukraine','United Kingdom','Vatican City',
    ]},
    # North America
    **{c: 'North America' for c in [
        'Antigua and Barbuda','Bahamas','Barbados','Belize','Canada','Costa Rica',
        'Cuba','Dominica','Dominican Republic','El Salvador','Grenada','Guatemala',
        'Haiti','Honduras','Jamaica','Mexico','Nicaragua','Panama',
        'Saint Kitts and Nevis','Saint Lucia','Saint Vincent and the Grenadines',
        'Trinidad and Tobago','United States','United States of America',
    ]},
    # South America
    **{c: 'South America' for c in [
        'Argentina','Bolivia','Brazil','Chile','Colombia','Ecuador','Guyana',
        'Paraguay','Peru','Suriname','Uruguay','Venezuela',
    ]},
    # Oceania
    **{c: 'Oceania' for c in [
        'Australia','Fiji','Kiribati','Marshall Islands','Micronesia','Nauru',
        'New Zealand','Palau','Papua New Guinea','Samoa','Solomon Islands',
        'Tonga','Tuvalu','Vanuatu',
    ]},
}
df['Continent'] = df['Country'].map(CONTINENT).fillna('Other')

# ─── 6. DROP ROWS WITH NO ESSENTIAL DATA ─────────────────────────────────────
essential = ['Country', 'Life_Expectancy', 'GDP', 'Population']
before = len(df)
df = df.dropna(subset=[c for c in essential if c in df.columns])
print(f"[✓] Dropped {before - len(df)} rows missing essential columns. Remaining: {len(df)}")

# ─── 7. SAVE OUTPUTS ─────────────────────────────────────────────────────────
os.makedirs('data', exist_ok=True)

# 7a. Clean CSV
df.to_csv('data/world_data_clean.csv', index=False)
print(f"[✓] Saved: data/world_data_clean.csv  ({df.shape})")

# 7b. JavaScript data file (loaded directly by index.html – no server needed)
records = []
for _, row in df.iterrows():
    rec = {}
    for col in df.columns:
        val = row[col]
        if pd.isna(val):
            rec[col] = None
        elif isinstance(val, (np.integer,)):
            rec[col] = int(val)
        elif isinstance(val, (np.floating,)):
            rec[col] = round(float(val), 4)
        else:
            rec[col] = val
    records.append(rec)

with open('data/data.js', 'w', encoding='utf-8') as f:
    f.write('// Auto-generated by preprocessing.py — do not edit manually\n')
    f.write('window.WORLD_DATA = ')
    f.write(json.dumps(records, ensure_ascii=False))
    f.write(';\n')
print(f"[✓] Saved: data/data.js  ({len(records)} records)")

# ─── 8. QUICK SUMMARY ────────────────────────────────────────────────────────
print('\n' + '='*60)
print('DATASET SUMMARY')
print('='*60)
print(f"Total countries : {len(df)}")
print(f"Columns         : {len(df.columns)}")
print(f"\nKey numeric stats:")
key = ['Life_Expectancy','GDP_Per_Capita','Birth_Rate','Infant_Mortality',
       'Physicians_Per_Thousand','CO2_Emissions','Fertility_Rate']
key = [c for c in key if c in df.columns]
print(df[key].describe().round(2).to_string())
print(f"\nMissing values (top 10):")
mv = df.isnull().sum().sort_values(ascending=False).head(10)
print(mv[mv > 0].to_string())
print('\n[✓] Preprocessing complete. Open index.html in a browser.')
