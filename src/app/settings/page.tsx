import { getServerAuth } from "@/lib/session";
import { getServerUserProfile } from "@/lib/server-data";
import ServerAuthProvider from "@/components/ServerAuthProvider";
import AuthGuard from "@/components/AuthGuard";
import SettingsClient from "./SettingsClient";

export default async function SettingsPage() {
    const auth = await getServerAuth();
    const profile = auth ? await getServerUserProfile(auth.uid) : null;

    if (auth && profile) {
        return (
            <ServerAuthProvider
                initialUser={{ uid: auth.uid, email: profile.email ?? "" }}
                initialUserProfile={profile}
            >
                <SettingsClient />
            </ServerAuthProvider>
        );
    }

    return (
        <AuthGuard>
            <SettingsClient />
        </AuthGuard>
    );
}
