import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMINISTRATOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const { name, code, price, materials } = body;

  try {
    await prisma.serviceMaterial.deleteMany({ where: { serviceId: id } });

    const service = await prisma.service.update({
      where: { id },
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
    return NextResponse.json(service);
  } catch {
    return NextResponse.json({ error: "Serviço não encontrado ou código duplicado" }, { status: 404 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMINISTRATOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    await prisma.service.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Serviço não encontrado" }, { status: 404 });
  }
}
