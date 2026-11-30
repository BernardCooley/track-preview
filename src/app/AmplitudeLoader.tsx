"use client";

import dynamic from "next/dynamic";

const Amplitude = dynamic(() => import("./amplitude"), { ssr: false });

export default function AmplitudeLoader() {
    return <Amplitude />;
}
