import { useRef, useState } from 'preact/hooks';
import { assetUrl, assetsVersion } from '../../render/assets';
import { book, profile, selectedElements, update } from '../../store/state';
import { assetUsage, placeImage, uploadImages } from '../actions';
import { Icon } from '../controls';

export function ImagesPanel() {
  const b = book.value;
  const p = profile.value;
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  assetsVersion.value;
  if (!b || !p) return null;
  const assets = Object.values(b.assets).reverse();
  const usage = assetUsage(b);
  const frame = selectedElements.value.length === 1 && selectedElements.value[0].type === 'image';
  const dpi = p.output.minDpi;
  return (
    <div
      class={`panel-body images-panel${over ? ' drop' : ''}`}
      onDragOver={(e) => {
        if (e.dataTransfer?.types.includes('Files')) {
          e.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (e.dataTransfer?.files.length) uploadImages(e.dataTransfer.files);
      }}
    >
      <div class="panel-actions">
        <button type="button" class="primary" onClick={() => input.current?.click()}>
          <Icon name="plus" /> Add images
        </button>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          onChange={(e) => {
            const f = (e.currentTarget as HTMLInputElement).files;
            if (f?.length) uploadImages(f);
            (e.currentTarget as HTMLInputElement).value = '';
          }}
        />
      </div>
      <p class="hint pad">
        {frame ? 'Click an image to put it in the selected frame.' : 'Click an image to place it, or drag it onto a page or frame.'} For print, images need {dpi} dpi: a full-bleed page needs{' '}
        {Math.ceil(((p.trim.w + 2 * p.bleed) / 25.4) * dpi)} × {Math.ceil(((p.trim.h + 2 * p.bleed) / 25.4) * dpi)} px.
      </p>
      {assets.length === 0 && <div class="empty-drop">Drop images here</div>}
      <div class="asset-grid">
        {assets.map((a) => {
          const maxW = Math.round((a.w / dpi) * 25.4);
          const maxH = Math.round((a.h / dpi) * 25.4);
          const fullPage = maxW >= p.trim.w + 2 * p.bleed && maxH >= p.trim.h + 2 * p.bleed;
          return (
            <div
              class="asset"
              draggable
              onDragStart={(e) => {
                e.dataTransfer!.setData('application/x-asset', a.id);
                e.dataTransfer!.effectAllowed = 'copy';
              }}
              onClick={() => placeImage(a.id)}
              title={`${a.name}\n${a.w} × ${a.h} px\nPrints up to ${maxW} × ${maxH} mm at ${dpi} dpi`}
            >
              <div class="asset-img">
                <img src={assetUrl(a.id, 'preview')} alt="" loading="lazy" draggable={false} />
                {usage[a.id] ? <span class="used">{usage[a.id]}×</span> : null}
              </div>
              <div class="asset-meta">
                <b>{a.name}</b>
                <span class={fullPage ? 'ok' : ''}>
                  up to {maxW} × {maxH} mm
                </span>
              </div>
              {!usage[a.id] && (
                <button
                  type="button"
                  class="asset-del"
                  title="Remove from this book"
                  onClick={(e) => {
                    e.stopPropagation();
                    update((d) => void delete d.assets[a.id]);
                  }}
                >
                  ×
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
