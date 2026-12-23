import type { Guide } from "@/engine/types";

export const guide: Guide = {
  useWhen: [
    { en: "You keep merging groups and asking \"are these two in the same group?\"", fr: "Vous fusionnez sans cesse des groupes et demandez « ces deux-là sont-ils dans le même groupe ? »" },
    { en: "You need to detect a cycle while adding edges to an undirected graph (Kruskal).", fr: "Vous devez détecter un cycle en ajoutant des arêtes à un graphe non orienté (Kruskal)." },
    { en: "Connections only ever get added, and you want near O(1) per query.", fr: "Les connexions ne font que s'ajouter, et vous voulez du quasi O(1) par requête." },
  ],
  avoidWhen: [
    { en: "Groups must be split again: union-find cannot undo a union.", fr: "Les groupes doivent être redécoupés : l'union-find ne sait pas défaire une union." },
    { en: "You need the actual path between two elements: run BFS on a graph instead.", fr: "Vous avez besoin du chemin réel entre deux éléments : faites plutôt un BFS sur un graphe." },
    { en: "You must list a group's members often: keep explicit lists as well.", fr: "Vous devez souvent lister les membres d'un groupe : gardez aussi des listes explicites." },
  ],
  interview: [
    {
      title: { en: "Number of provinces / friend circles", fr: "Nombre de provinces / cercles d'amis" },
      idea: { en: "Union every pair of friends; the answer is the number of distinct roots left.", fr: "On fait l'union de chaque paire d'amis ; la réponse est le nombre de racines distinctes restantes." },
    },
    {
      title: { en: "Redundant connection", fr: "Connexion redondante" },
      idea: { en: "Add edges one by one; the first edge whose ends already share a root closes the cycle.", fr: "On ajoute les arêtes une à une ; la première dont les extrémités ont déjà la même racine ferme le cycle." },
    },
    {
      title: { en: "Accounts merge", fr: "Fusion de comptes" },
      idea: { en: "Union accounts that share an email, then group emails by the root of their account.", fr: "On unit les comptes qui partagent un e-mail, puis on regroupe les e-mails par racine de leur compte." },
    },
  ],
};
