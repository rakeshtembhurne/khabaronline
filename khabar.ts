#!/usr/bin/env bun
/**
 * KHABAR CLI - Times of India News Fetcher
 * 
 * AI AGENT DOCUMENTATION:
 * =======================
 * This CLI fetches news articles from Times of India website.
 * 
 * USAGE PATTERNS FOR AI AGENTS:
 * 
 * 1. List available categories:
 *    $ khabar list
 *    $ khabar help
 * 
 * 2. Fetch article list for a category:
 *    $ khabar list Technology
 *    $ khabar list Business 10
 *    $ khabar list Automobiles 25
 * 
 * 3. Fetch full article content:
 *    $ khabar fetch "https://timesofindia.indiatimes.com/technology/..."
 * 
 * 4. Quick fetch article by index (from previous list):
 *    $ khabar get Technology 0
 *    $ khabar get Business 3
 * 
 * CATEGORIES:
 * - Technology: https://timesofindia.indiatimes.com/technology
 * - Automobiles: https://timesofindia.indiatimes.com/auto
 * - Business: https://timesofindia.indiatimes.com/business
 * - Entertainment: https://timesofindia.indiatimes.com/entertainment
 * - Education: https://timesofindia.indiatimes.com/education
 * 
 * EXAMPLES FOR AI AGENTS:
 * 
 * To get news for a blog post:
 * 1. List articles: khabar list Technology
 * 2. Copy the URL of the article you want
 * 3. Fetch content: khabar fetch "URL"
 * 4. Use the content for rewriting/publication
 * 
 * To batch fetch multiple articles:
 * khabar list Business 5
 * # Then fetch each with:
 * khabar fetch "URL1"
 * khabar fetch "URL2"
 */

import * as cheerio from "cheerio";

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface Article {
  index: number;
  title: string;
  url: string;
}

interface CategoryConfig {
  name: string;
  url: string;
  aliases: string[];
}

// ============================================================================
// CONSTANTS
// ============================================================================

const CATEGORIES: CategoryConfig[] = [
  {
    name: "Technology",
    url: "https://timesofindia.indiatimes.com/technology",
    aliases: ["tech", "t"],
  },
  {
    name: "Automobiles",
    url: "https://timesofindia.indiatimes.com/auto",
    aliases: ["auto", "cars", "a"],
  },
  {
    name: "Business",
    url: "https://timesofindia.indiatimes.com/business",
    aliases: ["biz", "b"],
  },
  {
    name: "Entertainment",
    url: "https://timesofindia.indiatimes.com/entertainment",
    aliases: ["entertainment", "ent", "e", "bollywood", "hollywood"],
  },
  {
    name: "Education",
    url: "https://timesofindia.indiatimes.com/education",
    aliases: ["edu", "ed"],
  },
];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Find category by name or alias (case-insensitive)
 */
export function findCategory(input: string | null | undefined): CategoryConfig | undefined {
  if (!input || typeof input !== 'string') {
    return undefined;
  }
  const lower = input.toLowerCase().trim();
  return CATEGORIES.find(
    (c) =>
      c.name.toLowerCase() === lower ||
      c.aliases.map((a) => a.toLowerCase()).includes(lower)
  );
}

/**
 * Extract title from link text - handles various formats
 * Format: "Category Month DD, YYYYTitle Here" or just "Title Here"
 */
export function extractTitleFromLink(text: string | null | undefined): string {
  if (!text || typeof text !== 'string') {
    return '';
  }
  
  // Pattern to match: "CategoryName NewsMonth DD, YYYY" followed by title
  // Note: "News" and month may be concatenated without space
  const datePattern = /(?:Technology|Automobiles|Business|Entertainment|Education) News ?(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?) ?\d{1,2},? ?\d{4}/i;
  
  let title = text.replace(datePattern, '');
  
  // Also try simpler pattern for just "Month DD, YYYY" at start (without category)
  if (!title || title.length < 5) {
    const simpleDate = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* ?\d{1,2},? ?\d{4}/i;
    title = text.replace(simpleDate, '').trim();
  }
  
  // If still empty or too short, return empty
  if (title.length < 5) {
    return '';
  }
  
  // Clean up and limit length
  title = title.replace(/\s+/g, ' ').trim();
  if (title.length > 100) {
    title = title.substring(0, 97) + '...';
  }
  
  return title;
}

/**
 * Extract title from URL slug
 */
export function extractTitleFromUrl(url: string | null | undefined): string {
  // Handle empty or invalid URLs
  if (!url || typeof url !== 'string' || !url.includes("articleshow")) {
    return "";
  }
  if (!url || !url.includes("articleshow")) {
    return "";
  }
  
  const parts = url.split("/").filter(Boolean);
  
  // Find the article ID part (contains .cms)
  let titlePart = "";
  for (let i = parts.length - 1; i >= 0; i--) {
    if (parts[i].includes("articleshow")) {
      // Title is the part before articleshow
      titlePart = parts[i - 1] || "";
      break;
    }
  }
  
  // If no articleshow found or title part is empty (edge case: empty slug), return empty
  if (!titlePart || titlePart === "") {
    return "";
  }
  
  // Remove .cms extension
  let title = titlePart.replace(/\.cms$/, "");
  
  // Convert slug to readable title
  title = title
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  
  // Limit length
  if (title.length > 80) {
    title = title.substring(0, 77) + "...";
  }
  
  return title;
}

/**
 * Print error message and exit
 */
function error(message: string, exitCode = 1): never {
  console.error(`\n❌ Error: ${message}\n`);
  process.exit(exitCode);
}

// ============================================================================
// CORE FUNCTIONS
// ============================================================================

/**
 * Fetch article list from a Times of India category page
 */
async function fetchArticleList(
  categoryUrl: string,
  limit: number = 25
): Promise<Article[]> {
  const response = await fetch(categoryUrl, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.5",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch: ${response.status} ${response.statusText}`);
  }

  const html = await response.text();
  const $ = cheerio.load(html);

  const seen = new Set<string>();
  const articles: Article[] = [];

  // Find all article links
  $("a[href*='articleshow']").each((_, el) => {
    const href = $(el).attr("href") || "";

    // Filter for valid article URLs
    if (href.includes(".cms") && !seen.has(href)) {
      seen.add(href);

      // Build full URL
      const fullUrl = href.startsWith("http")
        ? href
        : `https://timesofindia.indiatimes.com${href}`;
      
      // Get title - always extract from URL slug to ensure full title
      // Link text on the page is often truncated
      let title = extractTitleFromUrl(fullUrl);
      
      // If URL title is too short (less than 30 chars), title is not reliable
      // Try link text as fallback
      if (title.length < 30) {
        const linkText = $(el).text().trim();
        if (linkText.length > 30) {
          const extracted = extractTitleFromLink(linkText);
          if (extracted.length > title.length) {
            title = extracted;
          }
        }
      }

      articles.push({
        index: articles.length,
        title,
        url: fullUrl,
      });
    }
  });

  return articles.slice(0, limit);
}

/**
 * Fetch full article content from a Times of India article page
 */
async function fetchArticle(
  url: string
): Promise<{ title: string; content: string; url: string }> {
  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.5",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch article: ${response.status} ${response.statusText}`);
  }

  const html = await response.text();
  const $ = cheerio.load(html);

  // Get title - try multiple selectors
  let title =
    $("h1")
      .first()
      .text()
      .trim() ||
    $(".articleH1")
      .first()
      .text()
      .trim() ||
    $("title")
      .text()
      .trim()
      .split("|")[0]
      .trim();

  // Get article content - try multiple selectors
  let content = "";

  // Try data-articlebody attribute
  const articleDiv = $("div[data-articlebody='1']").first();
  if (articleDiv.length) {
    articleDiv.find("video-embed, .br, ._bIDB, .WGttI, .Ta7d_, .ypVvZ, .id-r-component, .related_article, .twitter-tweet, script, style").remove();
    content = articleDiv.text().trim();
  }

  // Fallback to article tag
  if (!content) {
    content = $("article").first().text().trim();
  }

  // Fallback to common content classes
  if (!content) {
    content = $(".topic-desc, .articleContent, .story, ._s30J")
      .first()
      .text()
      .trim();
  }

  // Final cleanup
  content = content.replace(/\s+/g, " ").trim();

  if (!content) {
    throw new Error("Could not extract article content from page");
  }

  return { title, content, url };
}

// ============================================================================
// COMMAND HANDLERS
// ============================================================================

/**
 * Handle 'list' command - Show article list for a category
 */
async function handleList(args: string[]): Promise<void> {
  if (args.length === 0) {
    // Show help for list command
    console.log(`
📋 LIST COMMAND
==============
Fetch and display article URLs from Times of India categories.

USAGE:
  khabar list <category> [limit]

ARGUMENTS:
  category  - Category name (see below for available categories)
  limit     - Optional: Number of articles to fetch (default: 25, max: 50)

AVAILABLE CATEGORIES:
${CATEGORIES.map(
  (c) =>
    `  ${c.name.padEnd(15)} - ${c.url}\n               Aliases: ${c.aliases.join(", ")}`
).join("\n")}

EXAMPLES:
  khabar list Technology
  khabar list Business 10
  khabar list auto 5
  khabar list tech

OUTPUT:
  Displays a numbered list of articles with their URLs.
  Use the index number with 'khabar get <category> <index>' to fetch content.
`);
    return;
  }

  const [categoryInput, limitStr] = args;
  const limit = Math.min(parseInt(limitStr) || 25, 50);

  // Find category
  const category = findCategory(categoryInput);
  if (!category) {
    error(
      `Unknown category: "${categoryInput}"\nRun 'khabar list' to see available categories.`
    );
  }

  console.log(`\n🔍 Fetching ${category.name} articles (limit: ${limit})...`);
  console.log(`   URL: ${category.url}\n`);

  try {
    const articles = await fetchArticleList(category.url, limit);

    if (articles.length === 0) {
      console.log("No articles found.\n");
      return;
    }

    console.log(`📰 Found ${articles.length} articles:\n`);

    // Print as table with title and URL
    const maxTitleLen = 50;
    console.log("┌────┬──────────────────────────────────────────────────┬─────────────────────────────────────────────┐");
    console.log("│ #  │ Title                                           │ URL                                         │");
    console.log("├────┼──────────────────────────────────────────────────┼─────────────────────────────────────────────┤");

    for (const article of articles) {
      const title =
        article.title.length > maxTitleLen
          ? article.title.substring(0, maxTitleLen - 3) + "..."
          : article.title;
      const url = article.url.length > 44
        ? article.url.substring(0, 41) + "..."
        : article.url;
      console.log(
        `│ ${String(article.index).padStart(2)} │ ${title.padEnd(48)} │ ${url.padEnd(44)} │`
      );
    }

    console.log("└────┴──────────────────────────────────────────────────┴─────────────────────────────────────────────┘");

    console.log(`
📝 USAGE:
  To fetch full content:  khabar fetch "URL"
  To quick fetch:        khabar get ${category.name} <index>
  Example:               khabar get ${category.name} 0
`);
  } catch (e) {
    error(`Failed to fetch articles: ${(e as Error).message}`);
  }
}

/**
 * Handle 'fetch' command - Fetch full article content
 */
async function handleFetch(args: string[]): Promise<void> {
  if (args.length === 0) {
    console.log(`
📄 FETCH COMMAND
================
Fetch the full content of a Times of India article.

USAGE:
  khabar fetch <url>

ARGUMENTS:
  url - Full URL of the article (from 'khabar list' output)

EXAMPLE:
  khabar fetch "https://timesofindia.indiatimes.com/technology/tech-news/..."

OUTPUT:
  Displays the article title and full text content.
  Character count is shown at the end.
`);
    return;
  }

  const url = args[0];

  // Validate URL
  if (!url.includes("timesofindia.indiatimes.com")) {
    error("Invalid URL. Must be a Times of India article URL.");
  }

  if (!url.includes("articleshow") || !url.includes(".cms")) {
    error("Invalid article URL. Must contain 'articleshow' and '.cms'");
  }

  console.log(`\n📄 Fetching article...`);
  console.log(`   ${url}\n`);

  try {
    const article = await fetchArticle(url);

    // Print article
    console.log("═".repeat(80));
    console.log("📰 " + article.title);
    console.log("═".repeat(80));
    console.log("\n🔗 URL:", article.url);
    console.log("\n" + "─".repeat(80));
    console.log("📝 CONTENT:");
    console.log("─".repeat(80));
    console.log("\n" + article.content);
    console.log("\n" + "─".repeat(80));
    console.log(`📊 Character count: ${article.content.length.toLocaleString()}`);
    console.log(`📊 Word count: ~${Math.ceil(article.content.split(" ").length)} words`);
    console.log();
  } catch (e) {
    error(`Failed to fetch article: ${(e as Error).message}`);
  }
}

/**
 * Handle 'get' command - Quick fetch by category and index
 */
async function handleGet(args: string[]): Promise<void> {
  if (args.length < 2) {
    console.log(`
🔍 GET COMMAND
==============
Quick fetch an article by category and index number.

USAGE:
  khabar get <category> <index>

ARGUMENTS:
  category  - Category name (Technology, Business, etc.)
  index     - Article index number from 'khabar list' output

EXAMPLE:
  khabar list Technology       # See list with indices
  khabar get Technology 0      # Fetch first article
  khabar get Business 3        # Fetch 4th article
`);
    return;
  }

  const [categoryInput, indexStr] = args;
  const index = parseInt(indexStr);

  if (isNaN(index) || index < 0) {
    error("Invalid index. Must be a positive number.");
  }

  // Find category
  const category = findCategory(categoryInput);
  if (!category) {
    error(`Unknown category: "${categoryInput}"`);
  }

  console.log(`\n🔍 Fetching ${category.name} article #${index}...`);

  try {
    // Fetch list and get specific article
    const articles = await fetchArticleList(category.url, index + 1);

    if (index >= articles.length) {
      error(
        `Index ${index} out of range. Found ${articles.length} articles.`
      );
    }

    const article = articles[index];
    console.log(`   Found: ${article.title}\n`);

    // Fetch full content
    const fullArticle = await fetchArticle(article.url);

    // Print article
    console.log("═".repeat(80));
    console.log("📰 " + fullArticle.title);
    console.log("═".repeat(80));
    console.log("\n🔗 URL:", fullArticle.url);
    console.log("\n" + "─".repeat(80));
    console.log("📝 CONTENT:");
    console.log("─".repeat(80));
    console.log("\n" + fullArticle.content);
    console.log("\n" + "─".repeat(80));
    console.log(`📊 Character count: ${fullArticle.content.length.toLocaleString()}`);
    console.log(`📊 Word count: ~${Math.ceil(fullArticle.content.split(" ").length)} words`);
    console.log();
  } catch (e) {
    error(`Failed to fetch article: ${(e as Error).message}`);
  }
}

/**
 * Handle 'categories' command - List all available categories
 */
function handleCategories(): void {
  console.log(`
📚 AVAILABLE CATEGORIES
=======================

CATEGORY       │ URL                                          │ ALIASES
───────────────┼─────────────────────────────────────────────┼─────────────────
${CATEGORIES.map((c) => {
  return `${c.name.padEnd(14)} │ ${c.url.padEnd(47)} │ ${c.aliases.join(", ")}`;
}).join("\n")}

USAGE:
  khabar list <category>      - List articles in category
  khabar get <category> <idx> - Quick fetch article by index
  khabar fetch <url>          - Fetch article by URL
`);
}

// ============================================================================
// MAIN CLI ENTRY POINT
// ============================================================================

/**
 * Main CLI handler - Routes commands to appropriate handlers
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0]?.toLowerCase();
  const commandArgs = args.slice(1);

  switch (command) {
    case "list":
    case "l":
    case undefined:
      await handleList(commandArgs);
      break;

    case "fetch":
    case "f":
    case "article":
      await handleFetch(commandArgs);
      break;

    case "get":
    case "g":
    case "show":
      await handleGet(commandArgs);
      break;

    case "categories":
    case "cats":
      handleCategories();
      break;

    case "help":
    case "h":
    case "--help":
    case "-h":
      showHelp();
      break;

    case "version":
    case "v":
    case "--version":
      console.log("\n📰 khabar CLI v1.0.0\n");
      break;

    default:
      if (command) {
        const category = findCategory(command);
        if (category) {
          await handleList(commandArgs);
        } else {
          console.log(`\n❌ Unknown command: "${command}"\n`);
          showHelp();
        }
      } else {
        showHelp();
      }
  }
}

/**
 * Display main help screen
 */
function showHelp(): void {
  console.log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║                      📰 KHABAR CLI - Help                                ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  Fetch news articles from Times of India for rewriting/publication         ║
╚══════════════════════════════════════════════════════════════════════════════╝

📋 COMMANDS:

  khabar list [category] [limit]
      List articles from a category
      Examples:
        khabar list                  # Show all categories
        khabar list Technology       # List technology articles
        khabar list Business 10      # List 10 business articles
        khabar list auto             # List automobiles (alias)

  khabar fetch <url>
      Fetch full article content by URL
      Example:
        khabar fetch "https://timesofindia.indiatimes.com/technology/..."

  khabar get <category> <index>
      Quick fetch - list then immediately fetch
      Examples:
        khabar get Technology 0      # Fetch first technology article
        khabar get Business 3        # Fetch 4th business article

  khabar categories
      Show all available categories with URLs and aliases

  khabar help
      Show this help message

═══════════════════════════════════════════════════════════════════════════════

📚 CATEGORIES:

  Technology    | Automobiles | Business    | Entertainment | Education
  --------------+-------------+-------------+---------------+------------
  tech news     | auto, cars  | biz         | ent, bollywood| edu
  AI, gadgets   | bikes       | finance     | hollywood     | exams

═══════════════════════════════════════════════════════════════════════════════

🤖 AI AGENT WORKFLOW:

  1. List articles:     khabar list Technology
  2. Copy URL:         (from the list output)
  3. Fetch content:    khabar fetch "URL"
  4. Rewrite/publish   (using your rewriting/publishing pipeline)

═══════════════════════════════════════════════════════════════════════════════
`);
}

// Run the CLI
main().catch((e) => {
  console.error("Fatal error:", e);
  process.exit(1);
});
