# First BigQuery sizing — CarDekho web (cardekho_events_flat), 15 Dec 2026

Source: product-dashboard-487908.ga4_raw_data.cardekho_events_flat, event_name = page_view, last 60 days.
Counts are distinct user_pseudo_id (browser/device IDs, not people; expect ~1.3–1.5x more IDs than people).
One query, 53 GB scanned.

| Cohort (60d unless noted)        | Devices   |
|----------------------------------|-----------|
| All page viewers                 | 36.6M     |
| SUV (any price)                  | 22.2M     |
| SUV ₹10–20L                      | 16.6M     |
| SUV ₹10–20L, last 30d            | 8.5M      |
| SUV ₹10–20L + price-page intent  | 7.3M      |
| Hatchback ₹5–10L                 | 6.0M      |
| Sedan ₹10–20L                    | 1.7M      |
| MUV / MPV                        | 4.3M      |
| Any ₹20–50L                      | 11.2M     |
| Any ₹50L+                        | 3.8M      |

Schema findings (fixed in bq_cohorts.py / cohorts.py):
- event_date is a DATE partition column -> filter it directly (PARSE_DATE wrapper disabled pruning = full 18 TB scan).
- Flat columns exist for vehicle_segment, vehicle_price, fuel_type, page_template, oem/model -> no UNNEST needed.
- No user_id column in the flat tables -> logged-in / hashed-identity matching still needs an identity view.
- Segment values are messy ("suv cars", "suv", "sport utilities"; "mpv cars", "muv", "minivans").
- vehicle_price is a comma list of bands from filter pages; ~1/3 of page views have no price.
- Daily CarDekho web reach ~1.0M devices.

## 30-day shares loaded into the forecast (src/17_live.js, server taxonomy.json)
CarDekho web 20.03M devices + app 0.76M; BikeDekho web 8.40M + app 0.26M; people = devices × 0.75.
Car body: SUV .591, Hatch .182, Sedan .140, MUV .127, Luxury .019, Pickup .015
Car price: <5L .101, 5–10 .415, 10–15 .468, 15–20 .388, 20–30 .278, 30–50 .078, 50+ .092 (overlapping; union used)
Bike: Commuter .133, Scooter .193, Sports .280, Cruiser .061, Adventure .044; price <1L .254, 1–2 .317, 2–3 .199, 3–5 .134, 5+ .060
Fuel EV .125, Petrol .626, Diesel .257, CNG .214 · Used .085 · On-road price .293, Compare .065, EMI .025
Repeat .407 · Active in 7d .288, 14d .525
Co-occurrence boost for live dims: 1.13 (measured), sample dims keep 1.45. Not yet live: ZigWheels, brand, model, intent level, city tier.

## Brand / model shares (added 15 Dec, 22 GB scanned)
Share of all CarDekho + BikeDekho 30-day users. Top car brands: Maruti .156, Tata .140, Mahindra .136, Toyota .090, Hyundai .088,
Honda (car+2W) .070, Kia .053, Skoda+VW .053. Two-wheelers: TVS .045, Hero .041, Bajaj .040, RE .034, Yamaha .026.
Top models: Brezza, Innova Hycross, Punch, Thar, Sierra, Fronx, Scorpio N, Swift, Creta, Nexon (each ~2–2.8%).
Added to the taxonomy: Yamaha, Renault, JSW MG, Nissan, Land Rover, Suzuki 2W; Hycross, Punch, Thar, Sierra, Fronx, Venue,
Sonet, Kylaq, Splendor Plus, Hunter 350. Not in the top 45 (sample kept): Honda City, Ather Rizta.

## Location (added 15 Dec, 18 GB scanned)
Each user's most frequent GA4 city, CarDekho + BikeDekho, 27.0M devices with a known city.
Geo split: Delhi NCR 8.6%, Bengaluru 6.0%, Pune 4.5%, Hyderabad 4.4%, Chennai 4.3%, Mumbai 3.8%, Jaipur 3.7%, Lucknow 3.6%,
Ahmedabad 3.3%, Kolkata 2.2%, Chandigarh tricity 0.8%, rest of India 54.9% (sample had Delhi 14%, Mumbai 11%).
City tier: metro 37.0%, tier 1 38.3%, tier 2+ 24.7%. Mumbai looks low — GA4 may label some suburbs separately; worth a check.

## Intent level (added 15 Dec, 92 GB scanned — all events, for lead signals)
High: in the last 14 days, any of on-road price / EMI-loan / dealer-showroom / compare pages, or a lead (lead_type set).
Medium: not high; model or variant pages on 2+ days or 3+ model pages in 30 days. Low: everyone else.
CarDekho 4.77M / 5.61M / 9.66M of 20.05M; BikeDekho 1.83M / 1.45M / 5.18M of 8.46M → combined .232 / .248 / .521.
"Hot" temperature now = high intent, cohort share .232 (was .22). Definitions shown on ⓘ icons in the app.

## Monthly refresh (from 15 Dec)
All numbers above now live in src/live_data.json (read by the app via build.py and copied to the backend taxonomy).
`python connector/bq_calibrate.py --estimate` (free dry run) → `python connector/bq_calibrate.py` (~190 GB, ≈ ₹100; needs
`gcloud auth application-default login` or the ReachIQ service account) → `python3 build.py` → `node server/tests/regen_fixtures.js`
→ `cd server && pytest -q` → push. Once the service account and Cloud Scheduler exist, this runs on the 2nd of each month.
