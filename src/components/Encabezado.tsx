export function Encabezado({
  etiqueta,
  titulo,
  texto,
}: {
  etiqueta?: string;
  titulo: string;
  texto?: string;
}) {
  return (
    <div className="mb-8">
      {etiqueta && <p className="etiqueta text-bronce">{etiqueta}</p>}
      <h1 className="titulo mt-1 text-4xl md:text-5xl">{titulo}</h1>
      {texto && <p className="mt-2 max-w-xl text-taupe">{texto}</p>}
    </div>
  );
}

export function ProximaFase({ fase, que }: { fase: number; que: string }) {
  return (
    <div className="tarjeta flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="etiqueta text-bronce">Fase {fase}</span>
      <p className="titulo text-2xl">Muy pronto</p>
      <p className="max-w-sm text-taupe">{que}</p>
    </div>
  );
}
