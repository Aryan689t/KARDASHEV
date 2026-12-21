import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CATEGORIES_REVALIDATE_SECONDS,
  HOMEPAGE_REVALIDATE_SECONDS,
  PUBLIC_LIST_REVALIDATE_SECONDS,
  REVALIDATION_PATHS,
  buildPublicFetchOptions,
} from "./cache";

describe("Public Content Caching Configuration", () => {
  it("uses expected revalidation intervals for homepage, listings, and categories", () => {
    assert.equal(HOMEPAGE_REVALIDATE_SECONDS, 30);
    assert.equal(PUBLIC_LIST_REVALIDATE_SECONDS, 60);
    assert.equal(CATEGORIES_REVALIDATE_SECONDS, 300);
  });

  it("builds Next.js fetch options with default revalidation and deduplicated tags", () => {
    const opts = buildPublicFetchOptions("articles", {
      revalidate: HOMEPAGE_REVALIDATE_SECONDS,
      tags: ["articles", "homepage"],
    });

    assert.deepEqual(opts, {
      next: {
        revalidate: 30,
        tags: ["articles", "homepage"],
      },
    });
  });

  it("falls back to PUBLIC_LIST_REVALIDATE_SECONDS when revalidate is omitted", () => {
    const opts = buildPublicFetchOptions("resources");
    assert.equal(opts.next.revalidate, 60);
    assert.deepEqual(opts.next.tags, ["resources"]);
  });

  it("maps every revalidation target to its affected public routes including homepage", () => {
    for (const [target, paths] of Object.entries(REVALIDATION_PATHS)) {
      assert.equal(
        paths.includes("/"),
        true,
        `Expected ${target} revalidation paths to include /`
      );
    }
    assert.equal(REVALIDATION_PATHS.articles.includes("/current-affairs"), true);
    assert.equal(REVALIDATION_PATHS.resources.includes("/study-resources"), true);
    assert.equal(REVALIDATION_PATHS.videos.includes("/videos"), true);
    assert.equal(REVALIDATION_PATHS.updates.includes("/updates"), true);
    assert.equal(
      REVALIDATION_PATHS.questions.includes("/practice/questions"),
      true
    );
    assert.equal(REVALIDATION_PATHS.quizzes.includes("/practice/tests"), true);
  });
});
