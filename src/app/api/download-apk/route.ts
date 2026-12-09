import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const directApkUrl =
    "https://github.com/Ojannnn-prog/lms-ekskultik/releases/download/app-latest/EkskulTIK.apk";

  const response = NextResponse.redirect(directApkUrl, 302);
  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
  return response;
}
