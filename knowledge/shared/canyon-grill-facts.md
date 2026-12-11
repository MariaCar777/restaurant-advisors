# Canyon Grill fact sheet (DEMO DATA)

Canyon Grill is a fictional independent restaurant with 2 locations in Utah County, matching the Ideal Customer Profile of the Review Pulse business (independent restaurant groups, 2 to 5 locations, 15 to 100 employees). All numbers come from the Review Pulse sample data (12 weeks, 2026-01-05 to 2026-03-29, 84 days). It is demo data: say so when it matters.

## Sales (POS export: date, item, quantity, revenue)
- Total revenue: $296,882 over 12 weeks (about $3,534 per day; about $1.29M annualized).
- Items sold: 39,244.
- Weekly revenue grew from $21,994 (week 1) to $26,696 (week 12), about +21%:
  21,994 | 23,146 | 22,748 | 23,936 | 24,017 | 24,757 | 25,018 | 26,347 | 25,919 | 26,045 | 26,259 | 26,696

### Average revenue per day, by weekday
| Day | Avg revenue | vs overall daily avg |
|---|---|---|
| Monday | $2,974 | -16% |
| Tuesday | $3,295 | -7% |
| Wednesday | $3,305 | -6% |
| Thursday | $3,548 | 0% |
| **Friday** | **$2,834** | **-20% (weakest)** |
| **Saturday** | **$4,849** | **+37% (strongest)** |
| Sunday | $3,935 | +11% |

Friday averages $2,015 less than Saturday (42% lower).

### Items (12 weeks)
| Item | Units | Revenue | Price | ASSUMED plate cost* |
|---|---|---|---|---|
| Green chile burger | 3,995 | $57,928 | $14.50 | $4.90 |
| Breakfast burrito | 4,357 | $47,927 | $11.00 | $3.10 |
| Fry sauce fries | 5,760 | $31,680 | $5.50 | $1.10 |
| Chicken club | 2,105 | $27,365 | $13.00 | $4.20 |
| Huckleberry shake | 3,143 | $22,001 | $7.00 | $2.10 |
| Soda | 7,494 | $20,608 | $2.75 | $0.40 |
| Coffee | 6,509 | $19,527 | $3.00 | $0.45 |
| Fish tacos | 1,324 | $17,874 | $13.50 | $4.60 |
| Steak salad | 1,137 | $17,055 | $15.00 | $5.70 |
| Pancake stack | 1,651 | $14,859 | $9.00 | $1.80 |
| Pastrami sandwich | 1,051 | $14,714 | $14.00 | $5.20 |
| Kids quesadilla | 371 | $2,412 | $6.50 | $1.60 |
| Veggie wrap | 189 | $1,984 | $10.50 | $3.20 |
| Tuesday soup special | 158 | $948 | $6.00 | $1.50 |

*Plate costs are ASSUMPTIONS for the demo (typical 20 to 38% food cost by item type). Real recipe costs are needed before acting on menu-engineering results.

Not in the data: food and labor costs, labor hours, guest counts, hourly sales, which location. Ask for these when an answer depends on them.

## Guest reviews (214 reviews, Review Pulse NLP)
- Star ratings: 5 stars 91, 4 stars 43, 3 stars 3, 2 stars 66, 1 star 11.
- Overall mood (text): 63% positive, 4% neutral, 34% negative.
- 52 of the 214 reviews were written about Fridays; 24 of those were 1 or 2 stars.

| Theme | Mentions | Mood | Example |
|---|---|---|---|
| Wait time | 59 | 91% negative | "Food was great but we waited 40 minutes on a Friday." |
| Staff and service | 54 | 65% positive | "Host was rude when we asked about the wait." / "Our server was so friendly with the kids." |
| Food quality | 44 | 73% positive | "Green chile burger is the best in Provo." / "Fries came out cold this time." |
| Cleanliness | 18 | 56% negative | "Tables were sticky and the restroom needed attention." |
| Breakfast | 30 | 100% positive | "Best bfast burrito in Utah County!" |

- 39% of the negative wait-time mentions are from Fridays (an even spread would be about 14%). This lines up with Friday being the weakest sales day: a correlation worth testing, not proof of cause.
- Review Pulse method: Word2Vec theme words (trained on 20,491 TripAdvisor reviews) + spelling-distance typo matching + clause-level sentiment. Catches about 60% of negative reviews on real data.
