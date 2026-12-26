import app from 'flarum/admin/app';
import Component, { ComponentAttrs } from 'flarum/common/Component';
import Button from 'flarum/common/components/Button';
import Icon from 'flarum/common/components/Icon';

import DefaultImageModal from './DefaultImageModal';
import FramedImage from '../../common/components/FramedImage';

const t = (key: string) => app.translator.trans(`tryhackx-cover-studio.admin.${key}`);

export interface DefaultImageSettingAttrs extends ComponentAttrs {
  kind: 'cover' | 'avatar';
}

export default class DefaultImageSetting extends Component<DefaultImageSettingAttrs> {
  view() {
    const kind = this.attrs.kind;
    const setting = (name: string) => app.data.settings[`tryhackx-cover-studio.default_${kind}_${name}`];
    const url = setting('url') || '';

    return (
      <div className="Form-group CoverStudio-defaultSetting">
        <label>{t(`default_${kind}_label`)}</label>
        <div className="helpText">{t(`default_${kind}_help`)}</div>
        <div className="CoverStudio-defaultSetting-row">
          <div className={`CoverStudio-frame CoverStudio-defaultSetting-preview CoverStudio-defaultSetting-preview--${kind}`}>
            {url ? (
              <FramedImage url={url} x={Number(setting('focus_x') ?? 50)} y={Number(setting('focus_y') ?? 50)} zoom={Number(setting('zoom') ?? 1)} />
            ) : (
              <Icon name={kind === 'avatar' ? 'fas fa-user' : 'fas fa-image'} />
            )}
          </div>
          <div className="CoverStudio-defaultSetting-actions">
            <Button className="Button" icon={url ? 'fas fa-pen' : 'fas fa-image'} onclick={() => app.modal.show(DefaultImageModal, { kind })}>
              {t(`default.${url ? 'change_button' : 'set_button'}`)}
            </Button>
            {!url && <span className="CoverStudio-defaultSetting-status">{t('default.not_set')}</span>}
          </div>
        </div>
      </div>
    );
  }
}
