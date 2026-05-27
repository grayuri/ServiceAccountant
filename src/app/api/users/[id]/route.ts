import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const isSelf = session.user.id === id;
  const isAdmin = session.user.role === "ADMINISTRATOR";

  if (!isSelf && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { username, email, password, role, profilePhoto } = body;

  const updateData: Record<string, unknown> = {};
  if (username !== undefined) updateData.username = username;
  if (email !== undefined) updateData.email = email || null;
  if (password) updateData.passwordHash = await bcrypt.hash(password, 12);
  if (profilePhoto !== undefined) updateData.profilePhoto = profilePhoto;
  if (role !== undefined && isAdmin) updateData.role = role;

  try {
    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: { id: true, username: true, email: true, role: true, profilePhoto: true },
    });
    return NextResponse.json(user);
  } catch {
    return NextResponse.json({ error: "Username ou email já existe" }, { status: 409 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMINISTRATOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  if (id === session.user.id) {
    return NextResponse.json({ error: "Não é possível excluir a si mesmo" }, { status: 400 });
  }

  try {
    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
  }
}
