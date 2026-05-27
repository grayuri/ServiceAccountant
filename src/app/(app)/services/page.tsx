"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Plus, Pencil, Trash2, Search, Loader2, Wrench, X } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/format";

interface Material {
  id: string;
  name: string;
  code: string;
  unit: string;
  unitCost: number;
}

interface ServiceMaterial {
  material: Material;
  quantity: number;
}

interface Service {
  id: string;
  name: string;
  code: string;
  price: number;
  materials: ServiceMaterial[];
}

interface FormMaterial {
  materialId: string;
  quantity: string;
}

const emptyForm = { name: "", code: "", price: "" };

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Service | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formMaterials, setFormMaterials] = useState<FormMaterial[]>([]);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, mRes] = await Promise.all([fetch("/api/services"), fetch("/api/materials")]);
      setServices(await sRes.json());
      setMaterials(await mRes.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormMaterials([]);
    setDialogOpen(true);
  }

  function openEdit(service: Service) {
    setEditing(service);
    setForm({ name: service.name, code: service.code, price: String(service.price) });
    setFormMaterials(
      service.materials.map((sm) => ({
        materialId: sm.material.id,
        quantity: String(sm.quantity),
      }))
    );
    setDialogOpen(true);
  }

  function addMaterialRow() {
    setFormMaterials((prev) => [...prev, { materialId: "", quantity: "1" }]);
  }

  function updateMaterialRow(idx: number, field: keyof FormMaterial, value: string) {
    setFormMaterials((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  }

  function removeMaterialRow(idx: number) {
    setFormMaterials((prev) => prev.filter((_, i) => i !== idx));
  }

  function calcServiceCost(): number {
    return formMaterials.reduce((sum, fm) => {
      const mat = materials.find((m) => m.id === fm.materialId);
      if (!mat) return sum;
      return sum + mat.unitCost * Number(fm.quantity || 0);
    }, 0);
  }

  async function handleSave() {
    if (!form.name || !form.code || !form.price) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    const invalidMaterials = formMaterials.some((fm) => !fm.materialId || !fm.quantity);
    if (invalidMaterials) {
      toast.error("Preencha todos os insumos adicionados");
      return;
    }

    setSaving(true);
    try {
      const url = editing ? `/api/services/${editing.id}` : "/api/services";
      const method = editing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          code: form.code,
          price: Number(form.price),
          materials: formMaterials.map((fm) => ({
            materialId: fm.materialId,
            quantity: Number(fm.quantity),
          })),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error ?? "Erro ao salvar serviço");
        return;
      }

      toast.success(editing ? "Serviço atualizado!" : "Serviço cadastrado!");
      setDialogOpen(false);
      fetchData();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    const res = await fetch(`/api/services/${deleteId}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Serviço excluído!");
      fetchData();
    } else {
      toast.error("Erro ao excluir serviço");
    }
    setDeleteId(null);
  }

  const filtered = services.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Serviços</h1>
          <p className="text-sm text-gray-500 mt-1">
            Cadastre serviços e vincule os insumos utilizados
          </p>
        </div>
        <Button onClick={openCreate} className="bg-blue-600 hover:bg-blue-700">
          <Plus className="w-4 h-4 mr-2" />
          Novo Serviço
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                className="pl-9"
                placeholder="Buscar por nome ou código..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Insumos</TableHead>
                  <TableHead className="text-right">Custo</TableHead>
                  <TableHead className="text-right">Preço</TableHead>
                  <TableHead className="text-right">Margem</TableHead>
                  <TableHead className="w-20"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((s) => {
                  const cost = s.materials.reduce(
                    (sum, sm) => sum + sm.material.unitCost * sm.quantity,
                    0
                  );
                  const margin = s.price - cost;
                  const marginPct = s.price > 0 ? (margin / s.price) * 100 : 0;
                  return (
                    <TableRow key={s.id}>
                      <TableCell>
                        <Badge variant="outline" className="font-mono">
                          {s.code}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {s.materials.length === 0 ? (
                            <span className="text-gray-400 text-xs">Nenhum</span>
                          ) : (
                            s.materials.map((sm, idx) => (
                              <Badge key={idx} variant="secondary" className="text-xs">
                                {sm.quantity}× {sm.material.name}
                              </Badge>
                            ))
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right text-gray-500">
                        {formatCurrency(cost)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(s.price)}
                      </TableCell>
                      <TableCell className="text-right">
                        <span
                          className={
                            margin >= 0 ? "text-green-600 font-medium" : "text-red-600 font-medium"
                          }
                        >
                          {formatCurrency(margin)} ({marginPct.toFixed(0)}%)
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1 justify-end">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="w-8 h-8"
                            onClick={() => openEdit(s)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="w-8 h-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                            onClick={() => setDeleteId(s.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-gray-400">
                      <Wrench className="w-10 h-10 mx-auto mb-2 opacity-30" />
                      <p>Nenhum serviço encontrado</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Serviço" : "Novo Serviço"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Nome *</Label>
                <Input
                  placeholder="Impressão fotográfica"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Código *</Label>
                <Input
                  placeholder="IMP-FOT"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Preço de venda (R$) *</Label>
              <Input
                type="number"
                min={0}
                step={0.01}
                placeholder="0,00"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>

            {/* Materials section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Insumos utilizados</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addMaterialRow}
                  disabled={materials.length === 0}
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Adicionar insumo
                </Button>
              </div>

              {formMaterials.length === 0 && (
                <p className="text-xs text-gray-400">Nenhum insumo vinculado a este serviço</p>
              )}

              {formMaterials.map((fm, idx) => {
                const selectedMat = materials.find((m) => m.id === fm.materialId);
                return (
                  <div key={idx} className="flex gap-2 items-start">
                    <div className="flex-1">
                      <select
                        className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
                        value={fm.materialId}
                        onChange={(e) => updateMaterialRow(idx, "materialId", e.target.value)}
                      >
                        <option value="">Selecionar material...</option>
                        {materials.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.code})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="w-28">
                      <Input
                        type="number"
                        min={0.01}
                        step={0.01}
                        placeholder="Qtd."
                        value={fm.quantity}
                        onChange={(e) => updateMaterialRow(idx, "quantity", e.target.value)}
                      />
                    </div>
                    {selectedMat && (
                      <span className="text-xs text-gray-400 pt-2 whitespace-nowrap">
                        {selectedMat.unit}
                      </span>
                    )}
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="w-8 h-9 text-gray-400 hover:text-red-500"
                      onClick={() => removeMaterialRow(idx)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                );
              })}

              {formMaterials.length > 0 && (
                <div className="bg-gray-50 rounded-lg p-3 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Custo estimado por unidade:</span>
                    <span className="font-medium">{formatCurrency(calcServiceCost())}</span>
                  </div>
                  {form.price && (
                    <div className="flex justify-between mt-1">
                      <span className="text-gray-600">Margem estimada:</span>
                      <span
                        className={
                          Number(form.price) - calcServiceCost() >= 0
                            ? "font-medium text-green-600"
                            : "font-medium text-red-600"
                        }
                      >
                        {formatCurrency(Number(form.price) - calcServiceCost())}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving} className="bg-blue-600 hover:bg-blue-700">
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              {editing ? "Salvar" : "Cadastrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir serviço?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O serviço será removido permanentemente.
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
