"use client";
// Campo de arquivo que confere o tamanho no navegador, antes do envio (DEF-17):
// arquivo acima do limite mostra a mensagem no próprio campo e bloqueia o envio.
import { useState } from "react";

export default function FileInput({ name, maxBytes, tooLargeMessage }: { name: string; maxBytes: number; tooLargeMessage: string }) {
  const [error, setError] = useState("");
  return (
    <>
      <input
        type="file"
        name={name}
        required
        className="input"
        onChange={(e) => {
          const f = e.currentTarget.files?.[0];
          const msg = f && f.size > maxBytes ? tooLargeMessage : "";
          e.currentTarget.setCustomValidity(msg);
          setError(msg);
          if (msg) e.currentTarget.reportValidity();
        }}
      />
      {error && <p className="mt-1 text-sm font-medium text-red-600" role="alert">{error}</p>}
    </>
  );
}
