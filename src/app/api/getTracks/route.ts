import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getCurrentYear } from "../../../../utils";
import { Prisma, Track } from "@prisma/client";
import { verifyAuth, isAuthError } from "@/lib/auth";

export async function POST(req: Request) {
    const authResult = await verifyAuth(req);
    if (isAuthError(authResult)) return authResult;
    const userId = authResult.uid;

    const { genres, startYear, endYear, limit, reviewStep } =
        await req.json();

    const isAllGenres =
        !genres ||
        genres.length === 0 ||
        genres.some((g: string) => g.toLowerCase() === "all");
    const genreCondition = isAllGenres
        ? Prisma.empty
        : Prisma.sql`AND genre IN (${Prisma.join(genres)})`;
    const startYearCondition = startYear ? Number(startYear) : 1960;
    const endYearCondition = endYear ? Number(endYear) : getCurrentYear();
    const limitCondition = limit ? Prisma.sql`LIMIT ${Number(limit)}` : Prisma.empty;

    const q1 = Prisma.sql`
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
            WHERE "releaseYear" BETWEEN ${startYearCondition} AND ${endYearCondition}
            ${genreCondition}
            AND id NOT IN (SELECT id FROM excluded_ids)
            ORDER BY RANDOM()
            ${limitCondition}
        )
        SELECT t.* FROM "Track" t
        INNER JOIN sampled_ids s ON s.id = t.id
    `;

    const q2 = Prisma.sql`
        SELECT t.*, r."purchased", r."notes" FROM "Track" t
        INNER JOIN "Review" r ON r."trackId" = t.id
        WHERE r."userId" = ${userId} AND r."currentReviewStep" = ${Number(reviewStep)}
        ORDER BY t.title ASC
        ${limitCondition}
    `;

    try {
        const tracks: Track[] =
            (await prisma?.$queryRaw(reviewStep === 1 ? q1 : q2)) ||
            [];

        const response = NextResponse.json(tracks, {
            status: 200,
        });

        return response;
    } catch (error: any) {
        console.error(error);

        return NextResponse.json(
            { error: error },
            {
                status: error.status || 500,
            }
        );
    }
}
