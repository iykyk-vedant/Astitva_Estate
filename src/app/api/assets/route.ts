import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "../../../lib/auth/api";

const propertyTypes = ["commercial", "industrial", "residential", "warehouse"] as const;

export async function POST(request: NextRequest) {
  const auth = await requireApiRole("issuer");
  if ("response" in auth) return auth.response;

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter valid property details." }, { status: 400 }); }
  const name = stringField(body.name, 3, 120);
  const city = stringField(body.city, 2, 80);
  const locality = stringField(body.locality, 2, 100);
  const propertyType = typeof body.propertyType === "string" && propertyTypes.includes(body.propertyType as typeof propertyTypes[number]) ? body.propertyType : null;
  const areaSqft = Number(body.areaSqft);
  const description = typeof body.description === "string" ? body.description.trim().slice(0, 1000) : "";
  if (body.fictionalDemo !== true || !name || !city || !locality || !propertyType || !Number.isFinite(areaSqft) || areaSqft <= 0 || areaSqft > 10000000) {
    return NextResponse.json({ error: "Complete all required property details using illustrative information." }, { status: 400 });
  }

  const { data, error } = await auth.client.from("demo_assets").insert({
    issuer_id: auth.user.id,
    name,
    description,
    city,
    locality,
    property_type: propertyType,
    area_sqft: areaSqft,
  }).select("id,name,city,locality,property_type,area_sqft,created_at").single();
  if (error || !data) return NextResponse.json({ error: "Could not create the property record. Check that the workflow migration has been applied." }, { status: 400 });
  return NextResponse.json({ asset: data }, { status: 201 });
}

function stringField(value: unknown, min: number, max: number) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length >= min && text.length <= max ? text : null;
}
