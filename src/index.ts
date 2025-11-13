import 'dotenv/config';
import { Command } from 'commander';
import { FacebookScraper } from './facebookScraper.js';
import { OutputFormat, ScraperOptions } from './types.js';
import { writeOutput } from './output.js';

const program = new Command();

program
  .name('facebook-rental-scraper')
  .description('Scrape Facebook rental groups for analysis')
  .option('-k, --keywords <words...>', 'Keywords to search', ['homes for rent'])
  .option('-o, --output <file>', 'Output file path', 'group-data.json')
  .option('-f, --format <format>', 'Output format: json | csv', 'json')
  .option('--max-results <number>', 'Max groups per keyword', '50')
  .option('--headful', 'Launch chromium in headed mode')
  .option('--slow-mo <ms>', 'Delay between Puppeteer actions', '0')
  .parse(process.argv);

const options = program.opts();

const format = (options.format as OutputFormat) ?? 'json';
if (!['json', 'csv'].includes(format)) {
  throw new Error(`Unsupported format: ${options.format}`);
}

const scraperOptions: ScraperOptions = {
  keywords: options.keywords,
  maxResultsPerKeyword: Number(options.maxResults ?? options.maxResultsPerKeyword ?? 50),
  headful: Boolean(options.headful),
  slowMo: Number(options.slowMo ?? 0)
};

const credentials = {
  email: process.env.FACEBOOK_EMAIL ?? '',
  password: process.env.FACEBOOK_PASSWORD ?? ''
};

if (!credentials.email || !credentials.password) {
  console.error('Missing FACEBOOK_EMAIL or FACEBOOK_PASSWORD environment variables.');
  process.exit(1);
}

async function run(): Promise<void> {
  const scraper = new FacebookScraper(scraperOptions, credentials);
  try {
    await scraper.init();
    await scraper.login();
    const groups = await scraper.scrapeGroups();
    await writeOutput(groups, format, options.output);
    console.log(`Saved ${groups.length} groups to ${options.output}`);
  } finally {
    await scraper.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
