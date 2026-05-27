import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== "ADMINISTRATOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: { createdAt?: { gte?: Date; lt?: Date } } = {};
  if (from) where.createdAt = { ...where.createdAt, gte: new Date(from) };
  if (to) {
    const toDate = new Date(to);
    toDate.setUTCDate(toDate.getUTCDate() + 1);
    where.createdAt = { ...where.createdAt, lt: toDate };
  }

  const entries = await prisma.stockEntry.findMany({
    where,
    include: {
      material: { select: { id: true, name: true, code: true, unit: true } },
      user: { select: { id: true, username: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(entries);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== "ADMINISTRATOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { materialId, quantity, unitCost, note } = body;

  if (!materialId || !quantity || unitCost === undefined) {
    return NextResponse.json({ error: "Campos obrigatórios ausentes" }, { status: 400 });
  }

  const qty = Number(quantity);
  const cost = Number(unitCost);

  if (qty <= 0) {
    return NextResponse.json({ error: "Quantidade deve ser maior que zero" }, { status: 400 });
  }

  try {
    const entry = await prisma.stockEntry.create({
      data: {
        materialId,
        quantity: qty,
        unitCost: cost,
        totalCost: qty * cost,
        note: note || null,
        userId: session.user.id,
      },
      include: {
        material: { select: { id: true, name: true, code: true, unit: true } },
        user: { select: { id: true, username: true } },
      },
    });

    await prisma.material.update({
      where: { id: materialId },
      data: { stockQty: { increment: qty } },
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    console.error("Error creating stock entry:", error);
    return NextResponse.json({ error: "Erro ao registrar entrada" }, { status: 500 });
  }
}
