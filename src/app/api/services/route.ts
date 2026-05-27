import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const services = await prisma.service.findMany({
    include: { materials: { include: { material: true } } },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(services);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== "ADMINISTRATOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { name, code, price, materials } = body;

  if (!name || !code || price === undefined) {
    return NextResponse.json({ error: "Campos obrigatórios ausentes" }, { status: 400 });
  }

  try {
    const service = await prisma.service.create({
      data: {
        name,
        code,
        price: Number(price),
        materials: {
          create: (materials ?? []).map((m: { materialId: string; quantity: number }) => ({
            materialId: m.materialId,
            quantity: Number(m.quantity),
          })),
        },
      },
      include: { materials: { include: { material: true } } },
    });
    return NextResponse.json(service, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Código já existe" }, { status: 409 });
  }
}
