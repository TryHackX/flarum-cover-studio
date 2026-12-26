import app from 'flarum/forum/app';
import Button from 'flarum/common/components/Button';
import type { IInternalModalAttrs } from 'flarum/common/components/Modal';
import type User from 'flarum/common/models/User';
import type Mithril from 'mithril';

import ImageEditorModal, { EditorPosition, tr } from '../../common/components/ImageEditorModal';
import coverFrames from '../../common/coverFrames';
import { formatBytes } from '../../common/util';
import { mediaPickerAvailable, openMediaPicker } from '../mediaPicker';

interface CoverEditorModalAttrs extends IInternalModalAttrs {
  user: User;
}

export default class CoverEditorModal extends ImageEditorModal<CoverEditorModalAttrs> {
  className() {
    return 'CoverStudio-Modal Modal--large';
  }

  title() {
    return app.translator.trans('tryhackx-cover-studio.forum.editor.title');
  }

  protected endpoint() {
    return `/users/${this.attrs.user.id()}/cover-studio`;
  }

  protected fieldName() {
    return 'cover';
  }

  protected imageUrl() {
    return this.attrs.user.coverThumbUrl() || this.attrs.user.coverUrl() || '';
  }

  protected storedPosition(): EditorPosition {
    const user = this.attrs.user;

    return { focusX: Number(user.coverFocusX() ?? 50), focusY: Number(user.coverFocusY() ?? 50), zoom: Number(user.coverZoom() ?? 1) };
  }

  protected applyResponse(response: unknown) {
    app.store.pushPayload(response as { data: object });
  }

  protected emptyText() {
    return app.translator.trans('tryhackx-cover-studio.forum.editor.empty_hint');
  }

  protected frames() {
    return coverFrames(
      Number(app.forum.attribute('tryhackx-cover-studio.cover_height')),
      Number(app.forum.attribute('tryhackx-cover-studio.cover_height_mobile'))
    );
  }

  protected hint() {
    return tr('size_hint', { max: formatBytes(Number(app.forum.attribute('tryhackx-cover-studio.max_size') || 2048) * 1024) });
  }

  protected actionItems() {
    const items = super.actionItems();
    const user = this.attrs.user;

    if (mediaPickerAvailable(user)) {
      items.add('media', this.mediaButton(() => openMediaPicker(user, this.useFile.bind(this))), 50);
    }

    if (user.coverUrl()) {
      items.add('remove', this.removeButton(() => this.remove(app.translator.trans('tryhackx-cover-studio.forum.editor.remove_confirm'))), 10);
    }

    return items;
  }

  protected mediaButton(onclick: () => void): Mithril.Children {
    return (
      <Button className="Button" icon="fas fa-photo-video" disabled={this.loading} onclick={onclick}>
        {app.translator.trans('tryhackx-cover-studio.forum.editor.media_button')}
      </Button>
    );
  }
}
