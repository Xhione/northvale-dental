"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Check, ChevronDown, EyeOff, Loader2, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  deleteContentItem, moveContentItem, resetContent, saveDoctor, savePlan, saveService, type SaveState,
} from "@/app/(admin)/admin/content-actions";
import { serviceIcons } from "@/lib/content-defaults";
import { cn } from "@/lib/format";

type Kind = "service" | "plan" | "doctor";

export type ServiceRow = {
  id: string; active: boolean; icon: string; image: string;
  nameEn: string; nameEs: string; textEn: string; textEs: string;
  priceEn: string; priceEs: string; durationEn: string; durationEs: string;
};
export type PlanRow = {
  id: string; active: boolean; featured: boolean; price: string;
  nameEn: string; nameEs: string; unitEn: string; unitEs: string;
  featuresEn: string[]; featuresEs: string[]; ctaEn: string; ctaEs: string; badgeEn: string; badgeEs: string;
};
export type DoctorRow = { id: string; active: boolean; name: string; roleEn: string; roleEs: string; years: number };

const photo = (id: string, w = 160) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=60`;

// ---------- building blocks ----------

function Field({
  label, name, defaultValue, error, textarea, hint, className, type = "text",
}: {
  label: string; name: string; defaultValue?: string | number; error?: string; textarea?: boolean; hint?: string; className?: string; type?: string;
}) {
  const base = cn(
    "mt-1 w-full rounded-xl border bg-white px-3 py-2 text-[15px] outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15",
    error ? "border-red-400" : "border-line"
  );
  return (
    <label className={cn("block text-sm", className)}>
      <span className="font-medium text-ink">{label}</span>
      {textarea ? (
        <textarea name={name} defaultValue={defaultValue} rows={3} className={cn(base, "resize-y")} />
      ) : (
        <input name={name} type={type} defaultValue={defaultValue} className={base} />
      )}
      {error ? <span className="mt-1 block text-xs text-red-600">{error}</span> : hint ? <span className="mt-1 block text-xs text-ink-soft">{hint}</span> : null}
    </label>
  );
}

// Two columns: English on the left, Spanish on the right.
function LangColumns({ children }: { children: [ReactNode, ReactNode] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {(["English", "Español"] as const).map((lang, i) => (
        <div key={lang} className="space-y-3 rounded-2xl bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{lang}</p>
          {children[i]}
        </div>
      ))}
    </div>
  );
}

function Toggle({ name, label, defaultChecked }: { name: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-4 accent-brand-700" />
      {label}
    </label>
  );
}

function SaveBar({ state, pending, isNew }: { state: SaveState; pending: boolean; isNew: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
      <button
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-full bg-brand-800 px-5 py-2.5 text-sm font-semibold text-mist transition hover:bg-brand-700 disabled:opacity-60"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : isNew ? <Plus className="size-4" /> : <Check className="size-4" />}
        {isNew ? "Add to website" : "Save changes"}
      </button>
      {state.ok && <span className="text-sm font-medium text-emerald-700">{state.ok}</span>}
      {state.error && <span className="text-sm font-medium text-red-600">{state.error}</span>}
    </div>
  );
}

// Collapsible card: summary row with order/delete buttons, the edit form inside.
function ItemCard({
  kind, id, summary, hidden, first, last, children, defaultOpen = false,
}: {
  kind: Kind; id?: string; summary: ReactNode; hidden?: boolean; first?: boolean; last?: boolean; children: ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={cn("rounded-2xl border bg-white shadow-sm", hidden ? "border-dashed border-slate-300" : "border-line")}>
      <div className="flex items-center gap-3 p-3 pr-4">
        <button type="button" onClick={() => setOpen((o) => !o)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={open}>
          {summary}
          {hidden && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-ink-soft">
              <EyeOff className="size-3" /> Hidden
            </span>
          )}
          <ChevronDown className={cn("ml-auto size-4 shrink-0 text-ink-soft transition", open && "rotate-180")} />
        </button>
        {id && (
          <div className="flex shrink-0 items-center gap-1">
            {(["up", "down"] as const).map((dir) => (
              <form key={dir} action={moveContentItem}>
                <input type="hidden" name="kind" value={kind} />
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="dir" value={dir} />
                <button
                  disabled={dir === "up" ? first : last}
                  className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-slate-100 disabled:opacity-30"
                  aria-label={dir === "up" ? "Move up" : "Move down"}
                >
                  {dir === "up" ? <ArrowUp className="size-4" /> : <ArrowDown className="size-4" />}
                </button>
              </form>
            ))}
            <form
              action={deleteContentItem}
              onSubmit={(e) => {
                if (!confirm("Delete this item from the website?")) e.preventDefault();
              }}
            >
              <input type="hidden" name="kind" value={kind} />
              <input type="hidden" name="id" value={id} />
              <button className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-red-50 hover:text-red-600" aria-label="Delete">
                <Trash2 className="size-4" />
              </button>
            </form>
          </div>
        )}
      </div>
      {open && <div className="border-t border-line p-4 sm:p-5">{children}</div>}
    </div>
  );
}

// Clears the "add new" form after a successful save.
function useResetOnSave(state: SaveState, isNew: boolean) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (isNew && state.ok) ref.current?.reset();
  }, [state, isNew]);
  return ref;
}

// ---------- services ----------

export function ServiceForm({ item }: { item?: ServiceRow }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveService, {});
  const isNew = !item;
  const ref = useResetOnSave(state, isNew);
  const e = state.fieldErrors ?? {};
  return (
    <form ref={ref} action={action} className="space-y-4">
      <input type="hidden" name="originalId" value={item?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Code" name="id" defaultValue={item?.id} error={e.id} hint="Short, e.g. night-guard" />
        <label className="block text-sm">
          <span className="font-medium">Icon</span>
          <select name="icon" defaultValue={item?.icon ?? "sparkles"} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[15px]">
            {serviceIcons.map((i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
        </label>
        <Field label="Photo (Unsplash)" name="image" defaultValue={item?.image} error={e.image} hint="images.unsplash.com link or photo-… id" />
      </div>
      <LangColumns>
        {[
          <div key="en" className="space-y-3">
            <Field label="Name" name="nameEn" defaultValue={item?.nameEn} error={e.nameEn} />
            <Field label="Description" name="textEn" defaultValue={item?.textEn} error={e.textEn} textarea />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Price" name="priceEn" defaultValue={item?.priceEn} error={e.priceEn} />
              <Field label="Duration" name="durationEn" defaultValue={item?.durationEn} error={e.durationEn} />
            </div>
          </div>,
          <div key="es" className="space-y-3">
            <Field label="Nombre" name="nameEs" defaultValue={item?.nameEs} error={e.nameEs} />
            <Field label="Descripción" name="textEs" defaultValue={item?.textEs} error={e.textEs} textarea />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Precio" name="priceEs" defaultValue={item?.priceEs} error={e.priceEs} />
              <Field label="Duración" name="durationEs" defaultValue={item?.durationEs} error={e.durationEs} />
            </div>
          </div>,
        ]}
      </LangColumns>
      <Toggle name="active" label="Show on the website" defaultChecked={item?.active ?? true} />
      <SaveBar state={state} pending={pending} isNew={isNew} />
    </form>
  );
}

export function ServiceList({ items }: { items: ServiceRow[] }) {
  return (
    <div className="space-y-3">
      {items.map((s, i) => (
        <ItemCard
          key={s.id}
          kind="service"
          id={s.id}
          hidden={!s.active}
          first={i === 0}
          last={i === items.length - 1}
          summary={
            <>
              <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                <Image src={photo(s.image)} alt="" fill sizes="48px" className="object-cover" />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">{s.nameEn}</span>
                <span className="block truncate text-sm text-ink-soft">{s.priceEn} · {s.durationEn}</span>
              </span>
            </>
          }
        >
          <ServiceForm item={s} />
        </ItemCard>
      ))}
      <AddNew label="Add a service">
        <ServiceForm />
      </AddNew>
    </div>
  );
}

// ---------- pricing ----------

export function PlanForm({ item }: { item?: PlanRow }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(savePlan, {});
  const isNew = !item;
  const ref = useResetOnSave(state, isNew);
  const e = state.fieldErrors ?? {};
  return (
    <form ref={ref} action={action} className="space-y-4">
      <input type="hidden" name="id" value={item?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Price" name="price" defaultValue={item?.price} error={e.price} hint="e.g. $129" />
      </div>
      <LangColumns>
        {[
          <div key="en" className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Name" name="nameEn" defaultValue={item?.nameEn} error={e.nameEn} />
              <Field label="Per" name="unitEn" defaultValue={item?.unitEn} error={e.unitEn} hint="e.g. per month" />
            </div>
            <Field label="What's included (one per line)" name="featuresEn" defaultValue={item?.featuresEn.join("\n")} error={e.featuresEn} textarea />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Button text" name="ctaEn" defaultValue={item?.ctaEn} error={e.ctaEn} />
              <Field label="Badge (optional)" name="badgeEn" defaultValue={item?.badgeEn} error={e.badgeEn} />
            </div>
          </div>,
          <div key="es" className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nombre" name="nameEs" defaultValue={item?.nameEs} error={e.nameEs} />
              <Field label="Por" name="unitEs" defaultValue={item?.unitEs} error={e.unitEs} hint="p. ej. al mes" />
            </div>
            <Field label="Incluye (uno por línea)" name="featuresEs" defaultValue={item?.featuresEs.join("\n")} error={e.featuresEs} textarea />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Texto del botón" name="ctaEs" defaultValue={item?.ctaEs} error={e.ctaEs} />
              <Field label="Etiqueta (opcional)" name="badgeEs" defaultValue={item?.badgeEs} error={e.badgeEs} />
            </div>
          </div>,
        ]}
      </LangColumns>
      <div className="flex flex-wrap gap-6">
        <Toggle name="active" label="Show on the website" defaultChecked={item?.active ?? true} />
        <Toggle name="featured" label="Highlight this plan" defaultChecked={item?.featured ?? false} />
      </div>
      <SaveBar state={state} pending={pending} isNew={isNew} />
    </form>
  );
}

export function PlanList({ items }: { items: PlanRow[] }) {
  return (
    <div className="space-y-3">
      {items.map((p, i) => (
        <ItemCard
          key={p.id}
          kind="plan"
          id={p.id}
          hidden={!p.active}
          first={i === 0}
          last={i === items.length - 1}
          summary={
            <>
              <span className="grid h-12 min-w-16 shrink-0 place-items-center rounded-xl bg-brand-50 px-2 font-display text-lg font-semibold text-brand-800">
                {p.price}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">
                  {p.nameEn}
                  {p.featured && <span className="ml-2 rounded-full bg-coral/15 px-2 py-0.5 text-xs font-medium text-coral">Highlighted</span>}
                </span>
                <span className="block truncate text-sm text-ink-soft">per {p.unitEn} · {p.featuresEn.length} items</span>
              </span>
            </>
          }
        >
          <PlanForm item={p} />
        </ItemCard>
      ))}
      <AddNew label="Add a plan">
        <PlanForm />
      </AddNew>
    </div>
  );
}

// ---------- doctors ----------

export function DoctorForm({ item }: { item?: DoctorRow }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveDoctor, {});
  const isNew = !item;
  const ref = useResetOnSave(state, isNew);
  const e = state.fieldErrors ?? {};
  return (
    <form ref={ref} action={action} className="space-y-4">
      <input type="hidden" name="id" value={item?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Full name" name="name" defaultValue={item?.name} error={e.name} className="sm:col-span-2" hint="e.g. Dr. Anna Lee" />
        <Field label="Years in practice" name="years" type="number" defaultValue={item?.years} error={e.years} />
      </div>
      <LangColumns>
        {[
          <Field key="en" label="Specialty" name="roleEn" defaultValue={item?.roleEn} error={e.roleEn} />,
          <Field key="es" label="Especialidad" name="roleEs" defaultValue={item?.roleEs} error={e.roleEs} />,
        ]}
      </LangColumns>
      <Toggle name="active" label="Show on the website" defaultChecked={item?.active ?? true} />
      <SaveBar state={state} pending={pending} isNew={isNew} />
    </form>
  );
}

export function DoctorList({ items }: { items: DoctorRow[] }) {
  return (
    <div className="space-y-3">
      {items.map((d, i) => (
        <ItemCard
          key={d.id}
          kind="doctor"
          id={d.id}
          hidden={!d.active}
          first={i === 0}
          last={i === items.length - 1}
          summary={
            <>
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-100 font-semibold text-brand-900">
                {d.name.replace(/^(dr|dra)\.?\s+/i, "").split(/\s+/).slice(0, 2).map((w) => w[0]).join("")}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">{d.name}</span>
                <span className="block truncate text-sm text-ink-soft">{d.roleEn} · {d.years} years</span>
              </span>
            </>
          }
        >
          <DoctorForm item={d} />
        </ItemCard>
      ))}
      <AddNew label="Add a doctor">
        <DoctorForm />
      </AddNew>
    </div>
  );
}

// ---------- misc ----------

function AddNew({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <div className="rounded-2xl border border-brand-100 bg-brand-50/40 p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="font-semibold">{label}</p>
        <button type="button" onClick={() => setOpen(false)} className="text-sm text-ink-soft hover:text-ink">Cancel</button>
      </div>
      {children}
    </div>
  ) : (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-brand-500/40 py-4 text-sm font-semibold text-brand-800 transition hover:bg-brand-50"
    >
      <Plus className="size-4" /> {label}
    </button>
  );
}

export function ResetContentButton() {
  const [pending, setPending] = useState(false);
  return (
    <form
      action={async () => {
        setPending(true);
        await resetContent();
        setPending(false);
      }}
      onSubmit={(e) => {
        if (!confirm("Restore the original services, prices and doctors? Your changes will be lost.")) e.preventDefault();
      }}
    >
      <button disabled={pending} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-ink-soft hover:text-ink disabled:opacity-60">
        {pending ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
        Restore original content
      </button>
    </form>
  );
}
