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

  const losses = await prisma.loss.findMany({
    where,
    include: {
      user: { select: { id: true, username: true } },
      items: { include: { material: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(losses);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== "ADMINISTRATOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { reason, items } = body as {
    reason: string;
    items: { materialId: string; quantity: number; unitCost: number }[];
  };

  if (!reason || !items?.length) {
    return NextResponse.json({ error: "Campos obrigatórios ausentes" }, { status: 400 });
  }

  const totalCost = items.reduce((sum, i) => sum + i.quantity * i.unitCost, 0);

  try {
    const loss = await prisma.loss.create({
      data: {
        userId: session.user.id,
        reason,
        totalCost,
        items: {
          create: items.map((i) => ({
            materialId: i.materialId,
            quantity: i.quantity,
            unitCost: i.unitCost,
            total: i.quantity * i.unitCost,
          })),
        },
      },
      include: { items: { include: { material: true } } },
    });

    for (const item of loss.items) {
      await prisma.material.update({
        where: { id: item.materialId },
        data: { stockQty: { decrement: item.quantity } },
      });
    }

    return NextResponse.json(loss, { status: 201 });
  } catch (error) {
    console.error("Error creating loss:", error);
    return NextResponse.json({ error: "Erro ao registrar perda" }, { status: 500 });
  }
}
