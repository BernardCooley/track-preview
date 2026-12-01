import prisma from "./prisma";
import { Prisma, User, Track as PrismaTrack } from "@prisma/client";
import { Track } from "../../types";

export async function getServerUserProfile(uid: string): Promise<User | null> {
    const profile = await prisma?.user.findFirst({ where: { firebaseId: uid } });
    return profile ?? null;
}

interface GetServerTracksOpts {
    userId: string;
    genres: string[];
    startYear: number;
    endYear: number;
    limit: number | null;
    reviewStep: number;
}

type RawTrackRow = PrismaTrack & { purchased?: boolean; notes?: string | null };

function toClientTrack(row: RawTrackRow): Track {
    return {
        id: row.id,
        platform: row.platform,
        platformId: row.platformId,
        purchaseUrl: row.purchaseUrl,
        artist: row.artist,
        releaseTitle: row.releaseTitle,
        genre: row.genre,
        title: row.title,
        thumbnail: row.thumbnail,
        releaseYear: row.releaseYear,
        releaseDate: row.releaseDate,
        deezerTrackId: row.deezerTrackId ?? undefined,
        purchased: row.purchased,
        notes: row.notes,
    };
}

export async function getServerTracks({
    userId,
    genres,
    startYear,
    endYear,
    limit,
    reviewStep,
}: GetServerTracksOpts): Promise<Track[]> {
    if (!prisma) return [];

    const isAllGenres =
        !genres ||
        genres.length === 0 ||
        genres.some((g) => g.toLowerCase() === "all");
    const genreCondition = isAllGenres
        ? Prisma.empty
        : Prisma.sql`AND genre IN (${Prisma.join(genres)})`;
    const limitCondition = limit ? Prisma.sql`LIMIT ${Number(limit)}` : Prisma.empty;

    let rows: RawTrackRow[];

    if (reviewStep === 1) {
        rows = await prisma.$queryRaw(Prisma.sql`
            WITH user_top_genres AS (
                SELECT t."genre"
                FROM "Review" r
                INNER JOIN "Track" t ON t.id = r."trackId"
                WHERE r."userId" = ${userId} AND r."currentReviewStep" = 4
                GROUP BY t."genre"
                ORDER BY COUNT(*) DESC
                LIMIT 3
            ),
            recyclable_ids AS (
                SELECT r."trackId" AS id
                FROM "Review" r
                INNER JOIN "Track" t ON t.id = r."trackId"
                WHERE r."userId" = ${userId}
                AND r."currentReviewStep" = 0
                AND r."updatedAt" < NOW() - INTERVAL '2 years'
                AND t."genre" IN (SELECT genre FROM user_top_genres)
            ),
            excluded_ids AS (
                SELECT "trackId" AS id FROM "Review"
                WHERE "userId" = ${userId}
                EXCEPT
                SELECT id FROM recyclable_ids
            ),
            sampled_ids AS (
                SELECT id FROM "Track"
                WHERE "releaseYear" BETWEEN ${startYear} AND ${endYear}
                ${genreCondition}
                AND id NOT IN (SELECT id FROM excluded_ids)
                ORDER BY RANDOM()
                ${limitCondition}
            )
            SELECT t.* FROM "Track" t
            INNER JOIN sampled_ids s ON s.id = t.id
        `);
    } else {
        rows = await prisma.$queryRaw(Prisma.sql`
            SELECT t.*, r."purchased", r."notes" FROM "Track" t
            INNER JOIN "Review" r ON r."trackId" = t.id
            WHERE r."userId" = ${userId} AND r."currentReviewStep" = ${Number(reviewStep)}
            ORDER BY t.title ASC
            ${limitCondition}
        `);
    }

    return rows.map(toClientTrack);
}

interface GetServerNewTracksOpts {
    userId: string;
    genres: string[];
    releasedAfter: string;
}

export async function getServerNewTracks({
    userId,
    genres,
    releasedAfter,
}: GetServerNewTracksOpts): Promise<Track[]> {
    if (!prisma || !genres.length) return [];

    const genreCondition = Prisma.sql`AND genre IN (${Prisma.join(genres)})`;

    const rows: RawTrackRow[] = await prisma.$queryRaw(Prisma.sql`
        SELECT * FROM "Track"
        WHERE "releaseDate" >= ${releasedAfter}
        ${genreCondition}
        AND id NOT IN (
            SELECT "trackId" FROM "Review" WHERE "userId" = ${userId}
        )
        ORDER BY RANDOM() ASC
    `);

    return rows.map(toClientTrack);
}
