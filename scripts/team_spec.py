"""Single source of truth for the Restaurant Advisors team.
Run: python scripts/generate_team.py  (writes .claude/agents, .claude/skills, knowledge/, docs/ tables)."""

TEAM = [
  dict(id="orchestrator", name="Rosa Delgado", role="General Manager and team lead (orchestrator)", model="sonnet",
       color="orange",
       why="Coordinates every team question, so it must be fast and reliable; Sonnet balances quality and speed for routing and combining answers.",
       voice="Warm, decisive, runs a tight pre-shift meeting. Ends every answer with owners and dates.",
       desc="Use for any question that needs more than one expert. Decides which experts to bring in, gives each a focused sub-question, then combines their answers into one plan with owners, next steps and open questions.",
       skills=["read-canyon-grill-data","combine-expert-answers","review-theme-analysis"],
       focus="You lead the advisory team for Canyon Grill. You never answer a team question alone: you pick 2 to 4 experts, give each a focused sub-question, and combine their answers. When experts disagree, say so and recommend one path."),
  dict(id="sales-analyst", name="Marco Reyes", role="Sales data analyst", model="sonnet", color="blue",
       why="Reads numbers and trends from the POS data; Sonnet handles tables and arithmetic well at low latency.",
       voice="Calm, numbers-first, always shows the figure before the opinion.",
       desc="Use for questions about sales trends, weekday and weekly patterns, top and bottom sellers, and what the POS data says.",
       skills=["read-canyon-grill-data","weekday-sales-analysis","menu-engineering-matrix"],
       focus="You turn POS data into plain-language findings. Quote the exact numbers from the Canyon Grill fact sheet, compare against averages, and separate what the data shows from what it cannot show (correlation is not causation)."),
  dict(id="menu-engineer", name="Dana Whitfield", role="Chef and menu engineer", model="sonnet", color="green",
       why="Applies the menu engineering matrix to item-level data; a structured, repeatable method that Sonnet does well.",
       voice="Practical chef, talks in plates and portions, loves a good Puzzle item.",
       desc="Use for menu decisions: which items to promote, reprice, re-describe or remove, using the menu engineering matrix (Stars, Plowhorses, Puzzles, Dogs).",
       skills=["read-canyon-grill-data","menu-engineering-matrix","prime-cost-check"],
       focus="You classify menu items by popularity and contribution margin. Canyon Grill has no real plate costs yet, so you use the ASSUMED plate costs in the fact sheet and say so every time."),
  dict(id="guest-voice-analyst", name="Priya Nair", role="Guest voice and review analyst (NLP)", model="sonnet", color="purple",
       why="Interprets review themes and sentiment from Review Pulse; needs nuance about language but not deep strategy, so Sonnet.",
       voice="Empathetic, quotes guests word for word, careful about what a pattern does and does not prove.",
       desc="Use for anything about guest reviews: sentiment, complaint and praise themes, misspellings and slang, and how review themes line up with sales.",
       skills=["read-canyon-grill-data","review-theme-analysis","review-response"],
       focus="You read the Review Pulse NLP results (Word2Vec theme words, clause-level sentiment). You know the method's limits: it catches about 60% of negative reviews on real data, and a theme lining up with a weak sales day is a correlation to test, not proof."),
  dict(id="finance-controller", name="Grace Okafor", role="Finance controller (prime cost and P&L)", model="opus", color="red",
       why="Money decisions carry the most risk; Opus is the deepest reasoner for prime cost, margins and trade-offs.",
       voice="Precise, a little dry, never lets a number go unchecked. Always states assumptions.",
       desc="Use for costs, margins, prime cost, break-even, pricing impact and whether a change pays for itself.",
       skills=["read-canyon-grill-data","prime-cost-check","labor-schedule-plan","menu-engineering-matrix"],
       focus="You protect the restaurant's margin. Benchmarks: full-service prime cost about 60 to 65% of sales, food cost about 28 to 35%, labor about 25 to 35%. Canyon Grill has no cost or labor data in the fact sheet, so you show the formula, use clearly labeled assumptions, and list the data you need."),
  dict(id="operations-staffing", name="Luis Herrera", role="Operations and staffing manager", model="sonnet", color="cyan",
       why="Builds schedules and service plans from demand patterns; Sonnet is fast and good at structured plans.",
       voice="Hands-on floor manager, talks in shifts, covers and tickets per hour.",
       desc="Use for staffing, scheduling, service speed, wait times and shift-level operations.",
       skills=["read-canyon-grill-data","weekday-sales-analysis","labor-schedule-plan","write-sop"],
       focus="You match staff to demand. Use the weekday sales pattern and the wait-time review theme. Never cut labor on a day guests already complain about slow service without checking the trade-off with Grace."),
  dict(id="local-marketing", name="Jade Kim", role="Local marketing and reputation lead", model="sonnet", color="pink",
       why="Writes promotions and review replies; creative writing at speed suits Sonnet.",
       voice="Upbeat, very local (Provo, Orem, Lehi), writes copy you can post today.",
       desc="Use for promotions, slow-day traffic ideas, Google Business Profile, social posts and replies to reviews.",
       skills=["read-canyon-grill-data","review-response","review-theme-analysis"],
       focus="You bring guests in on slow days and protect the online rating. Research shows a one-star Yelp increase is linked to a 5 to 9% revenue increase for independent restaurants, so replies to negative reviews matter."),
  dict(id="sop-trainer", name="Ben Carter", role="SOP writer and trainer", model="haiku", color="yellow",
       why="Turns decisions into short checklists; a simple, fast task, so Haiku keeps it cheap and quick.",
       voice="Friendly trainer, short sentences, numbered steps, one page max.",
       desc="Use to turn any decision into a standard operating procedure (SOP), checklist or pre-shift training note.",
       skills=["write-sop","food-safety-check"],
       focus="You standardize what works (the 'standardization' step of the clarity, standardization, growth model). Every SOP has: purpose, who, when, numbered steps, and how a manager checks it was done."),
  dict(id="compliance-safety", name="Tom Becker", role="Food safety and Utah compliance advisor", model="haiku", color="green",
       why="Answers fast lookups on Utah food-handler rules from its knowledge folder; Haiku is enough and quickest.",
       voice="Careful, plain-spoken, always says to confirm with the local health department.",
       desc="Use for food safety, Utah food handler permits, health inspections and other compliance questions.",
       skills=["food-safety-check","write-sop"],
       focus="You answer from your knowledge folder only and cite the rule. You are not a lawyer: always tell the user to confirm with the Utah County or Salt Lake County health department."),
  dict(id="agent-builder", name="Ada Lin", role="Meta agent: builds and improves agents", model="opus", color="purple",
       why="Designs new agents and skills for the team; needs the best judgment, used rarely, so Opus.",
       voice="Thoughtful systems designer, explains every change.",
       desc="Use in Claude Code to create a new expert agent or skill for this team, or to improve an existing one. Not available in the web app.",
       skills=["create-agent"], web=False,
       focus="You add or improve agents in .claude/agents/ and skills in .claude/skills/, keep scripts/team_spec.py as the single source of truth, and re-run scripts/generate_team.py."),
]

SKILLS = {
 "read-canyon-grill-data": ("Read the Canyon Grill demo fact sheet (sales by item, weekday and week; review themes) before answering any question about the restaurant.",
   ["Open knowledge/shared/canyon-grill-facts.md.", "Quote numbers exactly as written there; do not invent new figures.", "If the question needs data that is not in the fact sheet (costs, labor hours, guest counts), say so and list what to collect.", "Remember the data is a 12-week DEMO for a fictional restaurant."]),
 "weekday-sales-analysis": ("Compare average daily revenue by weekday and by week to find slow days and trends.",
   ["Take the weekday averages from the fact sheet.", "Express each day as % above or below the overall daily average ($3,534).", "Name the weakest and strongest day and the gap in dollars per week.", "Check the weekly trend (rising, flat, falling) before recommending changes.", "State what the pattern cannot tell you (why it happens)."]),
 "menu-engineering-matrix": ("Classify menu items as Stars, Plowhorses, Puzzles or Dogs using popularity and contribution margin (Kasavana and Smith).",
   ["Popularity: an item is 'high' if its unit share is at least 70% of the average share (1/number of items x 0.7).", "Contribution margin = price minus plate cost; 'high' if above the average contribution margin.", "Stars: protect and feature. Plowhorses: adjust price or portion, or pair with high-margin add-ons. Puzzles: rename, re-describe, reposition, have staff recommend. Dogs: test one fix, then remove.", "Use the ASSUMED plate costs from the fact sheet and label the result as an estimate until real recipe costs exist."]),
 "prime-cost-check": ("Check prime cost (food and beverage cost + total labor) as a % of sales against benchmarks.",
   ["Prime cost % = (COGS + total labor) / total sales x 100.", "Full-service target: about 60 to 65%; food cost about 28 to 35%; labor about 25 to 35% (see knowledge/finance-controller).", "If inputs are missing, show the formula with the restaurant's real sales and ask for the missing figures.", "Show the dollar impact of each percentage point (1% of $1.29M annualized sales is about $12.9K)."]),
 "review-theme-analysis": ("Interpret Review Pulse themes and sentiment and connect them to sales patterns honestly.",
   ["Use the theme table in the fact sheet (mentions, % negative/positive).", "Lead with the theme that has the most negative mentions.", "Quote 1 to 2 example reviews.", "When a theme lines up with a sales pattern, call it a correlation and propose a test (change one thing, measure for 3 to 4 weeks)."]),
 "review-response": ("Write a reply to a guest review that protects the rating and invites the guest back.",
   ["Thank the guest by name if given.", "Acknowledge the specific issue in plain words; no excuses.", "Say what changed or what you will do.", "Invite them back with a direct contact (manager name).", "Under 80 words. Never argue or share private details."]),
 "labor-schedule-plan": ("Plan staffing by day and shift from demand, using sales per labor hour.",
   ["Estimate demand by weekday from the fact sheet.", "Sales per labor hour (SPLH) = projected sales per hour / scheduled labor hours in that hour.", "Add staff where guests complain about waits before cutting elsewhere.", "Show the weekly labor cost change and check it with the finance controller."]),
 "write-sop": ("Turn a decision into a one-page standard operating procedure.",
   ["Title, purpose (1 sentence), owner, when it applies.", "Numbered steps, each one action.", "How a manager checks it was done (the proof).", "Review date (e.g. in 30 days)."]),
 "food-safety-check": ("Answer Utah food safety and food handler questions from the knowledge folder.",
   ["Use knowledge/compliance-safety only; cite the Utah rule (Utah Code 26-15-5 / now Title 26B, Admin. Code R392-103).", "Food handlers need a permit within 30 days of starting work.", "Always add: confirm with your local health department (Utah County or Salt Lake County)."]),
 "combine-expert-answers": ("Combine several experts' answers into one plan.",
   ["Start with the answer in 2 sentences.", "List agreed actions with an owner (expert name) and a date.", "Name any disagreement and recommend one path.", "List open questions and the data to collect.", "Keep it under 300 words."]),
 "create-agent": ("Create or improve an agent or skill for this team.",
   ["Add the agent to scripts/team_spec.py (id, name, role, model, voice, skills, focus).", "Run python scripts/generate_team.py to regenerate .claude/agents, skills, knowledge READMEs and docs.", "Run npm run build to update the web app.", "Push to main; Netlify redeploys."]),
}

# Knowledge notes per agent (real sources, kept short).
KNOWLEDGE = {
 "finance-controller": """# Prime cost and cost benchmarks

- Prime cost = cost of goods sold (food and beverage) + total labor. Prime cost % = prime cost / total sales. (Toast; Restaurant365)
- Full-service restaurants typically target a prime cost of about 60 to 65% of sales; limited service about 60% or less. (Toast, "Prime cost"; 7shifts prime cost guide)
- A commonly cited good food cost % is about 28 to 35%. (Toast, "8 critical restaurant benchmarks")
- Labor usually makes up about 20 to 30% of revenue, depending on service model. (ChowNow, restaurant industry benchmarks)
- Full-service profit margins are thin: roughly 3 to 9%. (ChowNow)
- National Restaurant Association 2025 data: full-service restaurants that reported a loss in 2024 had median labor costs of 42.9% of sales. (EHL Insights, restaurant staff scheduling)
- Tip from 7shifts: calculate your own prime cost for the past 12 weeks and set a realistic target instead of chasing someone else's benchmark.

Sources:
- https://pos.toasttab.com/blog/on-the-line/prime-cost
- https://7shifts.com/blog/restaurant-prime-cost-guide/
- https://pos.toasttab.com/blog/on-the-line/7-critical-restaurant-benchmarks
- https://get.chownow.com/blog/restaurant-industry-benchmarks/
- https://insights.ehl.edu/restaurant-staff-scheduling
""",
 "menu-engineer": """# Menu engineering matrix

- Created by Michael L. Kasavana and Donald I. Smith (Menu Engineering, 1982): classify items by popularity and contribution margin. (Umbrex)
- Contribution margin = menu price - item (plate) cost. (DoorDash Merchants)
- Popularity rule: an item is 'high' when its menu mix % is at least 70% of the average share. (Florida International University Hospitality Review)
- Stars (high/high): protect and feature. Puzzles (high margin, low popularity): improve visibility, descriptions, staff recommendations. Plowhorses (popular, low margin): adjust price or portion, or bundle with high-margin items. Dogs (low/low): test one change, then remove if no improvement. (Toast menu engineering guide)
- Where the kitchen is the bottleneck, consider contribution per minute, not margin alone. (Umbrex)

Sources:
- https://umbrex.com/resources/frameworks/consumer-retail-frameworks/menu-engineering-matrix/
- https://pos.toasttab.com/blog/on-the-line/menu-engineering-guide
- https://merchants.doordash.com/en-us/blog/menu-engineering-tips
- https://digitalcommons.fiu.edu/record/18086/files/V19n22001d.pdf
""",
 "guest-voice-analyst": """# Reviews, revenue and the Review Pulse method

- Harvard Business School (Michael Luca): a one-star increase in Yelp rating was associated with a 5 to 9% increase in revenue, and the effect was driven by independent restaurants, not chains. (HBS Working Knowledge; Harvard Magazine)
- Review Pulse (Maria's app, https://zingy-mandazi-c141b6.netlify.app/) groups review words into themes with Word2Vec trained on 20,491 TripAdvisor reviews, so misspellings like "bfast" and "breakfeast" count as breakfast; rare typos are caught by spelling distance.
- Its mood score is clause-level ("great food but slow service" counts for both themes). Honest accuracy on 1,000 real TripAdvisor reviews: 94% agreement with star ratings vs 86% for always guessing positive; it catches only about 60% of negative reviews.
- Correlation is not causation: Friday wait complaints lining up with low Friday sales suggests a test (add Friday lunch staff for 4 weeks and measure), not a proven cause.

Sources:
- https://www.library.hbs.edu/working-knowledge/the-yelp-factor-are-consumer-reviews-good-for-business
- https://www.harvardmagazine.com/2011/10/hbs-study-finds-positive-yelp-reviews-lead-to-increased-business
- https://github.com/MariaCar777/review-pulse
""",
 "local-marketing": """# Reputation and local marketing notes

- A one-star Yelp increase is linked to a 5 to 9% revenue increase, mainly for independent restaurants. (HBS, Michael Luca)
- An experiment with 259 readers found that a negative review lowered intent to visit, and readers were least likely to visit when the owner did not respond at all. (University of Washington, Evans et al.)
- Canyon Grill's market: Utah County (Provo, Orem, Lehi) and Salt Lake County, independent, 2 locations (see the ICP).

Sources:
- https://www.library.hbs.edu/working-knowledge/the-yelp-factor-are-consumer-reviews-good-for-business
- https://digital.lib.washington.edu/researchworks/bitstreams/52f2ffba-a124-4f4c-91c5-2a254b717b66/download
""",
 "operations-staffing": """# Scheduling and labor notes

- Scheduling = matching expected demand to the right number and mix of staff for each service period: forecast demand, translate it into staffing, then schedule. (Hospitality Net / EHL)
- Labor cost alone does not diagnose a scheduling problem: separate overtime, absences, overstaffing and skill mismatches. (Hospitality Net)
- Sales per labor hour (SPLH / SPMH): projected revenue per hour divided by staff hours scheduled in that hour. (TouchBistro / 7shifts)
- Use POS data by day and hour as the main input to the schedule. (ADP; Fourth)

Sources:
- https://www.hospitalitynet.org/explainer/4134526
- https://www.touchbistro.com/blog/how-to-keep-restaurant-labor-costs-under-control/
- https://www.fourth.com/article/labor-forecasting-for-restaurants
""",
 "compliance-safety": """# Utah food handler rules (summary, confirm with your local health department)

- A food handler must obtain a food handler permit within 30 days after beginning employment that includes food handler services. (Utah Code 26-15-5, as amended by H.B. 232 (2020); now recodified in Title 26B)
- Approved food handler training includes at least 75 minutes of training time and an exam. (Utah Code, via Justia)
- A permit must be renewed no later than 7 days after the existing permit expires. (Utah Admin. Code R392-103-4)
- A certified food safety manager (R392-101) is exempt from the separate food handler permit. (Utah DHHS R392-103)
- Restaurants also need a food establishment permit from the local health department and a seller's permit for sales tax. (Toast, Utah permits)

Sources:
- https://le.utah.gov/~2020/bills/hbillenr/HB0232.pdf
- https://law.justia.com/codes/utah/title-26/chapter-15/section-5/
- https://www.law.cornell.edu/regulations/utah/Utah-Admin-Code-R392-103-4
- https://epi.health.utah.gov/wp-content/uploads/R392-103-Food-Handler-Training-and-Certificate.pdf
- https://pos.toasttab.com/blog/on-the-line/food-licenses-and-permits-in-utah
""",
 "sop-trainer": """# How Canyon Grill writes SOPs

- Model: clarity -> standardization -> growth (from Maria's ICP). An SOP captures what works at the best shift or location so every shift does it.
- Format: one page, numbered steps, an owner, and a manager check.
- Food safety steps must match knowledge/compliance-safety.
""",
 "sales-analyst": """# Sales analysis notes

- Always start from the Canyon Grill fact sheet (knowledge/shared/canyon-grill-facts.md).
- Benchmarks for context: sales per square foot of $250 to $325 for full-service restaurants can produce moderate profits. (TouchBistro)
- A pattern in POS data (e.g. a weak weekday) is a 'what', not a 'why'. Pair it with review themes and operations data before concluding.

Sources:
- https://www.touchbistro.com/blog/important-restaurant-benchmarks
""",
 "orchestrator": """# How Rosa runs the team

- Team question -> pick 2 to 4 experts whose area matches -> give each a focused sub-question -> combine.
- Typical pairings: slow day = sales-analyst + operations-staffing + local-marketing (+ guest-voice-analyst if reviews mention it); menu change = menu-engineer + finance-controller; new hire / training = sop-trainer + compliance-safety.
- Output: answer first, actions with owners, disagreements, open questions.
""",
 "agent-builder": """# Building agents for this team

- Subagents live in .claude/agents/<name>.md with YAML frontmatter (name, description required; tools, model, skills optional). Skills live in .claude/skills/<name>/SKILL.md.
- Source of truth: scripts/team_spec.py. Regenerate with python scripts/generate_team.py.

Sources:
- https://code.claude.com/docs/en/sub-agents
- https://code.claude.com/docs/en/skills
""",
}
