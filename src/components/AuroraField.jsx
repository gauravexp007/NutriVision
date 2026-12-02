/**
 * The soft, slowly moving colour wash that sits behind the page.
 *
 * Five pale radial gradients drift on their own timings so the movement never
 * lines up, which reads as a continuous flow rather than a loop. Nothing here
 * is interactive or announced: the layer is decorative, sits under the content
 * and is hidden from assistive technology.
 *
 * `fixed` keeps the wash still while the page scrolls, so it behaves like a
 * backdrop in the room rather than part of the document.
 */
export default function AuroraField({ fixed = false }) {
  return (
    <div aria-hidden="true" className={fixed ? 'aurora aurora--fixed' : 'aurora'}>
      <span className="aurora-blob aurora-blob--sage" />
      <span className="aurora-blob aurora-blob--lime" />
      <span className="aurora-blob aurora-blob--blush" />
      <span className="aurora-blob aurora-blob--sand" />
      <span className="aurora-blob aurora-blob--aqua" />
    </div>
  )
}
