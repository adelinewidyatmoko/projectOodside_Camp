import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
    const { full_name, instragram_user, whatsapp_number } = await request.json();

    if (!full_name?.trim() || !instragram_user?.trim() || !whatsapp_number?.trim()) {
        return NextResponse.json({ error: "Semua data wajib diisi." }, { status: 400 });
    }

    const googleSheetWebHookUrl = process.env.GOOGLE_APP_SCRIPT_URL;
    if (!googleSheetWebHookUrl) {
        return NextResponse.json({ error: "Server belum dikonfigurasi." }, { status: 500 });
    }

    try {
        const response = await fetch(googleSheetWebHookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ full_name, instragram_user, whatsapp_number }),
        });
        const data = await response.json();

        if (data.alreadyPlayed) {
            return NextResponse.json(
                { error: "Nomor WhatsApp ini sudah terdaftar.", alreadyPlayed: true },
                { status: 409 }
            );
        }

        return NextResponse.json({ success: true, scanOrder: data.scanOrder ?? data.count });
    } catch (error) {
        console.error("Failed to submit entry to Google Sheets", error);
        return NextResponse.json({ error: "Gagal menyimpan data. Coba lagi." }, { status: 502 });
    }
}
