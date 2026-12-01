import prisma from "@/lib/prisma";
import { deezer } from "@/lib/deezer";
import { NextResponse } from "next/server";

const previewUrlCache = new Map<string, { url: string; expiresAt: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60;

function toProxyUrl(url: string): string {
    if (!url) return "";
    return `/api/proxyAudio?url=${encodeURIComponent(url)}`;
}

interface SearchResult {
    url: string;
    deezerTrackId?: string;
}

async function searchDeezer(artist: string, title: string): Promise<SearchResult> {
    const result = await deezer.search.track(`${artist} ${title}`);
    if (result?.data?.[0]?.preview) {
        return { url: result.data[0].preview, deezerTrackId: String(result.data[0].id) };
    }
    return { url: "" };
}

async function searchItunes(artist: string, title: string): Promise<SearchResult> {
    const itunesAPI = require("node-itunes-search");
    const { ItunesSearchOptions, ItunesMedia } = require("node-itunes-search");
    const searchOptions = new ItunesSearchOptions({
        term: `${artist} ${title}`,
        media: ItunesMedia.Music,
        limit: 1,
    });
    const response = await itunesAPI.searchItunes(searchOptions);
    if (response?.resultCount > 0) {
        return { url: response.results[0].previewUrl || "" };
    }
    return { url: "" };
}

async function searchBoth(artist: string, title: string): Promise<SearchResult> {
    const results = await Promise.allSettled([
        searchDeezer(artist, title),
        searchItunes(artist, title),
    ]);

    for (const result of results) {
        if (result.status === "fulfilled" && result.value.url) {
            return result.value;
        }
    }
    return { url: "" };
}

export async function POST(req: Request) {
    const { trackId } = await req.json();

    try {
        const track = await prisma?.track.findUnique({
            where: { id: trackId },
        });

        if (!track) {
            return NextResponse.json(
                { error: "Track not found" },
                { status: 404 }
            );
        }

        const cached = previewUrlCache.get(trackId);
        if (cached && cached.expiresAt > Date.now()) {
            return NextResponse.json({ previewUrl: cached.url ? toProxyUrl(cached.url) : "" });
        }

        let freshUrl = "";
        let discoveredDeezerTrackId = track.deezerTrackId;

        if (track.deezerTrackId) {
            try {
                const deezerTrack = await deezer.track(track.deezerTrackId);
                freshUrl = deezerTrack?.preview || "";
            } catch {
                // fall through to search
            }
        }

        if (!freshUrl) {
            try {
                const result = await searchBoth(track.artist, track.title);
                freshUrl = result.url;
                if (result.deezerTrackId) {
                    discoveredDeezerTrackId = result.deezerTrackId;
                }
            } catch {
                // no fallback available
            }
        }

        if (freshUrl && discoveredDeezerTrackId !== track.deezerTrackId) {
            await prisma?.track.update({
                where: { id: trackId },
                data: {
                    deezerTrackId: discoveredDeezerTrackId,
                },
            });
        }

        previewUrlCache.set(trackId, { url: freshUrl, expiresAt: Date.now() + CACHE_TTL_MS });

        return NextResponse.json({
            previewUrl: freshUrl ? toProxyUrl(freshUrl) : "",
        });
    } catch (error: any) {
        console.error("Preview URL resolution error:", error);
        return NextResponse.json(
            { error: error.message || "Resolution failed" },
            { status: 500 }
        );
    }
}
