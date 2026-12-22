import { useRef } from 'react'
import { APP_NAME } from '../appInfo.js'
import useDrawerDrag from '../hooks/useDrawerDrag.js'
import useMediaQuery from '../hooks/useMediaQuery.js'
import { drawerCssHeight } from '../utils/drawer.js'
import {
  exportSummary,
  mediaSummary,
  revealSummary,
  soundtrackSummary,
  tileSummary,
} from '../utils/panelSummary.js'
import ExportControls from './ExportControls.jsx'
import PanelSection from './PanelSection.jsx'
import RevealControls from './RevealControls.jsx'
import RevealOrderList from './RevealOrderList.jsx'
import SoundtrackControls from './SoundtrackControls.jsx'
import TileStyleControls from './TileStyleControls.jsx'
import UploadButton from './UploadButton.jsx'

// Matches the phone layout in App.css.
const PHONE_QUERY = '(max-width: 640px)'
const DRAWER_LABELS = { closed: 'closed', half: 'half open', expanded: 'fully open' }

function ControlPanel({
  drawer,
  onDrawerChange,
  openSections,
  onToggleSection,
  items,
  onReorder,
  selectedItem,
  onStyleChange,
  onStyleReset,
  background,
  reveal,
  sync,
  syncEnabled,
  visibleCount,
  onToggleSync,
  soundtrack,
  onLoadSoundtrack,
  onRemoveSoundtrack,
  mediaAccept,
  onAddMedia,
  onSetBackground,
  onRandomizeLayout,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onEnterPresentation,
  exporting,
  onClearAll,
}) {
  const panelRef = useRef(null)
  const isPhone = useMediaQuery(PHONE_QUERY)
  const { isDragging, gripProps } = useDrawerDrag(panelRef, {
    enabled: isPhone,
    state: drawer,
    onChange: onDrawerChange,
  })
  const itemCount = items.length
  const hasSoundtrack = soundtrack.track !== null || soundtrack.pendingName !== null
  const isEmpty = itemCount === 0 && !background && !hasSoundtrack
  const section = (id) => ({ id, isOpen: openSections[id], onToggle: onToggleSection })

  return (
    <aside
      ref={panelRef}
      className={`control-panel${isDragging ? ' control-panel--dragging' : ''}`}
      style={{ '--drawer-height': drawerCssHeight(drawer) }}
      aria-label="Collage controls"
    >
      <div className="control-panel__header">
        <h1 className="control-panel__title">{APP_NAME}</h1>
        {isPhone && (
          <button
            type="button"
            className="control-panel__grip"
            aria-label={`Controls drawer, ${DRAWER_LABELS[drawer]}`}
            aria-expanded={drawer !== 'closed'}
            aria-controls="control-panel-body"
            {...gripProps}
          />
        )}
      </div>

      <div
        id="control-panel-body"
        className="control-panel__body"
        inert={isPhone && drawer === 'closed' && !isDragging}
      >
        <div className="control-panel__row">
          <button
            type="button"
            className="control-panel__button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl/⌘ Z)"
          >
            Undo
          </button>
          <button
            type="button"
            className="control-panel__button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl/⌘ Shift Z)"
          >
            Redo
          </button>
        </div>

        <PanelSection
          {...section('media')}
          title="Media"
          summary={mediaSummary(itemCount, background !== null)}
        >
          <div className="upload-row">
            <UploadButton accept={mediaAccept} multiple onFiles={onAddMedia}>
              Add media
            </UploadButton>
            <span className="upload-row__status">
              {itemCount === 0 ? 'Videos & images' : `${itemCount} added`}
            </span>
          </div>
          <div className="upload-row">
            <UploadButton accept="image/*" onFiles={([file]) => onSetBackground(file)}>
              Set background
            </UploadButton>
            <span className="upload-row__status" title={background?.name}>
              {background?.name ?? 'Default sky'}
            </span>
          </div>
          <button
            type="button"
            className="control-panel__button"
            onClick={onRandomizeLayout}
            disabled={itemCount === 0}
          >
            Randomize layout
          </button>
          <button
            type="button"
            className="control-panel__button control-panel__button--danger"
            onClick={onClearAll}
            disabled={isEmpty}
          >
            Clear all media
          </button>
        </PanelSection>

        <PanelSection
          {...section('tile')}
          title="Selected tile"
          summary={tileSummary(selectedItem)}
        >
          <TileStyleControls
            item={selectedItem}
            onChange={(patch) => onStyleChange(selectedItem.id, patch)}
            onReset={() => onStyleReset(selectedItem.id)}
          />
        </PanelSection>

        <PanelSection
          {...section('soundtrack')}
          title="Soundtrack"
          summary={soundtrackSummary(soundtrack)}
        >
          <SoundtrackControls
            soundtrack={soundtrack}
            onLoad={onLoadSoundtrack}
            onRemove={onRemoveSoundtrack}
            onPlay={sync.start}
            onPause={sync.pause}
            onSeek={sync.seek}
          />
        </PanelSection>

        <PanelSection
          {...section('reveal')}
          title="Reveal"
          summary={revealSummary({ ...reveal, synced: sync.isActive })}
        >
          <RevealControls
            reveal={reveal}
            sync={sync}
            syncEnabled={syncEnabled}
            visibleCount={visibleCount}
            onToggleSync={onToggleSync}
          />
          <RevealOrderList items={items} onMove={onReorder} />
        </PanelSection>

        <PanelSection
          {...section('export')}
          title="Export"
          keepSummary
          summary={exportSummary({
            settings: {
              format: exporting.exportFormat,
              quality: exporting.exportQuality,
              frame: exporting.exportFrame,
              length: exporting.exportLength,
            },
            isExporting: exporting.isExporting,
            progress: exporting.exportProgress,
            error: exporting.exportError,
            wasCancelled: exporting.exportCancelled,
          })}
        >
          <ExportControls
            itemCount={itemCount}
            visibleCount={visibleCount}
            reveal={reveal}
            sync={sync}
            {...exporting}
          />
        </PanelSection>

        <button
          type="button"
          className="control-panel__button control-panel__button--accent"
          onClick={onEnterPresentation}
        >
          Enter presentation mode
        </button>

        <p className="control-panel__status control-panel__shortcut-hint">
          Press <kbd>?</kbd> for keyboard shortcuts
        </p>
      </div>
    </aside>
  )
}

export default ControlPanel
