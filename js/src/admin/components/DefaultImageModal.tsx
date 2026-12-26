import app from 'flarum/admin/app';
import Button from 'flarum/common/components/Button';
import LoadingIndicator from 'flarum/common/components/LoadingIndicator';
import type { IInternalModalAttrs } from 'flarum/common/components/Modal';
import type Mithril from 'mithril';

import ImageEditorModal, { EditorPosition, tr } from '../../common/components/ImageEditorModal';
import coverFrames from '../../common/coverFrames';
import { IMAGE_TYPES, ZOOM_MAX, formatBytes } from '../../common/util';

export interface DefaultImageModalAttrs extends IInternalModalAttrs {
  kind: 'cover' | 'avatar';
}

interface SharedFile {
  id: string;
  url: string;
  name: string;
}

const PAGE = 50;
const MAX_EMPTY_PAGES = 5;

const t = (key: string) => app.translator.trans(`tryhackx-cover-studio.admin.default.${key}`);

export default class DefaultImageModal extends ImageEditorModal<DefaultImageModalAttrs> {
  picking = false;
  shared: SharedFile[] = [];
  sharedOffset = 0;
  sharedMore = true;
  sharedLoading = false;
  sharedError = false;

  className() {
    return `CoverStudio-Modal ${this.attrs.kind === 'avatar' ? 'Modal--small' : 'Modal--large'}`;
  }

  title() {
    return t(`${this.attrs.kind}_title`);
  }

  protected setting(name: string): string {
    return app.data.settings[`tryhackx-cover-studio.${name}`];
  }

  protected endpoint() {
    return `/cover-studio/default/${this.attrs.kind}`;
  }

  protected fieldName() {
    return 'image';
  }

  protected imageUrl() {
    return this.setting(`default_${this.attrs.kind}_url`) || '';
  }

  protected storedPosition(): EditorPosition {
    const stored = (name: string, fallback: number) => Number(this.setting(`default_${this.attrs.kind}_${name}`) ?? fallback);

    return { focusX: stored('focus_x', 50), focusY: stored('focus_y', 50), zoom: stored('zoom', 1) };
  }

  protected applyResponse(response: unknown) {
    Object.assign(app.data.settings, (response as { settings?: Record<string, string> }).settings);
    this.picking = false;
  }

  protected frames() {
    return this.attrs.kind === 'avatar' ? null : coverFrames(Number(this.setting('cover_height')), Number(this.setting('cover_height_mobile')));
  }

  protected onImageReady(width: number, height: number) {
    if (this.attrs.kind === 'avatar') this.maxZoom = Math.max(1, Math.min(ZOOM_MAX, Math.min(width, height) / 100));
  }

  protected emptyText() {
    return t(`${this.attrs.kind}_empty`);
  }

  protected hint() {
    return tr('size_hint', { max: formatBytes(Number(this.setting('max_size') || 2048) * 1024) });
  }

  protected actionItems() {
    const items = super.actionItems();

    items.add(
      'media',
      <Button className="Button" icon="fas fa-photo-video" disabled={this.loading} onclick={this.openPicker.bind(this)}>
        {t('media_button')}
      </Button>,
      50
    );

    if (this.imageUrl()) items.add('remove', this.removeButton(() => this.remove(t('remove_confirm'))), 10);

    return items;
  }

  content(): Mithril.Children {
    return this.picking ? this.picker() : super.content();
  }

  protected picker(): Mithril.Children {
    return (
      <div className="Modal-body CoverStudio-Editor CoverStudio-SharedPicker">
        <div className="CoverStudio-SharedPicker-head">
          <Button className="Button Button--link" icon="fas fa-arrow-left" disabled={this.loading} onclick={() => (this.picking = false)}>
            {t('picker_back')}
          </Button>
        </div>
        {!!this.shared.length && (
          <div className="CoverStudio-SharedPicker-grid">
            {this.shared.map((file) => (
              <button
                type="button"
                key={file.id}
                className="CoverStudio-SharedPicker-item"
                title={file.name}
                disabled={this.loading}
                onclick={() => this.useFile(file.id)}
              >
                <img src={file.url} alt={file.name} loading="lazy" />
              </button>
            ))}
          </div>
        )}
        <div className="CoverStudio-SharedPicker-state">{this.pickerState()}</div>
      </div>
    );
  }

  protected pickerState(): Mithril.Children {
    if (this.sharedLoading) return <LoadingIndicator />;
    if (this.sharedError) return tr('generic_error');
    if (this.sharedMore)
      return (
        <Button className="Button" onclick={() => this.loadShared()}>
          {t('picker_more')}
        </Button>
      );

    return this.shared.length ? null : t('picker_empty');
  }

  protected openPicker() {
    if (this.loading) return;

    this.picking = true;

    if (!this.shared.length && this.sharedMore && !this.sharedLoading) this.loadShared();
  }

  protected loadShared(emptyPages = 0): void {
    this.sharedLoading = true;
    this.sharedError = false;

    app
      .request<any>({
        method: 'GET',
        url: `${app.forum.attribute('apiUrl')}/fof/upload/shared-files`,
        params: { page: { limit: PAGE, offset: this.sharedOffset } },
        errorHandler: () => {},
      })
      .then((response) => {
        const images = (response.data as any[])
          .filter((file) => IMAGE_TYPES.includes(file.attributes.type) && file.attributes.url && !file.attributes.isPrivateShared)
          .map((file) => ({ id: String(file.id), url: String(file.attributes.url), name: String(file.attributes.baseName || '') }));

        this.shared.push(...images);
        this.sharedOffset += PAGE;
        this.sharedMore = !!response.links?.next;
        this.sharedLoading = false;

        if (!images.length && this.sharedMore && emptyPages < MAX_EMPTY_PAGES) this.loadShared(emptyPages + 1);

        m.redraw();
      })
      .catch(() => {
        this.sharedLoading = false;
        this.sharedError = true;
        m.redraw();
      });
  }
}
