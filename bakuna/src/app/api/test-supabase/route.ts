import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from("health_centers")
      .select("id")
      .limit(1);

    if (error) {
      return NextResponse.json({
        success: false,
        message: "Supabase connection reached, but the database query failed.",
        error: error.message,
      });
    }

    return NextResponse.json({
      success: true,
      message: "Successfully connected to Supabase!",
    });
  } catch {
    return NextResponse.json({
      success: false,
      message: "Something went wrong while connecting to Supabase.",
    });
  }
}
