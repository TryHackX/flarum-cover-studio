import app from 'flarum/common/app';
import Modal, { IInternalModalAttrs } from 'flarum/common/components/Modal';
import Button from 'flarum/common/components/Button';
import LoadingIndicator from 'flarum/common/components/LoadingIndicator';
import ItemList from 'flarum/common/utils/ItemList';
import extractText from 'flarum/common/utils/extractText';
import type Mithril from 'mithril';

import FocusDragArea from './FocusDragArea';
import { IMAGE_TYPES, clampZoom, ZOOM_MAX, ZOOM_MIN } from '../util';
import type { CoverFrame } from '../coverFrames';

export interface EditorPosition {
  focusX: number;
  focusY: number;
  zoom: number;
}

export const tr = (key: string, params: Record<string, string> = {}) => app.translator.trans(`tryhackx-cover-studio.lib.editor.${key}`, params);

const CENTER: EditorPosition = { focusX: 50, focusY: 50, zoom: 1 };

let unsavedAlert: number | null = null;

export default abstract class ImageEditorModal<Attrs extends IInternalModalAttrs = IInternalModalAttrs> extends Modal<Attrs> {
  loading = false;
  position: EditorPosition = { ...CENTER };
  maxZoom = ZOOM_MAX;

  protected abstract endpoint(): string;
  protected abstract fieldName(): string;
  protected abstract imageUrl(): string;
  protected abstract storedPosition(): EditorPosition;
  protected abstract applyResponse(response: unknown): void;
  protected abstract emptyText(): Mithril.Children;

  protected frames(): CoverFrame[] | null {
    return null;
  }

  protected hint(): Mithril.Children {
    return null;
  }

  oninit(vnode: Mithril.Vnode<Attrs, this>) {
    super.oninit(vnode);

    app.alerts.dismiss(unsavedAlert);
    this.sync();
  }

  onremove(vnode: Mithril.VnodeDOM<Attrs, this>) {
    super.onremove(vnode);

    if (this.dirty && !this.loading && this.imageUrl()) this.offerSaving();
  }

  protected offerSaving() {
    const alert = app.alerts.show(
      {
        type: 'warning',
        controls: [
          <Button
            className="Button Button--link"
            onclick={() => {
              app.alerts.dismiss(alert);
              this.save();
            }}
          >
            {tr('save_position_button')}
          </Button>,
        ],
      },
      tr('unsaved')
    );

    unsavedAlert = alert;
  }

  protected sync() {
    this.position = this.storedPosition();
  }

  protected get dirty(): boolean {
    const stored = this.storedPosition();

    return (Object.keys(stored) as (keyof EditorPosition)[]).some((key) => stored[key].toFixed(2) !== this.position[key].toFixed(2));
  }

  content(): Mithril.Children {
    const url = this.imageUrl();

    return (
      <div className="Modal-body CoverStudio-Editor">
        {url ? [this.areas(url), this.zoomControl()] : this.empty()}
        <p className="CoverStudio-Editor-sizeHint helpText">{this.hint()}</p>
        <div className="CoverStudio-Editor-actions">{this.actionItems().toArray()}</div>
        {!!url && (
          <div className="CoverStudio-Editor-save">
            <Button className="Button Button--primary" icon="fas fa-check" loading={this.loading} disabled={!this.dirty} onclick={this.save.bind(this)}>
              {tr('save_position_button')}
            </Button>
          </div>
        )}
      </div>
    );
  }

  protected empty(): Mithril.Children {
    return <div className="CoverStudio-Editor-empty">{this.loading ? <LoadingIndicator /> : <p>{this.emptyText()}</p>}</div>;
  }

  protected areas(url: string): Mithril.Children {
    const frames = this.frames();

    return (
      <div className="CoverStudio-Editor-frames">
        {frames
          ? frames.map((frame) => (
              <figure className={`CoverStudio-Editor-frame CoverStudio-Editor-frame--${frame.name}`}>
                <figcaption>{tr(`${frame.name}_label`)}</figcaption>
                {this.area(url, { ratio: frame.ratio, label: extractText(tr(`${frame.name}_label`)) })}
              </figure>
            ))
          : this.area(url, { circle: true, label: '' })}
        <p className="CoverStudio-Editor-dragHint">{tr('drag_hint')}</p>
      </div>
    );
  }

  protected area(url: string, attrs: { ratio?: number; circle?: boolean; label: string }): Mithril.Children {
    return (
      <FocusDragArea
        url={url}
        focusX={this.position.focusX}
        focusY={this.position.focusY}
        zoom={this.position.zoom}
        disabled={this.loading}
        onchange={(focusX: number, focusY: number) => this.move({ focusX, focusY })}
        onzoom={(zoom: number) => this.move({ zoom })}
        onready={this.onImageReady.bind(this)}
        {...attrs}
      />
    );
  }

  protected onImageReady(_width: number, _height: number) {}

  protected move(change: Partial<EditorPosition>) {
    const next = { ...this.position, ...change };

    next.zoom = Math.min(clampZoom(next.zoom), this.maxZoom);
    this.position = next;
  }

  protected zoomControl(): Mithril.Children {
    const { focusX, focusY, zoom } = this.position;

    return (
      <div className="CoverStudio-Editor-zoom">
        <label htmlFor="CoverStudio-zoom">{tr('zoom_label')}</label>
        <input
          id="CoverStudio-zoom"
          type="range"
          min={ZOOM_MIN}
          max={this.maxZoom}
          step="0.01"
          list="CoverStudio-zoom-ticks"
          value={zoom}
          disabled={this.loading}
          oninput={(e: InputEvent) => this.move({ zoom: parseFloat((e.target as HTMLInputElement).value) })}
        />
        <datalist id="CoverStudio-zoom-ticks">
          <option value="1" />
        </datalist>
        <button
          type="button"
          className="Button Button--link CoverStudio-Editor-zoomValue"
          title={extractText(tr('zoom_reset'))}
          disabled={this.loading}
          onclick={() => this.move({ zoom: 1 })}
        >
          {zoom.toFixed(2)}×
        </button>
        <output className="CoverStudio-Editor-position" aria-live="polite">
          {Math.round(focusX)}% / {Math.round(focusY)}%
        </output>
      </div>
    );
  }

  protected actionItems(): ItemList<Mithril.Children> {
    const items = new ItemList<Mithril.Children>();

    items.add(
      'upload',
      <Button className="Button" icon="fas fa-upload" loading={this.loading} onclick={this.chooseFile.bind(this)}>
        {tr('upload_button')}
      </Button>,
      100
    );

    return items;
  }

  protected removeButton(onclick: () => void): Mithril.Children {
    return (
      <Button className="Button Button--danger" icon="fas fa-times" disabled={this.loading} onclick={onclick}>
        {tr('remove_button')}
      </Button>
    );
  }

  protected chooseFile() {
    if (this.loading) return;

    const input = document.createElement('input');

    input.type = 'file';
    input.accept = IMAGE_TYPES.join(',');
    input.addEventListener('change', () => input.files?.[0] && this.upload(input.files[0]));
    input.click();
  }

  protected upload(file: File) {
    const body = new FormData();

    body.append(this.fieldName(), file);
    Object.entries(CENTER).forEach(([key, value]) => body.append(key, String(value)));

    this.request('POST', body);
  }

  protected useFile(fileId: string) {
    this.request('POST', { fileId, ...CENTER });
  }

  protected save() {
    if (this.loading || !this.dirty) return;

    this.request('PATCH', { ...this.position });
  }

  protected remove(question: Mithril.Children) {
    if (this.loading || !confirm(extractText(question))) return;

    this.request('DELETE');
  }

  protected request(method: string, body?: unknown) {
    this.loading = true;
    this.alertAttrs = null;
    m.redraw();

    app
      .request<unknown>({
        method,
        url: `${app.forum.attribute('apiUrl')}${this.endpoint()}`,
        ...(this.element?.isConnected ? { errorHandler: () => {} } : {}),
        ...(body ? { body } : {}),
        ...(body instanceof FormData ? { serialize: (raw: FormData) => raw } : {}),
      })
      .then((response) => {
        if (response) this.applyResponse(response);

        this.sync();
        this.alertAttrs = { type: 'success', content: tr('saved') };
      })
      .catch((error) => {
        this.alertAttrs = { type: 'error', content: error?.response?.errors?.[0]?.detail || error?.alert?.content || tr('generic_error') };
      })
      .then(this.loaded.bind(this));
  }
}
