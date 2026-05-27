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

  const dateFilter: { gte?: Date; lt?: Date } = {};
  if (from) dateFilter.gte = new Date(from);
  if (to) {
    const toDate = new Date(to);
    toDate.setUTCDate(toDate.getUTCDate() + 1);
    dateFilter.lt = toDate;
  }

  const salesWhere = Object.keys(dateFilter).length ? { createdAt: dateFilter } : {};
  const lossesWhere = Object.keys(dateFilter).length ? { createdAt: dateFilter } : {};

  const [sales, losses, materials] = await Promise.all([
    prisma.sale.findMany({
      where: salesWhere,
      include: {
        items: { include: { service: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.loss.findMany({
      where: lossesWhere,
      include: { items: { include: { material: true } } },
    }),
    prisma.material.findMany(),
  ]);

  const totalRevenue = sales.reduce((sum, s) => sum + s.total, 0);
  const totalLossCost = losses.reduce((sum, l) => sum + l.totalCost, 0);

  // Cost of goods sold via sales
  const salesCost = sales.reduce((sum, s) => {
    return (
      sum +
      s.items.reduce((iSum, item) => {
        return iSum;
      }, 0)
    );
  }, 0);

  // Services ranking
  const serviceMap: Record<string, { name: string; quantity: number; revenue: number }> = {};
  for (const sale of sales) {
    for (const item of sale.items) {
      if (!serviceMap[item.serviceId]) {
        serviceMap[item.serviceId] = { name: item.service.name, quantity: 0, revenue: 0 };
      }
      serviceMap[item.serviceId].quantity += item.quantity;
      serviceMap[item.serviceId].revenue += item.total;
    }
  }
  const topServices = Object.values(serviceMap)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  // Timeline: group sales by date
  const timelineMap: Record<string, { date: string; revenue: number; count: number }> = {};
  for (const sale of sales) {
    const date = sale.createdAt.toISOString().split("T")[0];
    if (!timelineMap[date]) timelineMap[date] = { date, revenue: 0, count: 0 };
    timelineMap[date].revenue += sale.total;
    timelineMap[date].count += 1;
  }
  const timeline = Object.values(timelineMap).sort((a, b) => a.date.localeCompare(b.date));

  // Stock summary
  const stockSummary = materials.map((m) => ({
    id: m.id,
    name: m.name,
    unit: m.unit,
    stockQty: m.stockQty,
    unitCost: m.unitCost,
    totalValue: m.stockQty * m.unitCost,
  }));

  const totalStockValue = stockSummary.reduce((s, m) => s + m.totalValue, 0);

  return NextResponse.json({
    totalRevenue,
    totalLossCost,
    salesCost,
    salesCount: sales.length,
    topServices,
    timeline,
    stockSummary,
    totalStockValue,
  });
}
