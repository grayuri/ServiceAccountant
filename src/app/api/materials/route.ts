import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const materials = await prisma.material.findMany({
    orderBy: { name: "asc" },
  });

  return NextResponse.json(materials);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== "ADMINISTRATOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { name, code, unit, unitCost, stockQty } = body;

  if (!name || !code || !unit || unitCost === undefined) {
    return NextResponse.json({ error: "Campos obrigatórios ausentes" }, { status: 400 });
  }

  try {
    const material = await prisma.material.create({
      data: { name, code, unit, unitCost: Number(unitCost), stockQty: Number(stockQty ?? 0) },
    });
    return NextResponse.json(material, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Código já existe" }, { status: 409 });
  }
}
