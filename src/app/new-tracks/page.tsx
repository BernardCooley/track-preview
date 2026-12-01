import { getServerAuth } from "@/lib/session";
import { getServerUserProfile, getServerNewTracks } from "@/lib/server-data";
import ServerAuthProvider from "@/components/ServerAuthProvider";
import AuthGuard from "@/components/AuthGuard";
import NewTracksClient from "./NewTracksClient";

const RELEASE_WINDOW_DAYS = 90;

export default async function NewTracksPage() {
    const auth = await getServerAuth();
    const profile = auth ? await getServerUserProfile(auth.uid) : null;

    if (auth && profile) {
        let tracks: import("../../../types").Track[] = [];

        if (profile.genreAlerts.length > 0) {
            const cutoff = new Date();
            cutoff.setDate(cutoff.getDate() - RELEASE_WINDOW_DAYS);
            const releasedAfter = cutoff.toISOString().split("T")[0];

            tracks = await getServerNewTracks({
                userId: auth.uid,
                genres: profile.genreAlerts,
                releasedAfter,
            });
        }

        const firstThumbnail = tracks[0]?.thumbnail;

        return (
            <ServerAuthProvider
                initialUser={{ uid: auth.uid, email: profile.email ?? "" }}
                initialUserProfile={profile}
            >
                {firstThumbnail && (
                    <link rel="preload" as="image" href={firstThumbnail} />
                )}
                <NewTracksClient initialTracks={tracks} />
            </ServerAuthProvider>
        );
    }

    return (
        <AuthGuard>
            <NewTracksClient />
        </AuthGuard>
    );
}
