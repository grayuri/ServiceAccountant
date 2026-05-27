import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMINISTRATOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const entry = await prisma.stockEntry.findUnique({ where: { id } });
    if (!entry) return NextResponse.json({ error: "Entrada não encontrada" }, { status: 404 });

    await prisma.stockEntry.delete({ where: { id } });
    await prisma.material.update({
      where: { id: entry.materialId },
      data: { stockQty: { decrement: entry.quantity } },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Erro ao excluir entrada" }, { status: 500 });
  }
}
