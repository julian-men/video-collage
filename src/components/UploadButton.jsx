/**
 * A gel button around a real file input. The input is only hidden visually, so
 * it keeps its label, keyboard focus, and Space/Enter behavior. Files can also
 * be dropped on it, as on a native file input.
 */
function UploadButton({ accept, multiple = false, onFiles, children }) {
  function handleChange(event) {
    const files = Array.from(event.target.files)
    // Reset so selecting the same file again still fires a change event.
    event.target.value = ''
    if (files.length > 0) onFiles(files)
  }

  function handleDrop(event) {
    event.preventDefault()
    const files = Array.from(event.dataTransfer.files)
    if (files.length > 0) onFiles(multiple ? files : files.slice(0, 1))
  }

  return (
    <label
      className="control-panel__button upload-button"
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
    >
      <input
        type="file"
        className="visually-hidden"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
      />
      <span aria-hidden="true" className="upload-button__plus">
        +
      </span>
      {children}
    </label>
  )
}

export default UploadButton
