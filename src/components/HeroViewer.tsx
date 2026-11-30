// The live viewer of the home page. Its own chunk: the home page's text renders before pdf.js has loaded.
import { PdfViewer } from '@inkvero/pdf-viewer';
import '@inkvero/pdf-viewer/style.css';
import { ASSETS } from '../lib/assets';
import { sampleUrl } from '../lib/samples';

export default function HeroViewer() {
  return (
    <PdfViewer
      className="pg-brand"
      file={sampleUrl('welcome')}
      assets={ASSETS}
      sidebar={false}
      toolbar={['sidebar', 'pages', 'zoom', 'search']}
    />
  );
}
