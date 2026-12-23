/** The router runs a script once per visit. Cloudflare's own, which bring back the email addresses it hides from robots and check for robots, have to run on every page. */
export function setupEdge() {
  document.addEventListener('astro:before-swap', ({ newDocument }) => {
    for (const script of newDocument.querySelectorAll('script')) {
      if ((script.getAttribute('src') ?? script.text).includes('/cdn-cgi/')) script.setAttribute('data-astro-rerun', '');
    }
  });
}
