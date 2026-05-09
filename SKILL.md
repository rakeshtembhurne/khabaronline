---
name: khabaronline
description: News scraping, AI rewriting, and publishing to Blogger workflow. Use when the user wants to scrape news from Times of India, rewrite articles with AI, and publish to their Blogger blog. Also triggers for "scrape news", "rewrite article", "publish to blogger", "khabar", "news automation", or any mention of their khabaronline blog. Works with any AI agent (Hermes, OpenClaw, Claude, Pi, etc.) that has built-in AI access.
---

# KhabarOnline - News Scraping & Rewriting

## Setup

Run once before first use:
```bash
cd {skill_dir} && bun install
```

## Overview

This skill automates the workflow of:
1. Fetching news articles from Times of India (using `khabar` CLI)
2. Presenting article list to user for selection
3. Fetching full article content
4. Rewriting with the agent's built-in AI in sensational/clickbait style
5. Optionally publishing to Blogger

## Skill Location

```
{skill_dir}/
├── SKILL.md       # This file
├── khabar.ts      # Main CLI
├── khabar.test.ts # Tests (70 tests)
├── package.json   # Dependencies
└── bun.lockb      # Lock file
```

## Quick Start

```bash
cd {skill_dir}

# Show help
bun run khabar.ts help

# List articles from a category
bun run khabar.ts list Technology

# Fetch specific article
bun run khabar.ts fetch "URL"

# Quick fetch by category and index
bun run khabar.ts get Technology 0
```

## CLI Commands

| Command | Description |
|---------|-------------|
| `khabar list [category] [limit]` | List articles from a category (default: 25) |
| `khabar fetch <url>` | Fetch full article content by URL |
| `khabar get <category> <index>` | Quick fetch: list then fetch article by index |
| `khabar categories` | Show all available categories |
| `khabar help` | Show help message |

## Categories

| Category | URL | Aliases |
|----------|-----|---------|
| Technology | https://timesofindia.indiatimes.com/technology | tech, t |
| Automobiles | https://timesofindia.indiatimes.com/auto | auto, cars, a |
| Business | https://timesofindia.indiatimes.com/business | biz, b |
| Entertainment | https://timesofindia.indiatimes.com/entertainment | ent, e, bollywood, hollywood |
| Education | https://timesofindia.indiatimes.com/education | edu, ed |

## Complete Workflow

### Step 1: List Articles

```bash
cd {skill_dir}
bun run khabar.ts list Technology
```

### Step 2: Present to User

```
📰 Found articles for Technology

Select an article to rewrite (number or URL):
[Show the list]
```

### Step 3: Fetch Article Content

```bash
cd {skill_dir}

# Using quick fetch
bun run khabar.ts get Technology 0

# Or using URL
bun run khabar.ts fetch "https://timesofindia.indiatimes.com/..."
```

### Step 4: Rewrite with Agent's Built-in AI

Use the agent's built-in AI (Claude, Gemini, Groq via Hermes, etc.) to rewrite:

**System Prompt:**
```
You are a news article writer which creates SENSATIONAL NEWS articles.

Requirements:
- "title": Create a catchy, clickbait-style title (no all caps, not repeated in content)
- "content": Write 2000+ words in VALID HTML with:
  - Multiple <h2>, <h3> headings
  - Multiple <p> paragraphs
  - <strong> tags for keywords, dates, names
  - <blockquote> for quotes
  - <ul>/<ol> for lists
  - A <table> with important information
- "labels": Array with ONE category: "Technology", "Automobiles", "Business", "Finance", "Entertainment", or "Education"

Output format: JSON wrapped in ```json blocks
```

**User Prompt:**
```
Rewrite this news article in sensational style for a blog:

Title: [FETCHED_TITLE]

Content:
[FETCHED_CONTENT]
```

## Testing

```bash
cd {skill_dir}

# Run all tests
bun test

# Run specific test
bun test khabar.test.ts
```

## Dependencies

- **bun** - JavaScript runtime
- **cheerio** - HTML parsing

Install:
```bash
cd {skill_dir}
bun install
```

## Notes

- The `khabar` CLI handles all article fetching
- AI rewriting is done by the agent's built-in AI - no external API keys needed
- Works with any chat interface: Telegram, WhatsApp, Discord, AI TUI
- Content is returned as plain text (HTML stripped) for rewriting
- Tests cover edge cases and validation (70 tests passing)
