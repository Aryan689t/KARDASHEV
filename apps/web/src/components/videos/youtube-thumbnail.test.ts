import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getYouTubeThumbnailUrl,
  resolveYouTubeVideoId,
} from "./youtube-thumbnail";

describe("YouTube Thumbnail Helpers", () => {
  it("builds hqdefault thumbnail URL from a valid 11-character video ID", () => {
    assert.equal(
      getYouTubeThumbnailUrl("dQw4w9WgXcQ"),
      "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg"
    );
  });

  it("extracts video ID from youtube.com watch URL and youtu.be short URL", () => {
    assert.equal(
      resolveYouTubeVideoId(undefined, "https://www.youtube.com/watch?v=abc123XYZ_0"),
      "abc123XYZ_0"
    );
    assert.equal(
      getYouTubeThumbnailUrl(undefined, "https://youtu.be/abc123XYZ_0"),
      "https://i.ytimg.com/vi/abc123XYZ_0/hqdefault.jpg"
    );
  });

  it("returns null gracefully for missing or invalid IDs/URLs", () => {
    assert.equal(getYouTubeThumbnailUrl(undefined, undefined), null);
    assert.equal(getYouTubeThumbnailUrl("invalid", "https://example.com/v"), null);
  });
});
