import FormMessage from "./FormMessage";

export default function HorasRegistrosAvisos({ horas }) {
  const sinControles = horas.viajes_sin_registro ?? 0;
  const incompletos = horas.viajes_incompletos ?? 0;
  const inconsistentes = horas.viajes_inconsistentes ?? 0;
  const revisiones = [
    incompletos > 0 && `${incompletos} ${incompletos === 1 ? "viaje con controles incompletos" : "viajes con controles incompletos"}`,
    inconsistentes > 0 && `${inconsistentes} ${inconsistentes === 1 ? "viaje con controles inconsistentes" : "viajes con controles inconsistentes"}`,
  ].filter(Boolean);

  return <>
    {sinControles > 0 && <FormMessage variant="info" title="Sin controles QR" announce={false}>
      Hay {sinControles} {sinControles === 1 ? "viaje sin controles" : "viajes sin controles"} de salida y regreso. Esto es normal en viajes que aún no comenzaron. Si ya se realizaron, revisá sus controles. Todavía no tienen horas confirmadas.
    </FormMessage>}
    {revisiones.length > 0 && <FormMessage variant="warning" title="Controles por revisar" announce={false}>
      Hay {revisiones.join(" y ")}. Revisá los controles de esos viajes para poder confirmar sus horas. Por ahora no se incluyen en el total confirmado.
    </FormMessage>}
  </>;
}
