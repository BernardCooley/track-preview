import { NextResponse } from "next/server";
import { createSession, destroySession } from "@/lib/session";

export async function POST(req: Request) {
    try {
        const { idToken } = await req.json();
        if (!idToken) {
            return NextResponse.json({ error: "Missing idToken" }, { status: 400 });
        }
        await createSession(idToken);
        return NextResponse.json({ status: "ok" });
    } catch (error: any) {
        console.error("Session creation error:", error);
        return NextResponse.json(
            { error: error.message || "Failed to create session" },
            { status: 401 }
        );
    }
}

export async function DELETE() {
    try {
        await destroySession();
        return NextResponse.json({ status: "ok" });
    } catch (error: any) {
        console.error("Session destruction error:", error);
        return NextResponse.json(
            { error: error.message || "Failed to destroy session" },
            { status: 500 }
        );
    }
}
