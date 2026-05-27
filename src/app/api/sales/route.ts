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

  const sales = await prisma.sale.findMany({
    where,
    include: {
      user: { select: { id: true, username: true } },
      items: { include: { service: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(sales);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { items } = body as {
    items: { serviceId: string; quantity: number; unitPrice: number }[];
  };

  if (!items?.length) {
    return NextResponse.json({ error: "Nenhum item na venda" }, { status: 400 });
  }

  const total = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);

  try {
    const sale = await prisma.sale.create({
      data: {
        userId: session.user.id,
        total,
        items: {
          create: items.map((i) => ({
            serviceId: i.serviceId,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            total: i.quantity * i.unitPrice,
          })),
        },
      },
      include: { items: { include: { service: { include: { materials: { include: { material: true } } } } } } },
    });

    for (const item of sale.items) {
      for (const sm of item.service.materials) {
        const consumed = sm.quantity * item.quantity;
        await prisma.material.update({
          where: { id: sm.materialId },
          data: { stockQty: { decrement: consumed } },
        });
      }
    }

    return NextResponse.json(sale, { status: 201 });
  } catch (error) {
    console.error("Error creating sale:", error);
    return NextResponse.json({ error: "Erro ao registrar venda" }, { status: 500 });
  }
}
