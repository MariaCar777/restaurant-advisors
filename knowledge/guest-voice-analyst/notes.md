# Reviews, revenue and the Review Pulse method

- Harvard Business School (Michael Luca): a one-star increase in Yelp rating was associated with a 5 to 9% increase in revenue, and the effect was driven by independent restaurants, not chains. (HBS Working Knowledge; Harvard Magazine)
- Review Pulse (Maria's app, https://zingy-mandazi-c141b6.netlify.app/) groups review words into themes with Word2Vec trained on 20,491 TripAdvisor reviews, so misspellings like "bfast" and "breakfeast" count as breakfast; rare typos are caught by spelling distance.
- Its mood score is clause-level ("great food but slow service" counts for both themes). Honest accuracy on 1,000 real TripAdvisor reviews: 94% agreement with star ratings vs 86% for always guessing positive; it catches only about 60% of negative reviews.
- Correlation is not causation: Friday wait complaints lining up with low Friday sales suggests a test (add Friday lunch staff for 4 weeks and measure), not a proven cause.

Sources:
- https://www.library.hbs.edu/working-knowledge/the-yelp-factor-are-consumer-reviews-good-for-business
- https://www.harvardmagazine.com/2011/10/hbs-study-finds-positive-yelp-reviews-lead-to-increased-business
- https://github.com/MariaCar777/review-pulse
