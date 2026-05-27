"use client";

import { useState, useRef } from "react";
import { useSession, signOut } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Loader2, Camera, Eye, EyeOff, Save, User } from "lucide-react";
import { toast } from "sonner";

export default function ProfilePage() {
  const { data: session, update } = useSession();
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    username: session?.user?.username ?? "",
    email: session?.user?.email ?? "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const initials = (session?.user?.username ?? "")
    .split(".")
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("")
    .slice(0, 2);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);

      const uploadRes = await fetch("/api/profile/upload", {
        method: "POST",
        body: fd,
      });

      if (!uploadRes.ok) {
        const err = await uploadRes.json();
        toast.error(err.error ?? "Erro ao enviar foto");
        return;
      }

      const { url } = await uploadRes.json();

      const saveRes = await fetch(`/api/users/${session?.user?.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profilePhoto: url }),
      });

      if (!saveRes.ok) {
        toast.error("Erro ao salvar foto");
        return;
      }

      await update({ profilePhoto: url });
      toast.success("Foto de perfil atualizada!");
    } finally {
      setUploadingPhoto(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function handleSave() {
    if (!form.username) {
      toast.error("Username é obrigatório");
      return;
    }

    if (form.newPassword) {
      if (form.newPassword.length < 6) {
        toast.error("Nova senha deve ter no mínimo 6 caracteres");
        return;
      }
      if (form.newPassword !== form.confirmPassword) {
        toast.error("As senhas não coincidem");
        return;
      }
    }

    setSaving(true);
    try {
      const body: Record<string, string> = {
        username: form.username,
        email: form.email,
      };
      if (form.newPassword) body.password = form.newPassword;

      const res = await fetch(`/api/users/${session?.user?.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error ?? "Erro ao salvar perfil");
        return;
      }

      await update({ name: form.username, email: form.email, username: form.username });
      setForm((f) => ({ ...f, currentPassword: "", newPassword: "", confirmPassword: "" }));
      toast.success("Perfil atualizado com sucesso!");

      if (form.newPassword) {
        setTimeout(() => {
          signOut({ callbackUrl: "/login" });
        }, 1500);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Meu Perfil</h1>
        <p className="text-sm text-gray-500 mt-1">Gerencie suas informações pessoais e segurança</p>
      </div>

      {/* Photo card */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Foto de Perfil</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div className="relative">
              <Avatar className="w-20 h-20">
                {session?.user?.profilePhoto && (
                  <AvatarImage src={session.user.profilePhoto} alt={session.user.username} />
                )}
                <AvatarFallback className="text-xl bg-blue-100 text-blue-700">
                  {initials || <User className="w-8 h-8" />}
                </AvatarFallback>
              </Avatar>
              {uploadingPhoto && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-full">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                </div>
              )}
            </div>
            <div className="space-y-2">
              <div>
                <p className="font-medium text-gray-900">{session?.user?.username}</p>
                <Badge
                  className={
                    session?.user?.role === "ADMINISTRATOR"
                      ? "bg-blue-100 text-blue-700 border-blue-200 mt-1"
                      : "bg-gray-100 text-gray-700 border-gray-200 mt-1"
                  }
                >
                  {session?.user?.role === "ADMINISTRATOR" ? "Administrador" : "Vendedor"}
                </Badge>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileRef.current?.click()}
                disabled={uploadingPhoto}
              >
                <Camera className="w-4 h-4 mr-2" />
                Alterar foto
              </Button>
              <p className="text-xs text-gray-400">JPG, PNG, WEBP. Máx. 5MB.</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoUpload}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Profile info */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Informações da Conta</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Username *</Label>
            <Input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="seu.username"
            />
          </div>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="seu@email.com (opcional)"
            />
          </div>

          <Separator />

          <p className="text-sm font-medium text-gray-700">Alterar senha</p>
          <p className="text-xs text-gray-400 -mt-2">
            Deixe em branco para manter a senha atual.
          </p>

          <div className="space-y-2">
            <Label>Nova senha</Label>
            <div className="relative">
              <Input
                type={showNewPassword ? "text" : "password"}
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                placeholder="Mínimo 6 caracteres"
                className="pr-10"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                onClick={() => setShowNewPassword(!showNewPassword)}
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Confirmar nova senha</Label>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Repita a nova senha"
                className="pr-10"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {form.newPassword && (
            <p className="text-xs text-amber-600">
              Você será desconectado após alterar a senha.
            </p>
          )}

          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Salvar alterações
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
