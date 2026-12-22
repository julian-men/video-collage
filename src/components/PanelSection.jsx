/** A collapsible glass card. The summary shows while closed, or always if asked. */
function PanelSection({ id, title, summary, keepSummary = false, isOpen, onToggle, children }) {
  const bodyId = `panel-${id}`
  return (
    <section className={`panel-section${isOpen ? ' panel-section--open' : ''}`}>
      <h2 className="panel-section__heading">
        <button
          type="button"
          className="panel-section__toggle"
          aria-expanded={isOpen}
          aria-controls={bodyId}
          onClick={() => onToggle(id)}
        >
          <span className="panel-section__title">{title}</span>
          {(!isOpen || keepSummary) && (
            <span className="panel-section__summary" title={summary}>
              {summary}
            </span>
          )}
        </button>
      </h2>
      <div id={bodyId} className="panel-section__body" hidden={!isOpen}>
        {isOpen && children}
      </div>
    </section>
  )
}

export default PanelSection
