import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CognisecHero } from './components/cognisec-hero';
import { AndroidAppPage } from './components/android-app-page';
import { NpmSdkPage } from './components/npm-sdk-page';
import { LandingContent } from './components/landing-content';
import './landing.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true,
    },
  },
});

function App() {
  const basePath = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  const pathname = window.location.pathname;
  const relativePath = pathname.startsWith(basePath)
    ? pathname.slice(basePath.length)
    : pathname.replace(/^\/+/, '');
  const currentPath = `/${relativePath.replace(/\/+$/, '')}` || '/';
  if (currentPath === '/android-app') {
    window.location.replace(`${basePath}android${window.location.search}${window.location.hash}`);
    return null;
  }
  const isAndroidAppPage = currentPath === '/android';
  const isNpmSdkPage = currentPath === '/npm';

  return (
    <QueryClientProvider client={queryClient}>
      {isAndroidAppPage ? (
        <AndroidAppPage />
      ) : isNpmSdkPage ? (
        <NpmSdkPage />
      ) : (
        <div className="site-shell">
          <CognisecHero />
          <LandingContent />
        </div>
      )}
    </QueryClientProvider>
  );
}

export default App;
