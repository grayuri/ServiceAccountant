"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingCart,
  AlertTriangle,
  Package,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { formatCurrency, formatDateOnly } from "@/lib/format";
import { format, startOfMonth } from "date-fns";

interface DashboardData {
  totalRevenue: number;
  totalLossCost: number;
  salesCost: number;
  salesCount: number;
  topServices: { name: string; quantity: number; revenue: number }[];
  timeline: { date: string; revenue: number; count: number }[];
  stockSummary: { id: string; name: string; unit: string; stockQty: number; unitCost: number; totalValue: number }[];
  totalStockValue: number;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState(format(startOfMonth(new Date()), "yyyy-MM-dd"));
  const [to, setTo] = useState(format(new Date(), "yyyy-MM-dd"));

  const fetchData = useCallback(async (f: string, t: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (f) params.set("from", f);
      if (t) params.set("to", t);
      const res = await fetch(`/api/dashboard?${params}`);
      setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(from, to);
  }, []);

  const netProfit = data ? data.totalRevenue - data.totalLossCost : 0;

  const timelineFormatted =
    data?.timeline.map((t) => ({
      ...t,
      dateLabel: formatDateOnly(t.date),
    })) ?? [];

  const topServicesFormatted = data?.topServices.slice(0, 8) ?? [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard Operacional</h1>
          <p className="text-sm text-gray-500 mt-1">Visão geral dos seus ganhos e custos</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => fetchData(from, to)}
          disabled={loading}
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </div>

      {/* Period filter */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-gray-600">Período:</span>
            <Input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-36 h-8 text-sm"
            />
            <span className="text-gray-400 text-sm">até</span>
            <Input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-36 h-8 text-sm"
            />
            <Button size="sm" onClick={() => fetchData(from, to)} className="bg-blue-600 hover:bg-blue-700">
              Aplicar
            </Button>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
        </div>
      ) : data ? (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-l-4 border-l-blue-500">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-gray-500">Faturamento</p>
                  <DollarSign className="w-4 h-4 text-blue-500" />
                </div>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(data.totalRevenue)}
                </p>
                <p className="text-xs text-gray-400 mt-1">{data.salesCount} venda(s)</p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-green-500">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-gray-500">Lucro Líquido</p>
                  <TrendingUp className="w-4 h-4 text-green-500" />
                </div>
                <p className={`text-2xl font-bold ${netProfit >= 0 ? "text-green-600" : "text-red-600"}`}>
                  {formatCurrency(netProfit)}
                </p>
                <p className="text-xs text-gray-400 mt-1">após perdas</p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-red-400">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-gray-500">Custo em Perdas</p>
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                </div>
                <p className="text-2xl font-bold text-red-500">
                  {formatCurrency(data.totalLossCost)}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  {data.totalRevenue > 0
                    ? `${((data.totalLossCost / data.totalRevenue) * 100).toFixed(1)}% do faturamento`
                    : "—"}
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-indigo-400">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-gray-500">Valor em Estoque</p>
                  <Package className="w-4 h-4 text-indigo-400" />
                </div>
                <p className="text-2xl font-bold text-indigo-600">
                  {formatCurrency(data.totalStockValue)}
                </p>
                <p className="text-xs text-gray-400 mt-1">{data.stockSummary.length} material(ais)</p>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue Timeline */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Faturamento por dia</CardTitle>
              </CardHeader>
              <CardContent>
                {timelineFormatted.length === 0 ? (
                  <div className="flex items-center justify-center h-48 text-gray-300">
                    <p>Sem dados no período</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={timelineFormatted}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis
                        dataKey="dateLabel"
                        tick={{ fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        tickFormatter={(v) => `R$${v}`}
                        tick={{ fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        formatter={(v) => formatCurrency(Number(v))}
                        labelFormatter={(l) => `Data: ${l}`}
                      />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke="#2563eb"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        name="Faturamento"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Top Services */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Serviços mais vendidos</CardTitle>
              </CardHeader>
              <CardContent>
                {topServicesFormatted.length === 0 ? (
                  <div className="flex items-center justify-center h-48 text-gray-300">
                    <p>Sem dados no período</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={topServicesFormatted} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                      <XAxis
                        type="number"
                        tickFormatter={(v) => `R$${v}`}
                        tick={{ fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        tick={{ fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                        width={100}
                      />
                      <Tooltip
                        formatter={(v) => formatCurrency(Number(v ?? 0))}
                      />
                      <Bar dataKey="revenue" fill="#2563eb" radius={[0, 4, 4, 0]} name="Receita" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Stock Table */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Estoque atual</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left px-4 py-3 font-medium text-gray-500">Material</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-500">Estoque</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-500">Custo Unit.</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-500">Valor Total</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-500">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.stockSummary.map((m) => (
                      <tr key={m.id} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">{m.name}</td>
                        <td className="px-4 py-3 text-right text-gray-600">
                          {m.stockQty} {m.unit}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-600">
                          {formatCurrency(m.unitCost)}
                        </td>
                        <td className="px-4 py-3 text-right font-medium">
                          {formatCurrency(m.totalValue)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {m.stockQty <= 0 ? (
                            <Badge className="bg-red-100 text-red-700 border-red-200">Esgotado</Badge>
                          ) : m.stockQty <= 5 ? (
                            <Badge className="bg-amber-100 text-amber-700 border-amber-200">Baixo</Badge>
                          ) : (
                            <Badge className="bg-green-100 text-green-700 border-green-200">OK</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                    {data.stockSummary.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                          Nenhum material cadastrado
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Top services detail */}
          {data.topServices.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Ranking de serviços — detalhado</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left px-4 py-3 font-medium text-gray-500">#</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-500">Serviço</th>
                        <th className="text-right px-4 py-3 font-medium text-gray-500">Qtd. vendida</th>
                        <th className="text-right px-4 py-3 font-medium text-gray-500">Receita</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.topServices.map((s, idx) => (
                        <tr key={idx} className="border-b last:border-0 hover:bg-gray-50">
                          <td className="px-4 py-3 text-gray-400 font-medium">{idx + 1}</td>
                          <td className="px-4 py-3 font-medium">{s.name}</td>
                          <td className="px-4 py-3 text-right text-gray-600">{s.quantity}</td>
                          <td className="px-4 py-3 text-right font-semibold text-blue-600">
                            {formatCurrency(s.revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      ) : null}
    </div>
  );
}
