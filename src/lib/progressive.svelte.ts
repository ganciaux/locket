/**
 * Rendu progressif d'une longue liste. Construire des centaines de lignes d'un coup fige la page (≈ 1,6 s pour
 * 1 500 fiches sur un processeur ralenti ×4) : aucun loader ne s'afficherait pendant ce temps. Après un changement
 * (`resetOn` : filtres, options d'affichage), les premières lignes tout de suite, la suite par tranches à chaque
 * image, la page reste réactive. Au premier affichage, tout d'un coup : le retour d'une fiche retrouve sa position de
 * défilement. Une mise à jour des données seules (autre appareil, note) ne recommence pas : la page ne saute pas.
 */
const FIRST = 60;
const STEP = 120;

export function progressive<T>(items: () => T[], resetOn: () => unknown) {
	let mounted = false;
	let resets = 0;
	// Change à chaque recommencement : la page remplace toute la liste d'un bloc (`{#key}`), plus rapide que de
	// comparer puis retirer une à une des centaines de lignes.
	const generation = $derived.by(() => {
		resetOn();
		return resets++;
	});
	// Réévalué à chaque changement de `resetOn` ; agrandi ensuite par tranches (dérivé réassignable).
	let limit = $derived.by(() => {
		resetOn();
		if (!mounted) {
			mounted = true;
			return Infinity;
		}
		return FIRST;
	});
	const shown = $derived(limit >= items().length ? items() : items().slice(0, limit));

	$effect(() => {
		if (limit >= items().length) return;
		const frame = requestAnimationFrame(() => (limit += STEP));
		return () => cancelAnimationFrame(frame);
	});

	return {
		get generation(): number {
			return generation;
		},
		/** Les éléments à afficher pour l'instant. */
		get items(): T[] {
			return shown;
		},
		/** Il en reste à afficher : un loader en bas de la liste le signale. */
		get pending(): boolean {
			return limit < items().length;
		}
	};
}
