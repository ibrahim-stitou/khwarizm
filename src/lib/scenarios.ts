import type { LocalizedText } from "@/engine/types";

/**
 * "Which structure would you pick?" Real problems, four candidates, one best fit.
 * Knowing how a structure works is half the job; recognising when a problem
 * calls for it is the other half, and the half interviews test.
 */
export interface Scenario {
  readonly id: string;
  readonly prompt: LocalizedText;
  /** Structure slugs offered as answers. */
  readonly options: readonly string[];
  readonly answer: string;
  readonly explain: LocalizedText;
}

export const SCENARIOS: readonly Scenario[] = [
  {
    id: "undo",
    prompt: { en: "A text editor needs Undo: cancel the last action, then the one before, and so on.", fr: "Un éditeur de texte a besoin d'Annuler : défaire la dernière action, puis celle d'avant, etc." },
    options: ["stack", "queue", "heap", "hash-table"],
    answer: "stack",
    explain: { en: "Last done, first undone: that is LIFO. Push every action, pop to undo.", fr: "Dernière faite, première annulée : c'est LIFO. On empile chaque action, on dépile pour annuler." },
  },
  {
    id: "printer",
    prompt: { en: "A shared office printer must print documents in the order they were sent.", fr: "L'imprimante partagée d'un bureau doit imprimer les documents dans l'ordre d'envoi." },
    options: ["queue", "stack", "bst", "heap"],
    answer: "queue",
    explain: { en: "First sent, first printed: FIFO. A stack would print the newest first and make early jobs wait forever.", fr: "Premier envoyé, premier imprimé : FIFO. Une pile imprimerait le plus récent d'abord et ferait attendre les premiers indéfiniment." },
  },
  {
    id: "triage",
    prompt: { en: "An emergency room always calls the most urgent patient next, whatever their arrival time. New patients keep arriving.", fr: "Les urgences appellent toujours le patient le plus urgent, quelle que soit son heure d'arrivée. De nouveaux patients arrivent sans cesse." },
    options: ["heap", "queue", "array", "stack"],
    answer: "heap",
    explain: { en: "A priority queue: O(log n) to add a patient, O(log n) to take the most urgent. Re-sorting an array on every arrival costs far more.", fr: "Une file de priorité : O(log n) pour ajouter un patient, O(log n) pour prendre le plus urgent. Retrier un tableau à chaque arrivée coûte bien plus." },
  },
  {
    id: "username",
    prompt: { en: "At sign-up, check instantly whether a username is already taken among 50 million accounts.", fr: "À l'inscription, vérifier instantanément si un pseudo est déjà pris parmi 50 millions de comptes." },
    options: ["hash-table", "array", "bst", "queue"],
    answer: "hash-table",
    explain: { en: "Exact-key membership in O(1) on average. A balanced tree would work in O(log n), but nothing here needs order.", fr: "Appartenance par clé exacte en O(1) en moyenne. Un arbre équilibré marcherait en O(log n), mais rien ici n'a besoin d'ordre." },
  },
  {
    id: "autocomplete",
    prompt: { en: "A search box suggests every city name starting with the letters typed so far.", fr: "Une barre de recherche propose toutes les villes qui commencent par les lettres déjà tapées." },
    options: ["trie", "hash-table", "heap", "queue"],
    answer: "trie",
    explain: { en: "Walk the prefix once (O(k)); every word below that node is a suggestion. A hash table only finds exact keys.", fr: "On suit le préfixe une fois (O(k)) ; chaque mot sous ce nœud est une suggestion. Une table de hachage ne trouve que des clés exactes." },
  },
  {
    id: "gps",
    prompt: { en: "A GPS app finds the fastest route between two crossroads of a city.", fr: "Une appli GPS trouve l'itinéraire le plus rapide entre deux carrefours d'une ville." },
    options: ["graph", "trie", "bst", "stack"],
    answer: "graph",
    explain: { en: "Crossroads are vertices, roads are edges weighted by travel time: Dijkstra finds the fastest path.", fr: "Les carrefours sont des sommets, les routes des arêtes pondérées par le temps de trajet : Dijkstra trouve le chemin le plus rapide." },
  },
  {
    id: "ranking",
    prompt: { en: "A game ranking must list every player with a score between 1,200 and 1,500, while scores change all the time.", fr: "Un classement de jeu doit lister tous les joueurs dont le score est entre 1 200 et 1 500, alors que les scores changent sans arrêt." },
    options: ["avl", "hash-table", "heap", "queue"],
    answer: "avl",
    explain: { en: "Range queries need order. A balanced tree finds 1,200 in O(log n), then walks in order. A hash has no order; a heap only knows its top.", fr: "Une requête par intervalle demande de l'ordre. Un arbre équilibré trouve 1 200 en O(log n), puis avance dans l'ordre. Un hachage n'a pas d'ordre ; un tas ne connaît que son sommet." },
  },
  {
    id: "brackets",
    prompt: { en: "A code editor checks that every (, [ and { is closed by the right bracket, in the right order.", fr: "Un éditeur de code vérifie que chaque (, [ et { est fermé par le bon symbole, dans le bon ordre." },
    options: ["stack", "queue", "heap", "trie"],
    answer: "stack",
    explain: { en: "Push each opener; each closer must match the top. The most recent opener is always the one to close first.", fr: "On empile chaque ouvrant ; chaque fermant doit correspondre au sommet. Le dernier ouvert est toujours le premier à fermer." },
  },
  {
    id: "index",
    prompt: { en: "Read the 1,000,000th measurement of a recording, in a single step.", fr: "Lire la 1 000 000e mesure d'un enregistrement, en une seule étape." },
    options: ["array", "linked-list", "queue", "bst"],
    answer: "array",
    explain: { en: "Contiguous memory: the address is start + i × size, so any index is O(1). A linked list would walk a million nodes.", fr: "Mémoire contiguë : l'adresse vaut début + i × taille, donc tout indice est en O(1). Une liste chaînée parcourrait un million de nœuds." },
  },
  {
    id: "playlist",
    prompt: { en: "A music player keeps your place in a huge playlist and must insert or remove songs right where you are, instantly.", fr: "Un lecteur de musique garde votre position dans une immense playlist et doit insérer ou retirer des morceaux là où vous êtes, instantanément." },
    options: ["linked-list", "array", "heap", "hash-table"],
    answer: "linked-list",
    explain: { en: "With a pointer to the current node, insert and remove are O(1): just relink. An array would shift everything after it.", fr: "Avec un pointeur sur le nœud courant, insérer et retirer coûtent O(1) : on reconnecte. Un tableau décalerait tout ce qui suit." },
  },
  {
    id: "top10",
    prompt: { en: "Keep the 10 largest values from a stream of millions of numbers, with very little memory.", fr: "Garder les 10 plus grandes valeurs d'un flux de millions de nombres, avec très peu de mémoire." },
    options: ["heap", "array", "stack", "trie"],
    answer: "heap",
    explain: { en: "A min-heap of size 10: compare each number with its root, the smallest of the top 10. O(n log 10) time, 10 slots of memory.", fr: "Un tas-min de taille 10 : on compare chaque nombre à sa racine, le plus petit du top 10. Temps O(n log 10), 10 cases de mémoire." },
  },
  {
    id: "friends",
    prompt: { en: "A social network suggests \"people you may know\": the friends of your friends.", fr: "Un réseau social suggère des « personnes que vous connaissez peut-être » : les amis de vos amis." },
    options: ["graph", "hash-table", "queue", "bst"],
    answer: "graph",
    explain: { en: "People are vertices, friendships are edges. A BFS stopped at 2 hops gives exactly the friends of friends.", fr: "Les personnes sont des sommets, les amitiés des arêtes. Un BFS arrêté à 2 sauts donne exactement les amis d'amis." },
  },
  {
    id: "network",
    prompt: { en: "Cables keep being added between computers. After each one, you must answer instantly: can computer A reach computer B?", fr: "On ajoute sans cesse des câbles entre des ordinateurs. Après chacun, il faut répondre instantanément : l'ordinateur A peut-il joindre l'ordinateur B ?" },
    options: ["union-find", "graph", "hash-table", "linked-list"],
    answer: "union-find",
    explain: { en: "Links are only added and you only ask \"same group?\": union per cable, find per question, both almost O(1). A BFS per question would cost O(V + E) each time.", fr: "On ne fait qu'ajouter des liens et demander « même groupe ? » : une union par câble, un find par question, quasi O(1) chacun. Un BFS par question coûterait O(V + E) à chaque fois." },
  },
  {
    id: "word-count",
    prompt: { en: "Count how many times each word appears in a whole book.", fr: "Compter combien de fois chaque mot apparaît dans un livre entier." },
    options: ["hash-table", "array", "stack", "heap"],
    answer: "hash-table",
    explain: { en: "word → counter. Each word costs O(1) on average to find and increment.", fr: "mot → compteur. Chaque mot coûte O(1) en moyenne pour être trouvé et incrémenté." },
  },
  {
    id: "catalogue",
    prompt: { en: "Display 10,000 products once, from cheapest to most expensive.", fr: "Afficher 10 000 produits une fois, du moins cher au plus cher." },
    options: ["sorting", "heap", "hash-table", "trie"],
    answer: "sorting",
    explain: { en: "One sort in O(n log n) and you are done. A heap pays off when items keep arriving and you only need the next one.", fr: "Un tri en O(n log n) et c'est fini. Un tas est rentable quand les éléments arrivent sans cesse et qu'on ne veut que le suivant." },
  },
  {
    id: "courses",
    prompt: { en: "Find an order to take university courses so that each one comes after all its prerequisites.", fr: "Trouver un ordre pour suivre des cours de façon à ce que chacun vienne après tous ses prérequis." },
    options: ["graph", "stack", "queue", "heap"],
    answer: "graph",
    explain: { en: "Courses are vertices, \"A before B\" is a directed edge. A topological sort of this graph gives a valid order (and spots impossible cycles).", fr: "Les cours sont des sommets, « A avant B » est une arête orientée. Un tri topologique de ce graphe donne un ordre valide (et repère les cycles impossibles)." },
  },
  {
    id: "accounts",
    prompt: { en: "A bank looks accounts up by number and must answer in guaranteed time, even though accounts are created in increasing order.", fr: "Une banque cherche les comptes par numéro et doit répondre en temps garanti, alors que les comptes sont créés dans l'ordre croissant." },
    options: ["avl", "bst", "linked-list", "array"],
    answer: "avl",
    explain: { en: "Sorted inserts turn a plain BST into a line (O(n)). An AVL tree rotates to stay O(log n) whatever the order.", fr: "Des insertions triées transforment un ABR simple en ligne (O(n)). Un AVL fait des rotations pour rester en O(log n) quel que soit l'ordre." },
  },
  {
    id: "dictionary",
    prompt: { en: "A small dictionary app adds words in random order and must list them alphabetically at any time.", fr: "Une petite appli dictionnaire ajoute des mots dans un ordre aléatoire et doit pouvoir les lister par ordre alphabétique à tout moment." },
    options: ["bst", "stack", "queue", "heap"],
    answer: "bst",
    explain: { en: "An in-order traversal of a BST visits keys in sorted order. Random insertions keep it reasonably balanced.", fr: "Un parcours infixe d'un ABR visite les clés dans l'ordre trié. Des insertions aléatoires le gardent à peu près équilibré." },
  },
  {
    id: "round-robin",
    prompt: { en: "An operating system gives each running program a short turn, then sends it to the back of the line.", fr: "Un système d'exploitation donne un court tour à chaque programme, puis le renvoie en fin de file." },
    options: ["queue", "stack", "bst", "trie"],
    answer: "queue",
    explain: { en: "Round robin: dequeue, run for a slice, enqueue again. Everyone gets a fair turn.", fr: "Le tourniquet : on défile, on exécute un instant, on renfile. Chacun a son tour équitablement." },
  },
  {
    id: "clicks",
    prompt: { en: "Collect user clicks one by one, appending at the end, then loop over all of them for statistics.", fr: "Collecter les clics d'un utilisateur un par un, en ajoutant à la fin, puis les parcourir tous pour des statistiques." },
    options: ["array", "linked-list", "bst", "heap"],
    answer: "array",
    explain: { en: "Appending to a dynamic array is O(1) amortized, and looping over contiguous memory is as fast as it gets.", fr: "Ajouter à un tableau dynamique coûte O(1) amorti, et parcourir une mémoire contiguë est imbattable." },
  },
];
