/**
 * Rendert die formatierte ModDB-Beschreibung (D-049).
 *
 * Der Service liefert ein typisiertes AST (nur Whitelist-Tags, sichere Links,
 * https-Bilder). Diese Server-Komponente uebersetzt es in ruhige, lesbare
 * Typografie: Ueberschriften, Absaetze, Listen, Zitate, Code, Trennlinien,
 * Links und Bilder. Es wird kein Upstream-HTML injiziert.
 */
import type { DescriptionBlock, DescriptionInline } from "@/contracts/vintage-moddb";

type InlineContext = "body" | "heading" | "linked";

function InlineImage({ src, alt, width, height, context }: { src: string; alt: string; width?: number; height?: number; context: InlineContext }) {
  // ModDB-Beschreibungen enthalten oft 22x22-Icons (Discord, GitHub) mitten im
  // Text. Sie bleiben klein; echte Screenshots duerfen gross werden (D-049).
  const icon = width !== undefined && height !== undefined && width <= 96 && height <= 96;
  if (context === "heading" || icon || context === "linked") {
    return (
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        className={icon || context === "heading"
          ? "inline-block h-auto w-auto max-h-8 max-w-full align-middle"
          : "block h-auto max-h-[30rem] w-auto max-w-full rounded-lg border border-border bg-surface-raised object-contain"}
      />
    );
  }
  return (
    <a href={src} target="_blank" rel="noreferrer noopener" title="Bild in voller Größe öffnen" className="my-3 block w-fit">
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        className="block h-auto max-h-[30rem] w-auto max-w-full rounded-lg border border-border bg-surface-raised object-contain"
      />
    </a>
  );
}

function InlineNode({ node, context }: { node: DescriptionInline; context: InlineContext }) {
  switch (node.type) {
    case "text":
      return <>{node.text}</>;
    case "strong":
      return <strong className="font-semibold text-ink"><InlineNodes nodes={node.children} context={context} /></strong>;
    case "em":
      return <em><InlineNodes nodes={node.children} context={context} /></em>;
    case "code":
      return <code className="rounded bg-surface-raised px-1 py-0.5 font-mono text-[0.92em] text-ink">{node.text}</code>;
    case "link":
      return (
        <a href={node.href} target="_blank" rel="noreferrer noopener" className="font-medium text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">
          {/* Kein zweiter Link um Bilder, wenn das Original schon ein <a> ist. */}
          <InlineNodes nodes={node.children} context={context === "body" ? "linked" : context} />
        </a>
      );
    case "image":
      return <InlineImage src={node.src} alt={node.alt} width={node.width} height={node.height} context={context} />;
  }
}

function InlineNodes({ nodes, context }: { nodes: DescriptionInline[]; context: InlineContext }) {
  return <>{nodes.map((node, index) => <InlineNode key={index} node={node} context={context} />)}</>;
}

function Block({ block }: { block: DescriptionBlock }) {
  switch (block.type) {
    case "heading": {
      const Tag = block.level === 2 ? "h2" : "h3";
      return (
        <Tag className={block.level === 2
          ? "display-title mt-6 text-fluid-xl font-bold leading-[var(--lh-tight)] first:mt-0"
          : "mt-5 text-fluid-lg font-semibold leading-snug text-ink first:mt-0"}>
          <InlineNodes nodes={block.children} context="heading" />
        </Tag>
      );
    }
    case "paragraph":
      return (
        <p className="mt-3 whitespace-pre-line text-fluid-sm leading-relaxed text-ink-secondary first:mt-0">
          <InlineNodes nodes={block.children} context="body" />
        </p>
      );
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      return (
        <Tag className={`mt-3 space-y-1 pl-5 text-fluid-sm leading-relaxed text-ink-secondary marker:text-ink-muted ${block.ordered ? "list-decimal" : "list-disc"}`}>
          {block.items.map((item, index) => (
            <li key={index} className="whitespace-pre-line"><InlineNodes nodes={item} context="body" /></li>
          ))}
        </Tag>
      );
    }
    case "quote":
      return (
        <blockquote className="mt-4 border-l-2 border-accent/40 pl-4 text-fluid-sm italic leading-relaxed text-ink-muted">
          <InlineNodes nodes={block.children} context="body" />
        </blockquote>
      );
    case "code":
      return (
        <pre className="mt-3 overflow-x-auto rounded-lg border border-border bg-surface-raised p-3 text-fluid-xs leading-relaxed">
          <code className="whitespace-pre font-mono">{block.text}</code>
        </pre>
      );
    case "divider":
      return <hr className="my-5 border-border" />;
  }
}

export function ModDescription({ blocks }: { blocks: DescriptionBlock[] }) {
  if (blocks.length === 0) {
    return <p className="text-fluid-sm text-ink-muted">Keine Beschreibung in der ModDB-API enthalten.</p>;
  }
  return (
    <div className="max-w-prose">
      {blocks.map((block, index) => <Block key={index} block={block} />)}
    </div>
  );
}
