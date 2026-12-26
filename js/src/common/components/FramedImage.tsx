import Component, { ComponentAttrs } from 'flarum/common/Component';
import { clampFocus, clampZoom } from '../util';

export interface FramedImageAttrs extends ComponentAttrs {
  url: string;
  x: number;
  y: number;
  zoom: number;
  alt?: string;
  lazy?: boolean;
  onready?: (width: number, height: number) => void;
  onfail?: () => void;
}

export default class FramedImage extends Component<FramedImageAttrs> {
  view() {
    const { url, alt, lazy, onfail } = this.attrs;
    const zoom = clampZoom(this.attrs.zoom);

    return [
      zoom < 1 && <img className="CoverStudio-frame-blur" src={url} alt="" aria-hidden="true" draggable="false" />,
      <img
        className="CoverStudio-frame-image"
        src={url}
        alt={alt || ''}
        draggable="false"
        decoding="async"
        loading={lazy ? 'lazy' : undefined}
        style={{
          '--cs-fx': String(clampFocus(this.attrs.x) / 100),
          '--cs-fy': String(clampFocus(this.attrs.y) / 100),
          '--cs-zoom': String(zoom),
        }}
        onload={(e: Event) => {
          const img = e.target as HTMLImageElement;

          if (!img.naturalWidth || !img.naturalHeight) return;

          img.style.setProperty('--cs-ratio', String(img.naturalWidth / img.naturalHeight));
          this.attrs.onready?.(img.naturalWidth, img.naturalHeight);
        }}
        onerror={onfail ? () => onfail() : undefined}
      />,
    ];
  }
}
