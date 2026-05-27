"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  CheckCircle,
  Loader2,
  ReceiptText,
} from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/format";

interface ServiceMaterial {
  material: { name: string; unit: string };
  quantity: number;
}

interface Service {
  id: string;
  name: string;
  code: string;
  price: number;
  materials: ServiceMaterial[];
}

interface CartItem {
  service: Service;
  quantity: number;
}

export default function PDVPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastSale, setLastSale] = useState<{ id: string; total: number } | null>(null);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/services");
      const data = await res.json();
      setServices(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const filtered = services.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.code.toLowerCase().includes(search.toLowerCase())
  );

  function addToCart(service: Service) {
    setCart((prev) => {
      const existing = prev.find((i) => i.service.id === service.id);
      if (existing) {
        return prev.map((i) =>
          i.service.id === service.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { service, quantity: 1 }];
    });
  }

  function updateQty(serviceId: string, qty: number) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.service.id !== serviceId));
    } else {
      setCart((prev) =>
        prev.map((i) => (i.service.id === serviceId ? { ...i, quantity: qty } : i))
      );
    }
  }

  function removeFromCart(serviceId: string) {
    setCart((prev) => prev.filter((i) => i.service.id !== serviceId));
  }

  const cartTotal = cart.reduce((sum, i) => sum + i.service.price * i.quantity, 0);

  async function handleCheckout() {
    if (!cart.length) return;
    setSubmitting(true);

    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((i) => ({
            serviceId: i.service.id,
            quantity: i.quantity,
            unitPrice: i.service.price,
          })),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error ?? "Erro ao registrar venda");
        return;
      }

      const sale = await res.json();
      setLastSale({ id: sale.id, total: sale.total });
      setCart([]);
      toast.success("Venda registrada com sucesso!");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex h-full">
      {/* Services panel */}
      <div className="flex-1 flex flex-col p-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ponto de Venda</h1>
          <p className="text-sm text-gray-500 mt-1">Selecione os serviços e registre a venda</p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            className="pl-9"
            placeholder="Buscar por nome ou código..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          </div>
        ) : (
          <ScrollArea className="flex-1">
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 pr-2">
              {filtered.map((service) => {
                const inCart = cart.find((i) => i.service.id === service.id);
                return (
                  <Card
                    key={service.id}
                    className={`cursor-pointer transition-all hover:shadow-md hover:border-blue-300 ${
                      inCart ? "border-blue-400 bg-blue-50" : ""
                    }`}
                    onClick={() => addToCart(service)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <Badge variant="outline" className="text-xs font-mono">
                          {service.code}
                        </Badge>
                        {inCart && (
                          <Badge className="text-xs bg-blue-600">
                            {inCart.quantity}x
                          </Badge>
                        )}
                      </div>
                      <p className="font-medium text-gray-900 text-sm leading-tight mb-1">
                        {service.name}
                      </p>
                      {service.materials.length > 0 && (
                        <p className="text-xs text-gray-400 mb-2">
                          {service.materials.map((m) => `${m.quantity} ${m.material.unit} ${m.material.name}`).join(", ")}
                        </p>
                      )}
                      <p className="text-blue-600 font-bold text-base">
                        {formatCurrency(service.price)}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
              {filtered.length === 0 && (
                <div className="col-span-full flex flex-col items-center justify-center py-16 text-gray-400">
                  <Search className="w-12 h-12 mb-3 opacity-30" />
                  <p>Nenhum serviço encontrado</p>
                </div>
              )}
            </div>
          </ScrollArea>
        )}
      </div>

      {/* Cart panel */}
      <div className="w-80 border-l border-gray-200 bg-white flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-gray-700" />
            <h2 className="font-semibold text-gray-900">Carrinho</h2>
            {cart.length > 0 && (
              <Badge className="ml-auto bg-blue-600">{cart.length}</Badge>
            )}
          </div>
        </div>

        {lastSale && (
          <div className="mx-4 mt-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-green-800">Venda registrada!</p>
              <p className="text-green-600">{formatCurrency(lastSale.total)}</p>
            </div>
            <button
              className="ml-auto text-green-400 hover:text-green-600"
              onClick={() => setLastSale(null)}
            >
              ×
            </button>
          </div>
        )}

        <ScrollArea className="flex-1 p-4">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-12 text-gray-300">
              <ReceiptText className="w-12 h-12 mb-3" />
              <p className="text-sm">Carrinho vazio</p>
              <p className="text-xs mt-1">Clique nos serviços para adicionar</p>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((item) => (
                <div key={item.service.id} className="bg-gray-50 rounded-lg p-3">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {item.service.name}
                      </p>
                      <p className="text-xs text-gray-400">{item.service.code}</p>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.service.id)}
                      className="ml-2 text-gray-300 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateQty(item.service.id, item.quantity - 1)}
                        className="w-6 h-6 rounded border border-gray-300 flex items-center justify-center hover:bg-gray-100"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <Input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) => updateQty(item.service.id, Number(e.target.value))}
                        className="w-14 h-6 text-center text-sm px-1"
                      />
                      <button
                        onClick={() => updateQty(item.service.id, item.quantity + 1)}
                        className="w-6 h-6 rounded border border-gray-300 flex items-center justify-center hover:bg-gray-100"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-gray-900">
                      {formatCurrency(item.service.price * item.quantity)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        <div className="p-4 border-t border-gray-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-gray-600">Total</span>
            <span className="text-xl font-bold text-gray-900">{formatCurrency(cartTotal)}</span>
          </div>
          <Button
            className="w-full bg-blue-600 hover:bg-blue-700"
            disabled={cart.length === 0 || submitting}
            onClick={handleCheckout}
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Registrando...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Finalizar Venda
              </>
            )}
          </Button>
          {cart.length > 0 && (
            <Button variant="outline" className="w-full" onClick={() => setCart([])}>
              Limpar Carrinho
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
