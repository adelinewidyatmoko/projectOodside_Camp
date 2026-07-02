import { NextRequest, NextResponse } from "next/server";
import { generateUniqueCode, runRNG, validatePhoneNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

// Best-effort per-IP rate limit. This resets whenever the serverless
// function cold-starts and isn't shared across instances/regions, so it
// won't stop a determined distributed attacker — but it does stop the
// realistic case here (someone mashing the button or running a quick
// script from one machine) at zero cost and zero extra services.
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const requestLog = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
    const now = Date.now();
    const recent = (requestLog.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
    recent.push(now);
    requestLog.set(ip, recent);
    return recent.length > RATE_LIMIT_MAX_REQUESTS;
}

export async function POST(request: NextRequest) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (isRateLimited(ip)) {
        return NextResponse.json(
            { error: "Terlalu banyak percobaan. Coba lagi dalam 1 menit." },
            { status: 429 }
        );
    }

    const { full_name, instragram_user, whatsapp_number } = await request.json();

    if (!full_name?.trim() || !instragram_user?.trim() || !whatsapp_number?.trim()) {
        return NextResponse.json({ error: "Semua data wajib diisi." }, { status: 400 });
    }

    const phoneCheck = validatePhoneNumber(whatsapp_number);
    if (!phoneCheck.valid) {
        return NextResponse.json({ error: phoneCheck.error }, { status: 400 });
    }

    const googleSheetWebHookUrl = process.env.GOOGLE_APP_SCRIPT_URL;
    if (!googleSheetWebHookUrl) {
        return NextResponse.json({ error: "Server belum dikonfigurasi." }, { status: 500 });
    }

    // --- Run RNG (instant win/lose, determined here, not by the sheet) ---
    const won = runRNG();
    const code = won ? generateUniqueCode() : "";

    try {
        const response = await fetch(googleSheetWebHookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ full_name, instragram_user, whatsapp_number, won, code: code || "-", ip_address: ip }),
        });
        const data = await response.json();

        if (data.alreadyPlayed) {
            return NextResponse.json(
                { error: "Nomor WhatsApp ini sudah terdaftar.", alreadyPlayed: true },
                { status: 409 }
            );
        }

        // won/code are intentionally not sent back to the browser — the result
        // is decided and stored here for the developer/sheet only, the visitor
        // never sees whether they won from the API response or the UI.
        return NextResponse.json({
            success: true,
            scanOrder: data.scanOrder ?? data.count,
        });
    } catch (error) {
        console.error("Failed to submit entry to Google Sheets", error);
        return NextResponse.json({ error: "Gagal menyimpan data. Coba lagi." }, { status: 502 });
    }
}
