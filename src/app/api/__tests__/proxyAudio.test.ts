import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

function makeRequest(url: string | null, headers?: Record<string, string>) {
    const base = "http://localhost/api/proxyAudio";
    const fullUrl = url ? `${base}?url=${encodeURIComponent(url)}` : base;
    return new Request(fullUrl, { headers });
}

describe("proxyAudio", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("returns 400 when url param is missing", async () => {
        const { GET } = await import("../proxyAudio/route");
        const res = await GET(makeRequest(null));
        expect(res.status).toBe(400);
    });

    it("returns 403 for non-HTTPS URLs", async () => {
        const { GET } = await import("../proxyAudio/route");
        const res = await GET(makeRequest("http://cdns-preview-d.dzcdn.net/audio.mp3"));
        expect(res.status).toBe(403);
    });

    it("returns 403 for internal IP addresses", async () => {
        const { GET } = await import("../proxyAudio/route");
        const res = await GET(makeRequest("https://127.0.0.1/audio.mp3"));
        expect(res.status).toBe(403);
    });

    it("returns 403 for cloud metadata endpoint", async () => {
        const { GET } = await import("../proxyAudio/route");
        const res = await GET(makeRequest("https://169.254.169.254/latest/meta-data"));
        expect(res.status).toBe(403);
    });

    it("returns 403 for arbitrary domains", async () => {
        const { GET } = await import("../proxyAudio/route");
        const res = await GET(makeRequest("https://evil.com/steal-data"));
        expect(res.status).toBe(403);
    });

    it("returns 403 for non-standard ports", async () => {
        const { GET } = await import("../proxyAudio/route");
        const res = await GET(makeRequest("https://cdns-preview-d.dzcdn.net:8080/audio.mp3"));
        expect(res.status).toBe(403);
    });

    it("allows Deezer CDN URLs", async () => {
        const { GET } = await import("../proxyAudio/route");
        const audioData = new ArrayBuffer(100);
        mockFetch.mockResolvedValue({
            ok: true,
            arrayBuffer: () => Promise.resolve(audioData),
            headers: new Headers({ "Content-Type": "audio/mpeg" }),
        });

        const res = await GET(makeRequest("https://cdns-preview-d.dzcdn.net/stream/audio.mp3"));
        expect(res.status).toBe(200);
        expect(mockFetch).toHaveBeenCalled();
    });

    it("allows iTunes/Apple CDN URLs", async () => {
        const { GET } = await import("../proxyAudio/route");
        const audioData = new ArrayBuffer(100);
        mockFetch.mockResolvedValue({
            ok: true,
            arrayBuffer: () => Promise.resolve(audioData),
            headers: new Headers({ "Content-Type": "audio/mpeg" }),
        });

        const res = await GET(makeRequest("https://audio-ssl.itunes.apple.com/preview.m4a"));
        expect(res.status).toBe(200);
        expect(mockFetch).toHaveBeenCalled();
    });

    it("returns 403 for domain spoofing attempts", async () => {
        const { GET } = await import("../proxyAudio/route");
        const res = await GET(makeRequest("https://evil-dzcdn.net/audio.mp3"));
        expect(res.status).toBe(403);
    });

    it("returns 403 for invalid URLs", async () => {
        const { GET } = await import("../proxyAudio/route");
        const res = await GET(makeRequest("not-a-url"));
        expect(res.status).toBe(403);
    });
});
