import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import { Prisma, Track } from "@prisma/client";
import { verifyAuth, isAuthError } from "@/lib/auth";

export async function POST(req: Request) {
    const authResult = await verifyAuth(req);
    if (isAuthError(authResult)) return authResult;
    const userId = authResult.uid;

    const { genres, releasedAfter } = await req.json();

    if (!genres || genres.length === 0 || !releasedAfter) {
        return NextResponse.json(
            { error: "Missing required fields" },
            { status: 400 }
        );
    }

    const genreCondition = Prisma.sql`AND genre IN (${Prisma.join(genres)})`;

    const query = Prisma.sql`
        SELECT * FROM "Track"
        WHERE "releaseDate" >= ${releasedAfter}
        ${genreCondition}
        AND id NOT IN (
            SELECT "trackId" FROM "Review" WHERE "userId" = ${userId}
        )
        ORDER BY RANDOM() ASC
    `;

    try {
        const tracks: Track[] =
            (await prisma?.$queryRaw(query)) || [];

        return NextResponse.json(tracks, { status: 200 });
    } catch (error: any) {
        console.error(error);
        return NextResponse.json(
            { error: error },
            { status: error.status || 500 }
        );
    }
}
