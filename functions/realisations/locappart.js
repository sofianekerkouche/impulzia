// Fiche retirée jusqu'à la livraison du projet : réponse 410 avec la page d'erreur du site.
// Sources et procédure de remise en ligne : README.md, « Fiches retirées temporairement ».
export async function onRequest({ next }) {
  const page = await next(); // aucun fichier à cette adresse : contenu de 404.html
  return new Response(page.body, { status: 410, headers: page.headers });
}
