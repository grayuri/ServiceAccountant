"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Fragment } from "react";
import { Trash2, Loader2, ReceiptText, ChevronDown, ChevronRight, Search } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatDate } from "@/lib/format";

interface SaleItem {
  id: string;
  serviceId: string;
  quantity: number;
  unitPrice: number;
  total: number;
  service: { name: string; code: string };
}

interface Sale {
  id: string;
  total: number;
  createdAt: string;
  user: { id: string; username: string };
  items: SaleItem[];
}

export default function OrdersPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const fetchSales = useCallback(async (f: string, t: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (f) params.set("from", f);
      if (t) params.set("to", t);
      const res = await fetch(`/api/sales?${params}`);
      setSales(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSales("", "");
  }, [fetchSales]);

  async function handleDelete() {
    if (!deleteId) return;
    const res = await fetch(`/api/sales/${deleteId}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Pedido excluído!");
      fetchSales(from, to);
    } else {
      toast.error("Erro ao excluir pedido");
    }
    setDeleteId(null);
  }

  const filtered = sales.filter((s) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      s.user.username.toLowerCase().includes(q) ||
      s.items.some((i) => i.service.name.toLowerCase().includes(q) || i.service.code.toLowerCase().includes(q))
    );
  });

  const totalRevenue = filtered.reduce((sum, s) => sum + s.total, 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pedidos</h1>
          <p className="text-sm text-gray-500 mt-1">Histórico de todas as vendas realizadas</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Total de pedidos</p>
            <p className="text-2xl font-bold text-gray-900">{filtered.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Faturamento no período</p>
            <p className="text-2xl font-bold text-blue-600">{formatCurrency(totalRevenue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Ticket médio</p>
            <p className="text-2xl font-bold text-gray-900">
              {filtered.length > 0 ? formatCurrency(totalRevenue / filtered.length) : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                className="pl-9 h-8 text-sm"
                placeholder="Buscar por vendedor ou serviço..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">De</span>
              <Input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="w-36 h-8 text-sm"
              />
              <span className="text-sm text-gray-500">até</span>
              <Input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="w-36 h-8 text-sm"
              />
              <Button size="sm" onClick={() => fetchSales(from, to)} className="bg-blue-600 hover:bg-blue-700">
                Filtrar
              </Button>
              {(from || to) && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setFrom("");
                    setTo("");
                    fetchSales("", "");
                  }}
                >
                  Limpar
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8"></TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Vendedor</TableHead>
                  <TableHead>Itens</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((sale) => (
                  <Fragment key={sale.id}>
                    <TableRow
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => setExpandedId(expandedId === sale.id ? null : sale.id)}
                    >
                      <TableCell>
                        {expandedId === sale.id ? (
                          <ChevronDown className="w-4 h-4 text-gray-400" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-gray-400" />
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-gray-600 whitespace-nowrap">
                        {formatDate(sale.createdAt)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{sale.user.username}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {sale.items.slice(0, 3).map((item) => (
                            <Badge key={item.id} variant="secondary" className="text-xs">
                              {item.quantity}× {item.service.name}
                            </Badge>
                          ))}
                          {sale.items.length > 3 && (
                            <Badge variant="secondary" className="text-xs text-gray-400">
                              +{sale.items.length - 3}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold text-blue-600 whitespace-nowrap">
                        {formatCurrency(sale.total)}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="w-8 h-8 text-red-400 hover:text-red-600 hover:bg-red-50"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteId(sale.id);
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>

                    {expandedId === sale.id && (
                      <TableRow key={`${sale.id}-detail`}>
                        <TableCell colSpan={6} className="bg-blue-50/60 px-8 py-3">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="text-gray-500 border-b border-blue-100">
                                <th className="text-left py-1 font-medium">Serviço</th>
                                <th className="text-left py-1 font-medium">Código</th>
                                <th className="text-right py-1 font-medium">Qtd.</th>
                                <th className="text-right py-1 font-medium">Preço unit.</th>
                                <th className="text-right py-1 font-medium">Subtotal</th>
                              </tr>
                            </thead>
                            <tbody>
                              {sale.items.map((item) => (
                                <tr key={item.id} className="border-b border-blue-100 last:border-0">
                                  <td className="py-1.5 font-medium text-gray-800">{item.service.name}</td>
                                  <td className="py-1.5">
                                    <Badge variant="outline" className="font-mono text-xs">
                                      {item.service.code}
                                    </Badge>
                                  </td>
                                  <td className="py-1.5 text-right text-gray-600">{item.quantity}</td>
                                  <td className="py-1.5 text-right text-gray-600">{formatCurrency(item.unitPrice)}</td>
                                  <td className="py-1.5 text-right font-semibold text-gray-800">{formatCurrency(item.total)}</td>
                                </tr>
                              ))}
                              <tr>
                                <td colSpan={4} className="pt-2 text-right text-sm font-medium text-gray-600">Total do pedido:</td>
                                <td className="pt-2 text-right font-bold text-blue-600">{formatCurrency(sale.total)}</td>
                              </tr>
                            </tbody>
                          </table>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                ))}

                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-gray-400">
                      <ReceiptText className="w-10 h-10 mx-auto mb-2 opacity-30" />
                      <p>Nenhum pedido encontrado</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir pedido?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O pedido será removido permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={handleDelete}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
