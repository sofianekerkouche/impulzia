// Fiche retirée jusqu'à la livraison du projet : réponse 410 avec la page d'erreur du site.
// Ne pas utiliser next() : Cloudflare Pages conserve plusieurs jours une copie des fichiers
// retirés et renverrait encore l'ancienne fiche.
// Sources et procédure de remise en ligne : README.md, « Fiches retirées temporairement ».
export async function onRequest({ request, env }) {
  const page = await env.ASSETS.fetch(new URL('/404', request.url));
  return new Response(page.body, {
    status: 410,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
    },
  });
}
