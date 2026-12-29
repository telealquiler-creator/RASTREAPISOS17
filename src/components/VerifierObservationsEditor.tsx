import { useState } from 'react';
import { CalendarDays, MessageSquareText, Plus } from 'lucide-react';
import {
  VERIFIER_OBSERVATION_PRESETS,
  VERIFIER_OBSERVATIONS_MAX_LEN,
  appendObservationPreset,
  buildVisitFromPresetText,
} from '../lib/verifierObservations';

interface VerifierObservationsEditorProps {
  value: string;
  onChange: (next: string) => void;
  idPrefix?: string;
  label?: string;
}

export function VerifierObservationsEditor({
  value,
  onChange,
  idPrefix = 'verifier-obs',
  label = 'Observaciones (aparecen en el anuncio)',
}: VerifierObservationsEditorProps) {
  const [visitDate, setVisitDate] = useState<string>(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return tomorrow.toISOString().slice(0, 10);
  });

  const handleAddPreset = (presetText: string) => {
    onChange(appendObservationPreset(value, presetText));
  };

  return (
    <div className="space-y-2.5 rounded-xl border border-[#fcd34d] bg-[#fffbeb]/80 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={`${idPrefix}-textarea`}
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#92400e]"
        >
          <MessageSquareText className="h-4 w-4 shrink-0 text-[#d97706]" aria-hidden="true" />
          <span>{label}</span>
        </label>
        <span className="text-[10px] font-semibold text-[#92400e]/80 tabular-nums">
          {value.length}/{VERIFIER_OBSERVATIONS_MAX_LEN}
        </span>
      </div>

      {/* Editable date-based preset: "Se puede visitar a partir de X día" */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#fde68a] bg-white px-2.5 py-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#06143d]">
          <CalendarDays className="h-3.5 w-3.5 text-[#0b7a4b]" aria-hidden="true" />
          Se puede visitar a partir de:
        </span>
        <input
          type="date"
          value={visitDate}
          onChange={(e) => setVisitDate(e.target.value)}
          aria-label="Fecha a partir de la cual se puede visitar"
          className="h-7 rounded-md border border-[#d6dee8] bg-white px-2 text-xs font-semibold text-[#06143d] tabular-nums focus:border-[#0b7a4b] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => handleAddPreset(buildVisitFromPresetText(visitDate))}
          className="inline-flex h-7 items-center gap-1 rounded-md bg-[#0b7a4b] px-2.5 text-[11px] font-bold text-white transition-colors hover:bg-[#09623d]"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          <span>Añadir fecha</span>
        </button>
      </div>

      {/* Quick selectable tenant/profile presets */}
      <div className="flex flex-wrap gap-1.5">
        {VERIFIER_OBSERVATION_PRESETS.map((preset) => {
          const isIncluded = value
            .toLowerCase()
            .includes(preset.text.toLowerCase().replace(/[.]+$/, ''));
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleAddPreset(preset.text)}
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-[11px] font-bold transition-colors ${
                isIncluded
                  ? 'border-[#0b7a4b] bg-[#ecfdf5] text-[#065f46]'
                  : 'border-[#d6dee8] bg-white text-[#06143d] hover:border-[#d97706] hover:bg-[#fef3c7]'
              }`}
            >
              <Plus className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{preset.label}</span>
            </button>
          );
        })}
      </div>

      <textarea
        id={`${idPrefix}-textarea`}
        rows={3}
        maxLength={VERIFIER_OBSERVATIONS_MAX_LEN}
        value={value}
        onChange={(e) =>
          onChange(e.target.value.slice(0, VERIFIER_OBSERVATIONS_MAX_LEN))
        }
        placeholder="Pulsa una opción de arriba o escribe aquí las observaciones que se mostrarán en la sección «Observaciones del verificador» del anuncio. Puedes modificar libremente el texto."
        className="w-full rounded-lg border border-[#fcd34d] bg-white px-3 py-2 text-xs leading-relaxed text-[#06143d] placeholder:text-[#94a3b8] focus:border-[#d97706] focus:outline-none"
      />
      <p className="text-[10px] leading-snug text-[#78350f]">
        Todo lo que escribas o elijas aquí se puede editar libremente y aparecerá visible en la nueva sección <strong>Observaciones del verificador</strong> del anuncio y en el informe.
      </p>
    </div>
  );
}
