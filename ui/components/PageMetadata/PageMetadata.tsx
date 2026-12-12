import { useEffect } from 'react';

export const PageMetadata = () => {
  useEffect(() => {
    const updateFavicon = (isDark: boolean) => {
      const manifestLinks = document.querySelectorAll('link[rel="manifest"]');
      const faviconLinks = document.querySelectorAll('link[rel="icon"]');
      const links = [...Array.from(manifestLinks), ...Array.from(faviconLinks)];
      links.forEach((link) => link.remove());

      const directory = `/favicon-${isDark ? 'white' : 'black'}`;

      // provides metadata used when your web app is installed on a user's mobile device or desktop.
      // See https://developers.google.com/web/fundamentals/web-app-manifest/
      const manifest = document.createElement('link');
      manifest.rel = 'manifest';
      manifest.href = `${directory}/site.webmanifest`;

      const favicon = document.createElement('link');
      favicon.rel = 'icon';
      favicon.href = `${directory}/favicon.ico`;

      document.head.appendChild(manifest);
      document.head.appendChild(favicon);
    };

    const matcher = window.matchMedia('(prefers-color-scheme: dark)');

    const onUpdate = (event: MediaQueryList | MediaQueryListEvent) => {
      updateFavicon(event.matches);
    };

    updateFavicon(matcher.matches);
    matcher.addEventListener('change', onUpdate);

    return () => {
      matcher.removeEventListener('change', onUpdate);
    };
  }, []);

  return null;
};
