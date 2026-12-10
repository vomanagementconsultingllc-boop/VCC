import { describe, expect, it, vi } from "vitest";
import { isEmbedUrl, videoRef } from "@/lib/research/video-ref";
import { fetchImage, isAllowedImageUrl, lookupVideo } from "@/lib/research/thumbs";

describe("playing a video inside the app", () => {
  it("turns each platform's links into that platform's own player", () => {
    expect(videoRef("https://www.tiktok.com/@bakerjoe/video/7301234567890123456?lang=en")).toEqual({
      platform: "tiktok",
      videoId: "7301234567890123456",
      embedUrl: "https://www.tiktok.com/player/v1/7301234567890123456?rel=0&music_info=0&description=0",
    });
    expect(videoRef("https://www.instagram.com/reel/DfeBt8mBhKc/?igsh=abc").embedUrl).toBe(
      "https://www.instagram.com/reel/DfeBt8mBhKc/embed/",
    );
    expect(videoRef("https://instagram.com/p/Cabc123_-x/").embedUrl).toBe("https://www.instagram.com/reel/Cabc123_-x/embed/");
    const yt = "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&playsinline=1";
    expect(videoRef("https://www.youtube.com/shorts/dQw4w9WgXcQ").embedUrl).toBe(yt);
    expect(videoRef("https://youtu.be/dQw4w9WgXcQ?si=x").embedUrl).toBe(yt);
    expect(videoRef("https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=3").embedUrl).toBe(yt);
  });

  it("knows the platform of a short share link even though it cannot play it yet", () => {
    expect(videoRef("https://vm.tiktok.com/ZMabc123/")).toEqual({ platform: "tiktok", videoId: null, embedUrl: null });
  });

  it("never produces a player for anything else", () => {
    for (const url of [
      "https://evil.example/www.tiktok.com/@a/video/7301234567890123456",
      "https://tiktok.com.evil.example/@a/video/7301234567890123456",
      "javascript:alert(1)",
      "not a link",
      "",
    ]) {
      expect(videoRef(url).embedUrl).toBeNull();
    }
  });

  it("only accepts player addresses it could have made itself", () => {
    for (const url of [
      "https://www.tiktok.com/@bakerjoe/video/7301234567890123456",
      "https://www.instagram.com/reel/DfeBt8mBhKc/",
      "https://youtu.be/dQw4w9WgXcQ",
    ]) {
      expect(isEmbedUrl(videoRef(url).embedUrl!)).toBe(true);
    }
    expect(isEmbedUrl("https://www.tiktok.com/player/v1/123456?x=1#https://evil.example")).toBe(false);
    expect(isEmbedUrl("https://evil.example/embed/dQw4w9WgXcQ?rel=0")).toBe(false);
    expect(isEmbedUrl("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&x=<script>")).toBe(false);
    expect(isEmbedUrl("https://www.instagram.com/reel/DfeBt8mBhKc/embed/?next=evil")).toBe(false);
  });
});

describe("fetching a video's picture", () => {
  it("only fetches pictures from the platforms' own image servers", () => {
    expect(isAllowedImageUrl("https://p16-sign-va.tiktokcdn.com/obj/abc.jpeg?x=1")).toBe(true);
    expect(isAllowedImageUrl("https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg")).toBe(true);
    expect(isAllowedImageUrl("https://scontent-lax3-1.cdninstagram.com/v/t51/abc.jpg")).toBe(true);
    for (const url of [
      "http://i.ytimg.com/vi/x/hqdefault.jpg",
      "https://ytimg.com.evil.example/a.jpg",
      "https://evilytimg.com/a.jpg",
      "https://169.254.169.254/latest/meta-data/",
      "https://localhost/a.jpg",
      "https://user:pass@i.ytimg.com/a.jpg",
      "https://i.ytimg.com:8443/a.jpg",
      "file:///etc/passwd",
      "",
    ]) {
      expect(isAllowedImageUrl(url)).toBe(false);
    }
  });

  it("refuses a picture that is not a small image, and never follows it elsewhere", async () => {
    const respond = (type: string, bytes: number) =>
      vi.fn(async () => new Response(new Uint8Array(bytes), { headers: { "content-type": type } })) as unknown as typeof fetch;
    const ok = respond("image/jpeg", 1000);
    expect((await fetchImage("https://i.ytimg.com/vi/x/hqdefault.jpg", ok))?.contentType).toBe("image/jpeg");
    expect((ok as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1]).toMatchObject({ redirect: "error" });
    expect(await fetchImage("https://i.ytimg.com/vi/x/hqdefault.jpg", respond("text/html", 1000))).toBeNull();
    expect(await fetchImage("https://i.ytimg.com/vi/x/hqdefault.jpg", respond("image/jpeg", 5 * 1024 * 1024))).toBeNull();
    const never = respond("image/jpeg", 10);
    expect(await fetchImage("https://evil.example/a.jpg", never)).toBeNull();
    expect(never).not.toHaveBeenCalled();
  });

  it("asks the platform about the video using nothing but the video's own link", async () => {
    const calls: string[] = [];
    const fake = (async (input: string | URL | Request) => {
      calls.push(String(input));
      return Response.json({
        title: "3 mistakes every new baker makes #baking",
        author_unique_id: "bakerjoe",
        thumbnail_url: "https://p16-sign-va.tiktokcdn.com/obj/cover.jpeg",
        embed_product_id: "7301234567890123456",
      });
    }) as typeof fetch;
    const facts = await lookupVideo("https://vm.tiktok.com/ZMabc123/", fake);
    expect(facts).toEqual({
      imageUrl: "https://p16-sign-va.tiktokcdn.com/obj/cover.jpeg",
      caption: "3 mistakes every new baker makes #baking",
      author: "bakerjoe",
      videoId: "7301234567890123456",
    });
    expect(calls).toEqual(["https://www.tiktok.com/oembed?url=https%3A%2F%2Fvm.tiktok.com%2FZMabc123%2F"]);
    // Instagram does not answer without a login: nothing is requested at all.
    calls.length = 0;
    expect(await lookupVideo("https://www.instagram.com/reel/DfeBt8mBhKc/", fake)).toBeNull();
    expect(calls).toEqual([]);
  });
});
