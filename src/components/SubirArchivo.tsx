"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { registrarDocumento } from "@/app/(app)/clientas/acciones";

/** Reduce una foto a un tamaño razonable antes de subirla (ahorra espacio y datos). */
export async function comprimir(archivo: File): Promise<Blob> {
  if (!archivo.type.startsWith("image/")) return archivo;
  const bitmap = await createImageBitmap(archivo).catch(() => null);
  if (!bitmap) return archivo;
  const max = 1600;
  const escala = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return await new Promise((res) => canvas.toBlob((b) => res(b ?? archivo), "image/jpeg", 0.82));
}

export function SubirArchivo({
  clientaId,
  tipo,
  sesionId,
  texto,
  aceptar = "image/*",
}: {
  clientaId: string;
  tipo: "consentimiento" | "antes" | "despues" | "otro";
  sesionId?: string;
  texto: string;
  aceptar?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState<string | null>(null);
  const router = useRouter();

  const subir = async (archivos: FileList | null) => {
    if (!archivos?.length) return;
    const supabase = crearClienteNavegador();
    for (const archivo of Array.from(archivos)) {
      setEstado("Subiendo…");
      const blob = await comprimir(archivo);
      const esPdf = archivo.type === "application/pdf";
      const ext = esPdf ? "pdf" : blob.type === "image/jpeg" ? "jpg" : (archivo.name.split(".").pop() ?? "bin");
      const ruta = `${clientaId}/${tipo}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage
        .from("clientas")
        .upload(ruta, blob, { contentType: esPdf ? "application/pdf" : blob.type || archivo.type });
      if (error) {
        setEstado(`No se pudo subir: ${error.message}`);
        return;
      }
      const r = await registrarDocumento({ clienta_id: clientaId, tipo, ruta, nombre: archivo.name, sesion_id: sesionId ?? null });
      if (r.error) {
        setEstado(r.error);
        return;
      }
    }
    setEstado(null);
    if (input.current) input.current.value = "";
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={input}
        type="file"
        accept={aceptar}
        multiple
        className="hidden"
        onChange={(e) => subir(e.target.files)}
      />
      <button type="button" className="boton-secundario" onClick={() => input.current?.click()} disabled={estado === "Subiendo…"}>
        {estado === "Subiendo…" ? "Subiendo…" : texto}
      </button>
      {estado && estado !== "Subiendo…" && <p className="text-sm text-alerta">{estado}</p>}
    </div>
  );
}
