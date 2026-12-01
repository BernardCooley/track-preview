import { Suspense } from "react";
import { getServerAuth } from "@/lib/session";
import { getServerUserProfile, getServerTracks, getServerNewTracks } from "@/lib/server-data";
import ServerAuthProvider from "@/components/ServerAuthProvider";
import AuthGuard from "@/components/AuthGuard";
import ExploreClient from "./ExploreClient";
import { getCurrentYear } from "../../../utils";
import { Track } from "../../../types";

const RELEASE_WINDOW_DAYS = 90;

interface Props {
    searchParams: Promise<{ reviewStep?: string }>;
}

export default async function ExplorePage({ searchParams }: Props) {
    const auth = await getServerAuth();
    const profile = auth ? await getServerUserProfile(auth.uid) : null;

    if (auth && profile) {
        const params = await searchParams;
        const rawStep = Number(params.reviewStep) || 1;
        const isNewTracks = rawStep === 5;
        const reviewStep = isNewTracks ? 5 : Math.max(1, Math.min(4, rawStep));

        let tracks: Track[] = [];
        let newTracks: Track[] | undefined;

        if (isNewTracks) {
            if (profile.genreAlerts.length > 0) {
                const cutoff = new Date();
                cutoff.setDate(cutoff.getDate() - RELEASE_WINDOW_DAYS);
                const releasedAfter = cutoff.toISOString().split("T")[0];

                newTracks = await getServerNewTracks({
                    userId: auth.uid,
                    genres: profile.genreAlerts,
                    releasedAfter,
                });
            } else {
                newTracks = [];
            }
        } else {
            tracks = await getServerTracks({
                userId: auth.uid,
                genres: profile.genres,
                startYear: profile.yearFrom ?? 1960,
                endYear: profile.yearTo ?? getCurrentYear(),
                limit: reviewStep === 1 ? 40 : null,
                reviewStep,
            });
        }

        const firstThumbnail = (isNewTracks ? newTracks?.[0] : tracks[0])?.thumbnail;

        return (
            <ServerAuthProvider
                initialUser={{ uid: auth.uid, email: profile.email ?? "" }}
                initialUserProfile={profile}
            >
                {firstThumbnail && (
                    <link
                        rel="preload"
                        as="image"
                        href={`/_next/image?url=${encodeURIComponent(firstThumbnail)}&w=3840&q=75`}
                        fetchPriority="high"
                    />
                )}
                <Suspense>
                    <ExploreClient
                        initialTracks={isNewTracks ? undefined : tracks}
                        initialReviewStep={isNewTracks ? undefined : reviewStep}
                        initialNewTracks={newTracks}
                    />
                </Suspense>
            </ServerAuthProvider>
        );
    }

    return (
        <AuthGuard>
            <Suspense>
                <ExploreClient />
            </Suspense>
        </AuthGuard>
    );
}
