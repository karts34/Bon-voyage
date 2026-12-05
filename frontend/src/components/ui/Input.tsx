"use client";

import React, { useEffect, useRef, useState } from "react";
import { MapPin, Minus, Plus, Search, Users } from "lucide-react";
import { apiRequest } from "@/lib/api";

interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

export function InputField({
  label,
  error,
  helperText,
  leftIcon,
  rightSlot,
  id,
  className = "",
  ...rest
}: InputFieldProps) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label htmlFor={inputId} className="text-xs font-medium text-aurora-text-secondary">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="absolute left-3.5 text-aurora-text-muted pointer-events-none">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          className={`w-full min-h-[44px] bg-aurora-bg-input text-aurora-text-primary placeholder:text-aurora-text-muted border ${
            error ? "border-aurora-status-error" : "border-aurora-border-default focus:border-aurora-border-active"
          } rounded-md px-3.5 ${leftIcon ? "pl-10" : ""} ${rightSlot ? "pr-11" : ""} text-sm transition-colors outline-none ${className}`}
          {...rest}
        />
        {rightSlot && <div className="absolute right-2 flex items-center">{rightSlot}</div>}
      </div>
      {error && <span className="text-xs text-aurora-status-error">{error}</span>}
      {!error && helperText && <span className="text-xs text-aurora-text-muted">{helperText}</span>}
    </div>
  );
}

export function SearchBar({
  value,
  onChange,
  placeholder = "Search...",
  className = "",
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <InputField
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      leftIcon={<Search className="h-4 w-4" />}
      className={className}
    />
  );
}

export interface LocationOption {
  slug: string;
  name: string;
  state: string;
}

const FALLBACK_LOCATIONS: LocationOption[] = [
  { slug: "salem", name: "Salem", state: "Tamil Nadu" },
  { slug: "chennai", name: "Chennai", state: "Tamil Nadu" },
  { slug: "ooty", name: "Ooty", state: "Tamil Nadu" },
  { slug: "kodaikanal", name: "Kodaikanal", state: "Tamil Nadu" },
  { slug: "coimbatore", name: "Coimbatore", state: "Tamil Nadu" },
  { slug: "madurai", name: "Madurai", state: "Tamil Nadu" },
  { slug: "mysuru", name: "Mysuru", state: "Karnataka" },
  { slug: "bengaluru", name: "Bengaluru", state: "Karnataka" },
  { slug: "goa", name: "Goa", state: "Goa" },
  { slug: "kerala", name: "Kerala (Kochi)", state: "Kerala" },
  { slug: "delhi", name: "Delhi", state: "Delhi NCR" },
];

export function LocationAutocomplete({
  label,
  valueSlug,
  onSelect,
  placeholder = "Select city",
  rightAction,
}: {
  label: string;
  valueSlug: string;
  onSelect: (loc: LocationOption) => void;
  placeholder?: string;
  rightAction?: React.ReactNode;
}) {
  const [options, setOptions] = useState<LocationOption[]>(FALLBACK_LOCATIONS);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const found = options.find((o) => o.slug === valueSlug);
    if (found) setQuery(found.name);
  }, [valueSlug, options]);

  useEffect(() => {
    let active = true;
    apiRequest<{ locations: LocationOption[] }>(`/locations/search?q=${encodeURIComponent(query)}`)
      .then((res) => {
        if (active && res.locations?.length) {
          setOptions(res.locations);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [query]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = options.filter(
    (o) =>
      o.name.toLowerCase().includes(query.toLowerCase()) ||
      o.state.toLowerCase().includes(query.toLowerCase()) ||
      o.slug.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative flex flex-col gap-1.5 w-full">
      <label className="text-xs font-medium text-aurora-text-secondary">{label}</label>
      <div className="relative flex items-center">
        <MapPin className="h-4 w-4 text-aurora-accent-cyan absolute left-3.5 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          aria-autocomplete="list"
          className="w-full min-h-[44px] bg-aurora-bg-input text-aurora-text-primary placeholder:text-aurora-text-muted border border-aurora-border-default focus:border-aurora-border-active rounded-md pl-10 pr-10 text-sm outline-none"
        />
        {rightAction && <div className="absolute right-1.5">{rightAction}</div>}
      </div>
      {open && (
        <ul
          role="listbox"
          className="absolute z-40 top-full mt-1.5 w-full max-h-60 overflow-y-auto bg-aurora-bg-elevated border border-aurora-border-active/60 rounded-md shadow-aurora-md py-1"
        >
          {(filtered.length ? filtered : options).map((loc) => (
            <li key={loc.slug}>
              <button
                type="button"
                onClick={() => {
                  setQuery(loc.name);
                  onSelect(loc);
                  setOpen(false);
                }}
                className="w-full text-left px-3.5 py-2.5 text-sm hover:bg-aurora-bg-card flex items-center justify-between text-aurora-text-primary"
              >
                <span className="font-medium">{loc.name}</span>
                <span className="text-xs text-aurora-text-muted">{loc.state}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function PassengerSelector({
  adults,
  childrenCount,
  onChange,
}: {
  adults: number;
  childrenCount: number;
  onChange: (adults: number, children: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const total = adults + childrenCount;

  return (
    <div className="relative flex flex-col gap-1.5 w-full">
      <label className="text-xs font-medium text-aurora-text-secondary">Passengers</label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full min-h-[44px] bg-aurora-bg-input text-aurora-text-primary border border-aurora-border-default hover:border-aurora-border-hover rounded-md px-3.5 flex items-center justify-between text-sm"
      >
        <span className="inline-flex items-center gap-2">
          <Users className="h-4 w-4 text-aurora-accent-cyan" />
          <span className="tabular-nums">
            {total} {total === 1 ? "Passenger" : "Passengers"}
          </span>
        </span>
        <span className="text-xs text-aurora-text-muted">
          {adults}A{childrenCount > 0 ? ` · ${childrenCount}C` : ""}
        </span>
      </button>

      {open && (
        <div className="absolute z-40 top-full mt-1.5 w-full min-w-[230px] bg-aurora-bg-elevated border border-aurora-border-active/60 rounded-lg p-4 shadow-aurora-md space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-aurora-text-primary">Adults</div>
              <div className="text-xs text-aurora-text-muted">Age 12+</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease adults"
                onClick={() => onChange(Math.max(1, adults - 1), childrenCount)}
                className="h-9 w-9 rounded-sm bg-aurora-bg-card border border-aurora-border-default flex items-center justify-center"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-6 text-center tabular-nums text-sm font-bold">{adults}</span>
              <button
                type="button"
                aria-label="Increase adults"
                onClick={() => onChange(Math.min(12, adults + 1), childrenCount)}
                className="h-9 w-9 rounded-sm bg-aurora-bg-card border border-aurora-border-default flex items-center justify-center"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-aurora-text-primary">Children</div>
              <div className="text-xs text-aurora-text-muted">Age 2–11</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease children"
                onClick={() => onChange(adults, Math.max(0, childrenCount - 1))}
                className="h-9 w-9 rounded-sm bg-aurora-bg-card border border-aurora-border-default flex items-center justify-center"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-6 text-center tabular-nums text-sm font-bold">{childrenCount}</span>
              <button
                type="button"
                aria-label="Increase children"
                onClick={() => onChange(adults, Math.min(8, childrenCount + 1))}
                className="h-9 w-9 rounded-sm bg-aurora-bg-card border border-aurora-border-default flex items-center justify-center"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-full py-2 text-xs font-medium rounded-sm bg-aurora-primary text-aurora-text-primary"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}

export function SelectDropdown({
  label,
  value,
  onChange,
  options,
}: {
  label?: string;
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && <label className="text-xs font-medium text-aurora-text-secondary">{label}</label>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-h-[44px] bg-aurora-bg-input text-aurora-text-primary border border-aurora-border-default focus:border-aurora-border-active rounded-md px-3.5 text-sm outline-none"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-aurora-bg-secondary">
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function RangeSlider({
  label,
  value,
  min,
  max,
  step = 100,
  valueLabel,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  valueLabel: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2 w-full">
      <div className="flex items-center justify-between text-xs">
        <span className="text-aurora-text-secondary font-medium">{label}</span>
        <span className="text-aurora-accent-cyan font-bold tabular-nums">{valueLabel}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#35D5F2] cursor-pointer h-2 rounded-lg bg-aurora-bg-input"
      />
    </div>
  );
}
