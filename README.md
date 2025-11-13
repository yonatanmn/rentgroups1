# Facebook Rental Group Scraper

This project contains a TypeScript/ts-node command line tool that automates a Chromium session via Puppeteer in order to discover Facebook groups dedicated to home rentals. The tool can be pointed at one or more keywords (for example "san francisco rent"), scroll through the results, and save structured metadata for each group for further analysis.

> **Important:** Respect Facebook's Terms of Service and robots.txt file. Automating login and scraping can violate the site's rules or local regulations. Use this script at your own risk, only on accounts you own, and throttle requests to avoid being rate limited or blocked.

## Features

- Logs into Facebook using credentials provided via environment variables.
- Searches for rental-oriented groups based on a list of keywords.
- Scrolls through the results page to load additional groups.
- Extracts structured data (name, URL, member count, description, and topic tags).
- De-duplicates groups found by overlapping keywords.
- Saves results as JSON or CSV for subsequent analytics workflows.

## Getting started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create an environment file**

   ```bash
   cp .env.example .env
   # Edit .env to include FACEBOOK_EMAIL and FACEBOOK_PASSWORD
   ```

3. **Run a scrape**

   ```bash
   npx ts-node src/index.ts --keywords "san francisco rent" "bay area housing" \
     --max-results 30 --output data/groups.json --format json
   ```

   Output files are written relative to the project directory. Supported formats are `json` and `csv`.

## CLI reference

```
ts-node src/index.ts [options]

Options:
  -k, --keywords <words...>   Search keywords (defaults to "homes for rent")
  -o, --output <file>         Path to the output file (defaults to group-data.json)
  -f, --format <format>       Output format: json | csv (defaults to json)
  --max-results <number>      Maximum number of groups to collect per keyword (defaults to 50)
  --headful                   Run Chromium in headed mode for debugging
  --slow-mo <ms>              Add a delay (ms) between Puppeteer actions
  -h, --help                  Show help information
```

## Extending the scraper

- Adjust the selectors in `src/facebookScraper.ts` if Facebook updates the markup.
- Add additional data extraction (e.g., latest posts, location filters) by extending the `scrapeGroupsForKeyword` method.
- Implement output adapters (database, Google Sheets, etc.) by reusing the `GroupInfo` data structure.

