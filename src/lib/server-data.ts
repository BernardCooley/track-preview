import prisma from "./prisma";
import { User } from "@prisma/client";

export async function getServerUserProfile(uid: string): Promise<User | null> {
    const profile = await prisma?.user.findFirst({ where: { firebaseId: uid } });
    return profile ?? null;
}
