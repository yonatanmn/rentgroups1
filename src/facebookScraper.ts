import puppeteer, { Browser, Page } from 'puppeteer';
import { GroupInfo, ScraperOptions } from './types.js';

interface Credentials {
  email: string;
  password: string;
}

export class FacebookScraper {
  private browser?: Browser;
  private page?: Page;

  constructor(private readonly opts: ScraperOptions, private readonly credentials: Credentials) {}

  async init(): Promise<void> {
    this.browser = await puppeteer.launch({
      headless: this.opts.headful ? false : 'new',
      slowMo: this.opts.slowMo || undefined,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    this.page = await this.browser.newPage();
  }

  async close(): Promise<void> {
    await this.page?.close();
    await this.browser?.close();
  }

  async login(): Promise<void> {
    if (!this.page) throw new Error('Call init() before login');

    await this.page.goto('https://www.facebook.com/login', { waitUntil: 'networkidle2' });
    await this.page.type('#email', this.credentials.email, { delay: 30 });
    await this.page.type('#pass', this.credentials.password, { delay: 30 });
    await Promise.all([
      this.page.waitForNavigation({ waitUntil: 'networkidle2' }),
      this.page.click('button[name="login"]')
    ]);

    const url = this.page.url();
    if (url.includes('login')) {
      throw new Error('Login might have failed. Check credentials or 2FA prompts.');
    }
  }

  async scrapeGroups(): Promise<GroupInfo[]> {
    if (!this.page) throw new Error('Call init() first');
    const allGroups: GroupInfo[] = [];
    for (const keyword of this.opts.keywords) {
      const groups = await this.scrapeGroupsForKeyword(keyword);
      allGroups.push(...groups);
    }

    const deduped = this.dedupe(allGroups);
    return deduped;
  }

  private async scrapeGroupsForKeyword(keyword: string): Promise<GroupInfo[]> {
    if (!this.page) throw new Error('Call init() first');
    const url = `https://www.facebook.com/groups/search/groups/?q=${encodeURIComponent(keyword)}`;
    await this.page.goto(url, { waitUntil: 'networkidle2' });

    await this.scrollToLoadMore(this.page, this.opts.maxResultsPerKeyword);

    const groups = await this.page.evaluate(
      ({ keyword: kw, max }: { keyword: string; max: number }) => {
        const cards = Array.from(document.querySelectorAll('[role="main"] a[href*="/groups/"]'));
        const unique = new Map<string, {
          keyword: string;
          name: string;
          url: string;
          memberCount?: number;
          description?: string;
          topics: string[];
        }>();

        for (const anchorNode of cards) {
          const anchor = anchorNode as HTMLAnchorElement;
          const card = anchor.closest('[data-visualcompletion="ignore-dynamic"]');
          if (!card) continue;

          const name = anchor.innerText.trim();
          const cleanUrl = anchor.href.split('?')[0];
          const memberText = card.querySelector('[dir="auto"] span span')?.textContent ?? '';
          const description = card.querySelector('[data-ad-preview="message"]')?.textContent?.trim();
          const topics = Array.from(card.querySelectorAll('a[role="link"] span'))
            .map((node) => node.textContent?.trim() ?? '')
            .filter(Boolean);

          let memberCount: number | undefined;
          const match = memberText.match(/([\d,.]+)\s+members?/i);
          if (match) {
            const normalized = match[1].replace(/,/g, '');
            memberCount = Number(normalized);
          }

          if (!name || unique.has(cleanUrl)) continue;

          unique.set(cleanUrl, {
            keyword: kw,
            name,
            url: cleanUrl,
            memberCount,
            description,
            topics
          });

          if (unique.size >= max) break;
        }

        return Array.from(unique.values());
      },
      { keyword, max: this.opts.maxResultsPerKeyword }
    );

    return groups;
  }

  private async scrollToLoadMore(page: Page, maxResults: number): Promise<void> {
    let previousHeight = await page.evaluate('document.body.scrollHeight');
    const maxScrolls = Math.ceil(maxResults / 10) + 2;
    for (let i = 0; i < maxScrolls; i++) {
      await page.evaluate('window.scrollTo(0, document.body.scrollHeight)');
      await page.waitForTimeout(2000);
      const newHeight = await page.evaluate('document.body.scrollHeight');
      if (newHeight === previousHeight) break;
      previousHeight = newHeight;
    }
  }

  private dedupe(groups: GroupInfo[]): GroupInfo[] {
    const map = new Map<string, GroupInfo>();
    for (const group of groups) {
      if (!map.has(group.url)) {
        map.set(group.url, group);
      }
    }
    return Array.from(map.values());
  }
}
