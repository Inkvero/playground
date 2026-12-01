import { Link } from '../lib/router';

export function NotFound() {
  return (
    <section className="container-page grid min-h-[60vh] place-items-center py-24 text-center">
      <div className="max-w-lg">
        <p className="eyebrow">404</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-ink sm:text-5xl">This page does not exist</h1>
        <p className="mt-4 text-lg text-muted">The link may be old, or the address mistyped. These are good places to continue:</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn btn-primary">Home</Link>
          <Link to="/showroom" className="btn btn-secondary">Showroom</Link>
          <Link to="/editor" className="btn btn-secondary">Editor</Link>
          <Link to="/renderer" className="btn btn-secondary">Renderer</Link>
        </div>
      </div>
    </section>
  );
}
