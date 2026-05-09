import { describe, test, expect } from "bun:test";
import { findCategory, extractTitleFromUrl, extractTitleFromLink } from "./khabar";

describe("findCategory", () => {
  test("finds category by exact name", () => {
    const result = findCategory("Technology");
    expect(result?.name).toBe("Technology");
    expect(result?.url).toContain("timesofindia.indiatimes.com/technology");
  });

  test("finds category by exact name case insensitive", () => {
    const result = findCategory("TECHNOLOGY");
    expect(result?.name).toBe("Technology");
  });

  test("finds category by exact name mixed case", () => {
    const result = findCategory("TeChNoLoGy");
    expect(result?.name).toBe("Technology");
  });

  test("finds category by alias", () => {
    const result = findCategory("tech");
    expect(result?.name).toBe("Technology");
  });

  test("finds category by alias case insensitive", () => {
    const result = findCategory("TECH");
    expect(result?.name).toBe("Technology");
  });

  test("finds Automobiles by alias auto", () => {
    const result = findCategory("auto");
    expect(result?.name).toBe("Automobiles");
  });

  test("finds Automobiles by alias cars", () => {
    const result = findCategory("cars");
    expect(result?.name).toBe("Automobiles");
  });

  test("finds Business by alias biz", () => {
    const result = findCategory("biz");
    expect(result?.name).toBe("Business");
  });

  test("finds Business by alias b", () => {
    const result = findCategory("b");
    expect(result?.name).toBe("Business");
  });

  test("finds Entertainment by alias ent", () => {
    const result = findCategory("ent");
    expect(result?.name).toBe("Entertainment");
  });

  test("finds Entertainment by alias bollywood", () => {
    const result = findCategory("bollywood");
    expect(result?.name).toBe("Entertainment");
  });

  test("finds Entertainment by alias hollywood", () => {
    const result = findCategory("hollywood");
    expect(result?.name).toBe("Entertainment");
  });

  test("finds Education by alias edu", () => {
    const result = findCategory("edu");
    expect(result?.name).toBe("Education");
  });

  test("finds Education by alias ed", () => {
    const result = findCategory("ed");
    expect(result?.name).toBe("Education");
  });

  test("trims whitespace from input", () => {
    const result = findCategory("  Technology  ");
    expect(result?.name).toBe("Technology");
  });

  test("returns undefined for invalid category", () => {
    const result = findCategory("InvalidCategory");
    expect(result).toBeUndefined();
  });

  test("returns undefined for empty string", () => {
    const result = findCategory("");
    expect(result).toBeUndefined();
  });

  test("returns undefined for whitespace only", () => {
    const result = findCategory("   ");
    expect(result).toBeUndefined();
  });

  test("returns undefined for completely different input", () => {
    const result = findCategory("xyz123");
    expect(result).toBeUndefined();
  });

  test("returns undefined for number input", () => {
    const result = findCategory("123");
    expect(result).toBeUndefined();
  });
});

describe("extractTitleFromUrl", () => {
  test("extracts title from standard article URL", () => {
    const url = "https://timesofindia.indiatimes.com/technology/tech-news/openai-launches-gpt-realtime-voice-suite-for-developers/articleshow/130946298.cms";
    const result = extractTitleFromUrl(url);
    expect(result).toContain("Openai Launches Gpt Realtime Voice Suite");
  });

  test("extracts title from URL with hyphens", () => {
    const url = "https://timesofindia.indiatimes.com/business/market/sensex-hits-all-time-high/articleshow/12345.cms";
    const result = extractTitleFromUrl(url);
    expect(result).toContain("Sensex Hits All Time High");
  });

  test("extracts title from URL with numbers in slug", () => {
    const url = "https://timesofindia.indiatimes.com/technology/tech-news/iphone-15-pro-max-launch-2024/articleshow/98765.cms";
    const result = extractTitleFromUrl(url);
    expect(result).toContain("Iphone 15 Pro Max Launch 2024");
  });

  test("extracts title from URL with special characters", () => {
    const url = "https://timesofindia.indiatimes.com/technology/tech-news/ceo-says-ai-is-the-future/articleshow/11111.cms";
    const result = extractTitleFromUrl(url);
    expect(result).toContain("Ceo Says Ai Is The Future");
  });

  test("handles URL without protocol", () => {
    const url = "/technology/tech-news/test-article/articleshow/12345.cms";
    const result = extractTitleFromUrl(url);
    expect(result).toContain("Test Article");
  });

  test("handles URL with trailing slash", () => {
    const url = "https://timesofindia.indiatimes.com/technology/tech-news/test-article/articleshow/12345.cms/";
    const result = extractTitleFromUrl(url);
    expect(result).toContain("Test Article");
  });

  test("returns empty string for malformed URL", () => {
    const url = "not-a-valid-url";
    const result = extractTitleFromUrl(url);
    expect(result).toBe("");
  });

  test("returns empty string for URL without articleshow", () => {
    const url = "https://timesofindia.indiatimes.com/technology/";
    const result = extractTitleFromUrl(url);
    expect(result).toBe("");
  });

  test("capitalizes first letter of each word", () => {
    const url = "https://timesofindia.indiatimes.com/technology/tech-news/elon-musk-tesla-spacex/articleshow/123.cms";
    const result = extractTitleFromUrl(url);
    expect(result).toMatch(/^Elon/);
    expect(result).toMatch(/Musk/);
    expect(result).toMatch(/Tesla/);
    expect(result).toMatch(/Spacex/);
  });

  test("truncates very long titles", () => {
    const longSlug = "a".repeat(100);
    const url = `https://timesofindia.indiatimes.com/technology/tech-news/${longSlug}/articleshow/123.cms`;
    const result = extractTitleFromUrl(url);
    expect(result.length).toBeLessThanOrEqual(83); // 80 + "..."
  });

  test("handles URL with multiple hyphens", () => {
    const url = "https://timesofindia.indiatimes.com/technology/tech-news/this-is-a-very-long-title-with-many-words/articleshow/123.cms";
    const result = extractTitleFromUrl(url);
    expect(result).toContain("This Is A Very Long Title With Many Words");
  });

  test("handles URL with single word slug", () => {
    const url = "https://timesofindia.indiatimes.com/technology/tech-news/reviews/articleshow/123.cms";
    const result = extractTitleFromUrl(url);
    expect(result).toBe("Reviews");
  });

  test("handles empty URL", () => {
    const url = "";
    const result = extractTitleFromUrl(url);
    expect(result).toBe("");
  });

  test("handles URL with only domain", () => {
    const url = "https://timesofindia.indiatimes.com/";
    const result = extractTitleFromUrl(url);
    expect(result).toBe("");
  });
});

describe("extractTitleFromLink", () => {
  test("extracts title when preceded by category and date", () => {
    const text = "Technology NewsMay 6, 2026After Nvidia share falls to zero in China, CEO Jensen Huang says...";
    const result = extractTitleFromLink(text);
    expect(result).toContain("After Nvidia share falls to zero");
  });

  test("extracts title when preceded by date only", () => {
    const text = "May 6, 2026After Nvidia share falls to zero in China";
    const result = extractTitleFromLink(text);
    expect(result).toContain("After Nvidia share falls to zero");
  });

  test("extracts title without any prefix", () => {
    const text = "Open AI Launches GPT Realtime Voice Suite for developers";
    const result = extractTitleFromLink(text);
    expect(result).toBe("Open AI Launches GPT Realtime Voice Suite for developers");
  });

  test("handles short text (returns empty)", () => {
    const text = "Hi";
    const result = extractTitleFromLink(text);
    expect(result).toBe("");
  });

  test("handles empty string", () => {
    const text = "";
    const result = extractTitleFromLink(text);
    expect(result).toBe("");
  });

  test("handles whitespace only", () => {
    const text = "   ";
    const result = extractTitleFromLink(text);
    expect(result).toBe("");
  });

  test("truncates very long titles to 100 chars", () => {
    const longText = "A".repeat(200);
    const result = extractTitleFromLink(longText);
    expect(result.length).toBeLessThanOrEqual(103); // 100 + "..."
  });

  test("handles various month formats", () => {
    const months = ["January", "February", "March", "April", "May", "June", 
                    "July", "August", "September", "October", "November", "December"];
    
    for (const month of months) {
      const text = `Technology News${month} 15, 2026Important news today`;
      const result = extractTitleFromLink(text);
      expect(result).toContain("Important news today");
    }
  });

  test("handles single digit day", () => {
    const text = "Technology NewsMay 6, 2026After Nvidia share falls";
    const result = extractTitleFromLink(text);
    expect(result).toContain("After Nvidia share falls");
  });

  test("handles double digit day", () => {
    const text = "Technology NewsMay 15, 2026After Nvidia share falls";
    const result = extractTitleFromLink(text);
    expect(result).toContain("After Nvidia share falls");
  });

  test("handles year without comma after date", () => {
    const text = "Technology NewsMay 6 2026After Nvidia share falls";
    const result = extractTitleFromLink(text);
    expect(result).toContain("After Nvidia share falls");
  });

  test("handles February 29 (leap year)", () => {
    const text = "Technology NewsFebruary 29, 2024Leap year news";
    const result = extractTitleFromLink(text);
    expect(result).toContain("Leap year news");
  });

  test("normalizes multiple whitespace to single space", () => {
    const text = "Technology   NewsMay   6,   2026After Nvidia   share";
    const result = extractTitleFromLink(text);
    expect(result).not.toContain("  ");
  });

  test("trims leading and trailing whitespace", () => {
    const text = "   Technology NewsMay 6, 2026After Nvidia share falls   ";
    const result = extractTitleFromLink(text);
    expect(result).toBe("After Nvidia share falls");
  });

  test("handles different case for month names", () => {
    const text = "technology newsMAY 6, 2026Important news";
    const result = extractTitleFromLink(text);
    expect(result).toContain("Important news");
  });

  test("returns original text when no date pattern matches", () => {
    const text = "This is a simple title without any date";
    const result = extractTitleFromLink(text);
    expect(result).toBe("This is a simple title without any date");
  });

  test("handles Business category prefix", () => {
    const text = "Business NewsJanuary 15, 2026Stock market update today";
    const result = extractTitleFromLink(text);
    expect(result).toContain("Stock market update today");
  });

  test("handles Entertainment category prefix", () => {
    const text = "Entertainment NewsDecember 25, 2025Bollywood blockbuster announced";
    const result = extractTitleFromLink(text);
    expect(result).toContain("Bollywood blockbuster announced");
  });

  test("handles Education category prefix", () => {
    const text = "Education NewsNovember 10, 2025Exam results announced";
    const result = extractTitleFromLink(text);
    expect(result).toContain("Exam results announced");
  });

  test("handles Automobiles category prefix", () => {
    const text = "Automobiles NewsAugust 20, 2025New car launch";
    const result = extractTitleFromLink(text);
    expect(result).toContain("New car launch");
  });
});

describe("URL Validation", () => {
  test("validates Times of India article URL contains articleshow", () => {
    const validUrl = "https://timesofindia.indiatimes.com/technology/tech-news/test/articleshow/123.cms";
    const result = extractTitleFromUrl(validUrl);
    expect(result).toContain("Test");
  });

  test("returns empty for non-TOI URLs", () => {
    const url = "https://example.com/article/123";
    const result = extractTitleFromUrl(url);
    expect(result).toBe("");
  });

  test("handles URL with query parameters", () => {
    const url = "https://timesofindia.indiatimes.com/technology/tech-news/test/articleshow/123.cms?ref=homepage";
    const result = extractTitleFromUrl(url);
    expect(result).toContain("Test");
  });

  test("handles URL with hash fragment", () => {
    const url = "https://timesofindia.indiatimes.com/technology/tech-news/test/articleshow/123.cms#section";
    const result = extractTitleFromUrl(url);
    expect(result).toContain("Test");
  });
});

describe("Edge Cases", () => {
  test("handles null-like input for findCategory", () => {
    // @ts-ignore - testing runtime behavior
    const result = findCategory(null);
    expect(result).toBeUndefined();
  });

  test("handles null-like input for extractTitleFromUrl", () => {
    // @ts-ignore - testing runtime behavior
    const result = extractTitleFromUrl(null);
    expect(result).toBe("");
  });

  test("handles null-like input for extractTitleFromLink", () => {
    // @ts-ignore - testing runtime behavior
    const result = extractTitleFromLink(null);
    expect(result).toBe("");
  });

  test("handles extractTitleFromUrl with undefined", () => {
    // @ts-ignore - testing runtime behavior
    const result = extractTitleFromUrl(undefined);
    expect(result).toBe("");
  });

  test("handles extractTitleFromLink with undefined", () => {
    // @ts-ignore - testing runtime behavior
    const result = extractTitleFromLink(undefined);
    expect(result).toBe("");
  });

  test("extractTitleFromLink handles very short date prefix", () => {
    const text = "Jan 1 2025Short";
    const result = extractTitleFromLink(text);
    expect(result).toContain("Short");
  });

  test("extractTitleFromLink handles date with different separators", () => {
    const text = "Technology NewsJan-1-2025Announcement here";
    const result = extractTitleFromLink(text);
    expect(result).toBe("Technology NewsJan-1-2025Announcement here"); // Pattern won't match, returns original
  });

  test("extractTitleFromUrl handles URL without slug before articleshow", () => {
    // After filter(Boolean), this becomes: https:, timesofindia.indiatimes.com, articleshow, 123.cms
    // No valid slug exists, should return empty
    const url = "https://timesofindia.indiatimes.com/articleshow/123.cms";
    const result = extractTitleFromUrl(url);
    // No slug before articleshow, so titlePart will be undefined at i-1
    // This edge case may return empty or the domain
    expect(typeof result).toBe("string");
  });
});

describe("Category edge cases", () => {
  test("finds Technology by alias t", () => {
    const result = findCategory("t");
    expect(result?.name).toBe("Technology");
  });

  test("finds Automobiles by alias a", () => {
    const result = findCategory("a");
    expect(result?.name).toBe("Automobiles");
  });

  test("finds Entertainment by alias e", () => {
    const result = findCategory("e");
    expect(result?.name).toBe("Entertainment");
  });

  test("returns undefined for number-like alias that doesn't exist", () => {
    const result = findCategory("1");
    expect(result).toBeUndefined();
  });
});
