import React from "react";

export function Badge({ value }: { value: string }) {
  return (
    <span className={"pill " + value.toLowerCase().replaceAll(" ", "-")}>
      {value}
    </span>
  );
}
export function Hero({
  tag,
  title,
  desc,
  children,
}: {
  tag: string;
  title: string;
  desc: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="hero">
      <div>
        <div className="eyebrow">{tag}</div>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {children}
    </div>
  );
}
export function Filter({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{label}</option>
      {items.map((item) => (
        <option key={item}>{item}</option>
      ))}
    </select>
  );
}
