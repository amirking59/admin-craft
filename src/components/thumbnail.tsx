import { cn } from "@/lib/utils";

/**
 * A product's picture, on a grey square that stands in until it has loaded; then it fades in (150ms), rather than
 * popping in a beat after the row around it. One that doesn't load leaves the square. Size and corners come from
 * `className`, e.g. `size-7 rounded-md`.
 */
export function Thumbnail({ src, className }: { src?: string; className?: string }) {
  return (
    <span className={cn("block shrink-0 overflow-hidden bg-muted", className)}>
      <img
        src={src}
        alt=""
        loading="lazy"
        onLoad={(event) => {
          event.currentTarget.dataset.loaded = "";
        }}
        className="block size-full object-cover opacity-0 transition-opacity duration-150 ease-out data-loaded:opacity-100"
      />
    </span>
  );
}
