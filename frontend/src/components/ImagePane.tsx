type ImagePaneProps = {
  title: string;
  detail: string;
  imageUrl: string | null;
  imageAlt: string;
  emptyText: string;
  ariaLabel?: string;
};

export function ImagePane({ title, detail, imageUrl, imageAlt, emptyText, ariaLabel }: ImagePaneProps) {
  return (
    <section className="comparison-panel" aria-label={ariaLabel ?? title}>
      <div className="comparison-heading">
        <h2>{title}</h2>
        <span>{detail}</span>
      </div>
      <div className="preview-shell">
        {imageUrl ? <img alt={imageAlt} className="preview-image" src={imageUrl} /> : <p>{emptyText}</p>}
      </div>
    </section>
  );
}
