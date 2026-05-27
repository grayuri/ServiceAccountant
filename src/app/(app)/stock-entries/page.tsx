"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
import { Plus, Trash2, Loader2, PackagePlus, Search } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatDate } from "@/lib/format";

interface Material {
  id: string;
  name: string;
  code: string;
  unit: string;
  unitCost: number;
  stockQty: number;
}

interface StockEntry {
  id: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  note: string | null;
  createdAt: string;
  material: { id: string; name: string; code: string; unit: string };
  user: { id: string; username: string };
}

const emptyForm = { materialId: "", quantity: "", unitCost: "", note: "" };

export default function StockEntriesPage() {
  const [entries, setEntries] = useState<StockEntry[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const fetchEntries = useCallback(async (f: string, t: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (f) params.set("from", f);
      if (t) params.set("to", t);
      const res = await fetch(`/api/stock-entries?${params}`);
      setEntries(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMaterials = useCallback(async () => {
    const res = await fetch("/api/materials");
    setMaterials(await res.json());
  }, []);

  useEffect(() => {
    fetchEntries("", "");
    fetchMaterials();
  }, [fetchEntries, fetchMaterials]);

  function openDialog() {
    setForm(emptyForm);
    setDialogOpen(true);
  }

  function handleMaterialSelect(materialId: string) {
    const mat = materials.find((m) => m.id === materialId);
    setForm((f) => ({
      ...f,
      materialId,
      unitCost: mat ? String(mat.unitCost) : f.unitCost,
    }));
  }

  async function handleSave() {
    if (!form.materialId || !form.quantity || !form.unitCost) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/stock-entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          materialId: form.materialId,
          quantity: Number(form.quantity),
          unitCost: Number(form.unitCost),
          note: form.note || null,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error ?? "Erro ao registrar entrada");
        return;
      }

      toast.success("Entrada registrada! Estoque atualizado.");
      setDialogOpen(false);
      fetchEntries(from, to);
      fetchMaterials();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    const res = await fetch(`/api/stock-entries/${deleteId}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Entrada excluída e estoque revertido.");
      fetchEntries(from, to);
      fetchMaterials();
    } else {
      toast.error("Erro ao excluir entrada");
    }
    setDeleteId(null);
  }

  const filtered = entries.filter((e) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      e.material.name.toLowerCase().includes(q) ||
      e.material.code.toLowerCase().includes(q) ||
      (e.note ?? "").toLowerCase().includes(q)
    );
  });

  const selectedMat = materials.find((m) => m.id === form.materialId);
  const previewTotal =
    form.quantity && form.unitCost
      ? Number(form.quantity) * Number(form.unitCost)
      : null;

  const totalEntered = filtered.reduce((s, e) => s + e.quantity, 0);
  const totalCost = filtered.reduce((s, e) => s + e.totalCost, 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Entradas de Estoque</h1>
          <p className="text-sm text-gray-500 mt-1">
            Registre chegadas de materiais e acompanhe o histórico de entradas
          </p>
        </div>
        <Button onClick={openDialog} className="bg-green-600 hover:bg-green-700">
          <Plus className="w-4 h-4 mr-2" />
          Nova Entrada
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Entradas no período</p>
            <p className="text-2xl font-bold text-gray-900">{filtered.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Unidades recebidas</p>
            <p className="text-2xl font-bold text-green-600">
              {totalEntered % 1 === 0 ? totalEntered : totalEntered.toFixed(2)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Custo total no período</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalCost)}</p>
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
                placeholder="Buscar por material ou observação..."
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
              <Button size="sm" onClick={() => fetchEntries(from, to)} className="bg-blue-600 hover:bg-blue-700">
                Filtrar
              </Button>
              {(from || to) && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setFrom("");
                    setTo("");
                    fetchEntries("", "");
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
              <Loader2 className="w-8 h-8 animate-spin text-green-500" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Material</TableHead>
                  <TableHead className="text-right">Qtd. recebida</TableHead>
                  <TableHead className="text-right">Custo unit.</TableHead>
                  <TableHead className="text-right">Custo total</TableHead>
                  <TableHead>Observação</TableHead>
                  <TableHead>Registrado por</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-sm text-gray-600 whitespace-nowrap">
                      {formatDate(entry.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-mono text-xs">
                          {entry.material.code}
                        </Badge>
                        <span className="font-medium">{entry.material.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-semibold text-green-600">
                      +{entry.quantity % 1 === 0 ? entry.quantity : entry.quantity.toFixed(2)} {entry.material.unit}
                    </TableCell>
                    <TableCell className="text-right text-gray-600">
                      {formatCurrency(entry.unitCost)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(entry.totalCost)}
                    </TableCell>
                    <TableCell className="text-gray-500 text-sm max-w-48 truncate">
                      {entry.note ?? <span className="text-gray-300">—</span>}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{entry.user.username}</Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="w-8 h-8 text-red-400 hover:text-red-600 hover:bg-red-50"
                        onClick={() => setDeleteId(entry.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-gray-400">
                      <PackagePlus className="w-10 h-10 mx-auto mb-2 opacity-30" />
                      <p>Nenhuma entrada encontrada</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar Entrada de Estoque</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Material *</Label>
              <select
                className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
                value={form.materialId}
                onChange={(e) => handleMaterialSelect(e.target.value)}
              >
                <option value="">Selecionar material...</option>
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.code}) — estoque atual: {m.stockQty} {m.unit}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Quantidade *</Label>
                <div className="relative">
                  <Input
                    type="number"
                    min={0.01}
                    step={0.01}
                    placeholder="0"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  />
                  {selectedMat && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 pointer-events-none">
                      {selectedMat.unit}
                    </span>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Custo unitário (R$) *</Label>
                <Input
                  type="number"
                  min={0}
                  step={0.01}
                  placeholder="0,00"
                  value={form.unitCost}
                  onChange={(e) => setForm({ ...form, unitCost: e.target.value })}
                />
              </div>
            </div>

            {previewTotal !== null && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm">
                <div className="flex justify-between text-green-800">
                  <span>Custo total da entrada:</span>
                  <span className="font-semibold">{formatCurrency(previewTotal)}</span>
                </div>
                {selectedMat && form.quantity && (
                  <div className="flex justify-between text-green-700 mt-1">
                    <span>Novo estoque após entrada:</span>
                    <span className="font-semibold">
                      {(selectedMat.stockQty + Number(form.quantity)).toFixed(
                        Number(form.quantity) % 1 !== 0 ? 2 : 0
                      )}{" "}
                      {selectedMat.unit}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label>Observação</Label>
              <Textarea
                placeholder="Ex: Compra NF-e 001234, fornecedor XYZ..."
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving} className="bg-green-600 hover:bg-green-700">
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Registrar Entrada
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir entrada?</AlertDialogTitle>
            <AlertDialogDescription>
              A quantidade será removida do estoque do material. Esta ação não pode ser desfeita.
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
