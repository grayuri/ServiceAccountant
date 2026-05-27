"use client";

import { useEffect, useState, useCallback, Fragment } from "react";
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
import { Plus, Trash2, Loader2, AlertTriangle, X, Search } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatDate } from "@/lib/format";

interface Material {
  id: string;
  name: string;
  code: string;
  unit: string;
  unitCost: number;
}

interface LossItem {
  material: Material;
  quantity: number;
  unitCost: number;
  total: number;
}

interface Loss {
  id: string;
  reason: string;
  totalCost: number;
  createdAt: string;
  user: { username: string };
  items: LossItem[];
}

interface FormItem {
  materialId: string;
  quantity: string;
}

export default function LossesPage() {
  const [losses, setLosses] = useState<Loss[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [formItems, setFormItems] = useState<FormItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const fetchData = useCallback(async (f: string, t: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (f) params.set("from", f);
      if (t) params.set("to", t);
      const [lRes, mRes] = await Promise.all([
        fetch(`/api/losses?${params}`),
        fetch("/api/materials"),
      ]);
      setLosses(await lRes.json());
      setMaterials(await mRes.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData("", "");
  }, [fetchData]);

  function addItem() {
    setFormItems((prev) => [...prev, { materialId: "", quantity: "1" }]);
  }

  function updateItem(idx: number, field: keyof FormItem, value: string) {
    setFormItems((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  }

  function removeItem(idx: number) {
    setFormItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function calcTotal() {
    return formItems.reduce((sum, fi) => {
      const mat = materials.find((m) => m.id === fi.materialId);
      if (!mat) return sum;
      return sum + mat.unitCost * Number(fi.quantity || 0);
    }, 0);
  }

  async function handleSave() {
    if (!reason) {
      toast.error("Informe o motivo da perda");
      return;
    }
    if (formItems.length === 0) {
      toast.error("Adicione ao menos um material");
      return;
    }
    const invalid = formItems.some((fi) => !fi.materialId || !fi.quantity);
    if (invalid) {
      toast.error("Preencha todos os itens adicionados");
      return;
    }

    setSaving(true);
    try {
      const items = formItems.map((fi) => {
        const mat = materials.find((m) => m.id === fi.materialId)!;
        return {
          materialId: fi.materialId,
          quantity: Number(fi.quantity),
          unitCost: mat.unitCost,
        };
      });

      const res = await fetch("/api/losses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, items }),
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error ?? "Erro ao registrar perda");
        return;
      }

      toast.success("Perda registrada!");
      setDialogOpen(false);
      setReason("");
      setFormItems([]);
      fetchData(from, to);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    const res = await fetch(`/api/losses/${deleteId}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Perda excluída!");
      fetchData(from, to);
    } else {
      toast.error("Erro ao excluir perda");
    }
    setDeleteId(null);
  }

  const filtered = losses.filter((l) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      l.reason.toLowerCase().includes(q) ||
      l.user.username.toLowerCase().includes(q) ||
      l.items.some((i) => i.material.name.toLowerCase().includes(q))
    );
  });

  const totalLossCost = filtered.reduce((s, l) => s + l.totalCost, 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Registro de Perdas</h1>
          <p className="text-sm text-gray-500 mt-1">
            Registre materiais perdidos e controle o custo das perdas
          </p>
        </div>
        <Button
          onClick={() => {
            setReason("");
            setFormItems([]);
            setDialogOpen(true);
          }}
          className="bg-amber-600 hover:bg-amber-700"
        >
          <Plus className="w-4 h-4 mr-2" />
          Registrar Perda
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Total de registros</p>
            <p className="text-2xl font-bold text-gray-900">{filtered.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Custo total no período</p>
            <p className="text-2xl font-bold text-red-600">{formatCurrency(totalLossCost)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Média por registro</p>
            <p className="text-2xl font-bold text-amber-600">
              {filtered.length > 0 ? formatCurrency(totalLossCost / filtered.length) : "—"}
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
                placeholder="Buscar por motivo, material ou usuário..."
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
              <Button size="sm" onClick={() => fetchData(from, to)} className="bg-blue-600 hover:bg-blue-700">
                Filtrar
              </Button>
              {(from || to) && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setFrom("");
                    setTo("");
                    fetchData("", "");
                  }}
                >
                  Limpar
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Motivo</TableHead>
                  <TableHead>Registrado por</TableHead>
                  <TableHead>Itens</TableHead>
                  <TableHead className="text-right">Custo Total</TableHead>
                  <TableHead className="w-20"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((loss) => (
                  <Fragment key={loss.id}>
                    <TableRow
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => setExpandedId(expandedId === loss.id ? null : loss.id)}
                    >
                      <TableCell className="text-sm text-gray-600">
                        {formatDate(loss.createdAt)}
                      </TableCell>
                      <TableCell className="font-medium">{loss.reason}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{loss.user.username}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{loss.items.length} item(s)</Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold text-red-600">
                        {formatCurrency(loss.totalCost)}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="w-8 h-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteId(loss.id);
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                    {expandedId === loss.id && (
                      <TableRow>
                        <TableCell colSpan={6} className="bg-amber-50 px-6 py-3">
                          <div className="space-y-1">
                            {loss.items.map((item, idx) => (
                              <div key={idx} className="flex justify-between text-sm">
                                <span className="text-gray-700">
                                  {item.quantity}× {item.material.name} ({item.material.unit})
                                </span>
                                <span className="text-gray-500">
                                  {formatCurrency(item.unitCost)} / un. ={" "}
                                  <strong>{formatCurrency(item.total)}</strong>
                                </span>
                              </div>
                            ))}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-gray-400">
                      <AlertTriangle className="w-10 h-10 mx-auto mb-2 opacity-30" />
                      <p>Nenhuma perda encontrada</p>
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
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Registrar Perda</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Motivo *</Label>
              <Textarea
                placeholder="Descreva o motivo da perda..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Materiais perdidos</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addItem}
                  disabled={materials.length === 0}
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Adicionar
                </Button>
              </div>

              {formItems.map((fi, idx) => {
                const selectedMat = materials.find((m) => m.id === fi.materialId);
                return (
                  <div key={idx} className="flex gap-2 items-start">
                    <div className="flex-1">
                      <select
                        className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
                        value={fi.materialId}
                        onChange={(e) => updateItem(idx, "materialId", e.target.value)}
                      >
                        <option value="">Selecionar material...</option>
                        {materials.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.code}) — {formatCurrency(m.unitCost)}/{m.unit}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="w-24">
                      <Input
                        type="number"
                        min={0.01}
                        step={0.01}
                        placeholder="Qtd."
                        value={fi.quantity}
                        onChange={(e) => updateItem(idx, "quantity", e.target.value)}
                      />
                    </div>
                    {selectedMat && (
                      <span className="text-xs text-gray-400 pt-2">{selectedMat.unit}</span>
                    )}
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="w-8 h-9 text-gray-400 hover:text-red-500"
                      onClick={() => removeItem(idx)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                );
              })}

              {formItems.length > 0 && (
                <div className="bg-amber-50 rounded-lg p-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-amber-800">Custo total da perda:</span>
                    <span className="font-semibold text-red-600">{formatCurrency(calcTotal())}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving} className="bg-amber-600 hover:bg-amber-700">
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Registrar Perda
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir registro de perda?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita.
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
