// Shown when saved data couldn't be loaded. Carrying on as if nothing was saved
// could overwrite it, so the only way forward is to try again.
export default function LoadError({ what, onRetry }) {
  return (
    <div className="error-msg" role="alert">
      <p>Couldn't load {what}. Nothing is lost. Check your connection, then try again.</p>
      <button type="button" className="btn btn-ghost" onClick={onRetry}>Try again</button>
    </div>
  );
}
