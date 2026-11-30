import prisma from "@/lib/prisma";
import getStripe from "@/lib/stripe";
import { NextResponse } from "next/server";
import { verifyAuth, isAuthError } from "@/lib/auth";

export async function POST(req: Request) {
    const authResult = await verifyAuth(req);
    if (isAuthError(authResult)) return authResult;
    const userId = authResult.uid;

    try {

        const user = await prisma?.user.findFirst({
            where: { firebaseId: userId },
        });

        if (!user) {
            return NextResponse.json(
                { error: "User not found" },
                { status: 404 }
            );
        }

        let stripeCustomerId = user.stripeCustomerId;

        if (!stripeCustomerId) {
            const customer = await getStripe().customers.create({
                metadata: { firebaseId: userId },
            });
            stripeCustomerId = customer.id;

            await prisma?.user.update({
                where: { id: user.id },
                data: { stripeCustomerId },
            });
        } else {
            const customer = await getStripe().customers.retrieve(stripeCustomerId);
            if (customer.deleted || customer.metadata?.firebaseId !== userId) {
                return NextResponse.json(
                    { error: "Stripe customer mismatch" },
                    { status: 403 }
                );
            }
        }

        const session = await getStripe().checkout.sessions.create({
            customer: stripeCustomerId,
            mode: "subscription",
            allow_promotion_codes: true,
            payment_method_collection: "if_required",
            line_items: [
                {
                    price: process.env.STRIPE_PRO_PRICE_ID!,
                    quantity: 1,
                },
            ],
            success_url: `${process.env.NEXT_PUBLIC_APP_URL}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/subscription/cancel`,
            subscription_data: {
                metadata: { firebaseId: userId },
            },
        });

        return NextResponse.json({ url: session.url });
    } catch (error: any) {
        console.error("Checkout session error:", error);
        return NextResponse.json(
            { error: "Failed to create checkout session" },
            { status: 500 }
        );
    }
}
