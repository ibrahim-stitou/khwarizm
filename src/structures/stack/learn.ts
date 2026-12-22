import type { Guide } from "@/engine/types";

export const guide: Guide = {
  useWhen: [
    { en: "Undo, Back, history: the last thing done is the first thing undone.", fr: "Annuler, Retour, historique : la dernière action est la première annulée." },
    { en: "Nesting and matching: brackets, HTML tags, function calls.", fr: "Imbrication et correspondance : parenthèses, balises HTML, appels de fonctions." },
    { en: "Exploring deep first and backtracking (DFS, mazes) without recursion.", fr: "Explorer en profondeur puis revenir en arrière (DFS, labyrinthes) sans récursion." },
  ],
  avoidWhen: [
    { en: "Order of arrival must be respected (first come, first served): use a queue.", fr: "L'ordre d'arrivée doit être respecté (premier arrivé, premier servi) : prenez une file." },
    { en: "You need to look at elements in the middle: use an array.", fr: "Vous devez consulter des éléments au milieu : prenez un tableau." },
  ],
  interview: [
    { title: { en: "Valid parentheses", fr: "Parenthèses valides" }, idea: { en: "Push every opener; on a closer, the top must be its partner. Valid if the stack ends empty.", fr: "Empilez chaque ouvrante ; sur une fermante, le sommet doit être sa partenaire. Valide si la pile finit vide." } },
    { title: { en: "Min stack in O(1)", fr: "Pile avec minimum en O(1)" }, idea: { en: "A second stack stores the minimum so far next to every push; pop both together.", fr: "Une deuxième pile stocke le minimum courant à chaque push ; on dépile les deux ensemble." } },
    { title: { en: "Next greater element / daily temperatures", fr: "Élément suivant plus grand / températures" }, idea: { en: "Monotonic stack: keep indices still waiting for an answer; each new value pops (and answers) every smaller one.", fr: "Pile monotone : gardez les indices qui attendent une réponse ; chaque nouvelle valeur dépile (et répond à) toutes les plus petites." } },
  ],
};
