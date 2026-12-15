import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/supabase/server";
import { slugifyFileName } from "@/lib/utils";

export const dynamic = "force-dynamic";

const BUCKETS: Record<string, string> = {
  "gift-cards": "gift-card-evidence",
  deposits: "deposit-evidence",
  support: "support-attachments",
  avatar: "profile-avatars",
};

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/heic",
  "application/pdf",
  "text/plain",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

/**
 * Upload a file to Supabase Storage on behalf of the signed-in customer.
 * Files are stored under the customer's own folder so Row Level Security
 * keeps them private.
 */
export async function POST(request: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "You need to sign in to upload a file." },
        { status: 401 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") ?? "");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: "No file was received." },
        { status: 400 },
      );
    }

    const bucket = BUCKETS[folder];
    if (!bucket) {
      return NextResponse.json(
        { success: false, error: "Unknown upload destination." },
        { status: 400 },
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { success: false, error: "Files must be 10 MB or smaller." },
        { status: 400 },
      );
    }

    if (file.type && !ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "That file type is not supported. Upload an image (PNG, JPG, WEBP), a PDF or a document.",
        },
        { status: 400 },
      );
    }

    const safeName = slugifyFileName(file.name) || "file";
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const path = `${user.id}/${folder}/${unique}-${safeName}`;

    const supabase = await createClient();
    const { error } = await supabase.storage
      .from(bucket)
      .upload(path, file, { upsert: false, contentType: file.type });

    if (error) {
      console.error("[upload] storage error:", error.message);
      return NextResponse.json(
        { success: false, error: "The file could not be uploaded. Please try again." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      data: { path, bucket, name: file.name, size: file.size },
    });
  } catch (error) {
    console.error("[upload] failed:", error);
    return NextResponse.json(
      { success: false, error: "The upload could not be completed." },
      { status: 500 },
    );
  }
}
