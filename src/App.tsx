import { lazy, Suspense, type ReactNode } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { useHead } from './lib/head';
import { useRouter } from './lib/useRouter';
import { routeMeta } from './routes/meta';
import { Home } from './routes/Home';
import { NotFound } from './routes/NotFound';

// Every route but the home page is its own chunk. The editor (pdf-lib, fonts, OCR, signing code) is only ever
// downloaded on /editor, and only one editor is mounted at a time: it unmounts when the route changes.
const Showroom = lazy(() => import('./routes/Showroom'));
const ViewerPage = lazy(() => import('./routes/ViewerPage'));
const EditorPage = lazy(() => import('./routes/EditorPage'));
const Features = lazy(() => import('./routes/Features'));
const Developers = lazy(() => import('./routes/Developers'));
const Renderer = lazy(() => import('./routes/Renderer'));

function Page({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main id="main" className="flex-1">
        <Suspense fallback={<div className="container-page min-h-[60vh] py-24" aria-busy="true" />}>{children}</Suspense>
      </main>
      <Footer />
    </div>
  );
}

/** Full-height pages (viewer, editor): a slim header and the component below it. */
function AppPage({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <Header slim />
      <main id="main" className="flex min-h-0 flex-1 flex-col">
        <Suspense fallback={<AppSkeleton label={label} />}>{children}</Suspense>
      </main>
    </div>
  );
}

export function AppSkeleton({ label }: { label: string }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col" aria-busy="true" aria-label={label}>
      <div className="h-12 border-b border-line bg-white" />
      <div className="grid flex-1 place-items-center bg-surface">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-soft border-t-brand motion-reduce:animate-none" />
          <p className="text-sm font-medium text-muted">{label}</p>
        </div>
      </div>
    </div>
  );
}

export function App() {
  const { location } = useRouter();
  const meta = routeMeta(location.pathname);
  useHead(meta);
  switch (meta.path) {
    case '/':
      return <Page><Home /></Page>;
    case '/showroom':
      return <Page><Showroom /></Page>;
    case '/features':
      return <Page><Features /></Page>;
    case '/developers':
      return <Page><Developers /></Page>;
    case '/renderer':
      return <Page><Renderer /></Page>;
    case '/viewer':
      return <AppPage label="Loading the viewer…"><ViewerPage /></AppPage>;
    case '/editor':
      return <AppPage label="Loading the editor…"><EditorPage /></AppPage>;
    default:
      return <Page><NotFound /></Page>;
  }
}
