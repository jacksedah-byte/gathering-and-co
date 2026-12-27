"use client";

/** Save a page-builder section to the library, and insert saved sections into any page. */
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { CmsPageBlock } from "../cms-content";
import { useAction, useUi } from "./cms-ui";

export function SaveSectionButton({ block }: { block: CmsPageBlock }) {
  const save = useMutation(api.workbench.saveSection);
  const { run } = useAction();
  return <button type="button" aria-label="Save section to the library" title="Save to the section library" onClick={() => {
    const name = window.prompt("Name this section for the library", block.title || block.eyebrow || block.type);
    if (name === null) return;
    const { id: _id, ...rest } = block;
    void _id;
    void run(() => save({ name, block: { ...rest, id: "library" } as never }), "Saved to the section library");
  }}>☆</button>;
}

export function SavedSectionsPicker({ onInsert }: { onInsert: (block: CmsPageBlock) => void }) {
  const rows = useQuery(api.workbench.listSavedSections, {});
  const remove = useMutation(api.workbench.deleteSavedSection);
  const { run } = useAction();
  const { confirm } = useUi();
  const [open, setOpen] = useState(false);
  if (!rows?.length) return null;
  return <div className="builder-saved">
    <button type="button" className="builder-saved-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>☆ Section library ({rows.length})</button>
    {open && <ul>{rows.map((r) => <li key={r._id}>
      <span><b>{r.name}</b><em>{r.block.type.replaceAll("-", " ")}</em></span>
      <button type="button" onClick={() => onInsert({ ...(structuredClone(r.block) as CmsPageBlock), id: crypto.randomUUID() })}>Insert</button>
      <button type="button" aria-label={`Delete ${r.name}`} onClick={async () => { if (await confirm({ title: `Delete “${r.name}” from the library?`, body: "Pages that already use it keep their copy.", confirmLabel: "Delete" })) void run(() => remove({ id: r._id }), "Removed from the library"); }}>×</button>
    </li>)}</ul>}
  </div>;
}
