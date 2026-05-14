# Draft report: murmur-string-hash-kit

## Verdict

GO local. Le doute principal de correctness a été levé par l'ajout de vecteurs indépendants MurmurHash3 x86_32 couvrant seeds, embedded nulls, endian-sensitive chunks, UTF-8 non ASCII et longues chaînes. Le brouillon reste à promouvoir plus tard seulement si l'on veut une petite lib de hashing non cryptographique dans le portefeuille.

## Candidat abandonné

- Signal principal: `murmurhash3js`.
- Package npm: version 3.0.1, dernière publication il y a environ 10 ans, environ 431k téléchargements hebdomadaires dans les résultats npm consultés.
- Signal secondaire: `murmurhash3js-revisited`, version 3.0.0, dernière publication il y a environ 7 ans, environ 115k téléchargements hebdomadaires dans les résultats npm consultés.
- Usage encore visible: npm indique des dependents pour les deux familles; ecosyste.ms indiquait environ 264k téléchargements mensuels et 22 packages dépendants pour `murmurhash3js-revisited`.

## Grille anti-emballement

- Usage actuel vérifié: 2/2. Téléchargements et dependents encore significatifs.
- Abandon ou maintenance faible: 2/2. Dernières publications anciennes, 7 à 10 ans selon le package.
- Scope livrable en 1 journée: 2/2. Limité à MurmurHash3 x86_32 pour chaînes UTF-8.
- Douleur utilisateur visible: 2/2. Les utilisateurs doivent choisir entre packages anciens, API large, encodage ambigu, ou conversions bytes à gérer eux-mêmes.
- Différenciation non triviale: 2/2. Sortie structurée, encodage UTF-8 explicite via `TextEncoder`, helpers uint32/hex/base36, batch préservant les entrées, erreurs typées.

Score total: 10/10.

Différenciation en 1 journée: fournir un micro-package browser-first qui hashe directement les chaînes en UTF-8 et retourne en 30 secondes une empreinte structurée `{ value, hex, base36, seed, bytes }`, sans demander à l'utilisateur de convertir lui-même en bytes ni d'importer un port MurmurHash complet.

## Concurrents et alternatives

- `murmurhash3js`: très utilisé mais publication ancienne et API historique plus large.
- `murmurhash3js-revisited`: corrige l'ambiguïté bytes mais oblige l'appelant à convertir les chaînes lui-même.
- `imurmurhash`: incrémental et ancien, orienté cas streaming.
- `ohash` et autres hash utilities modernes: maintenus, mais couvrent souvent hashing d'objets ou formats propriétaires plutôt qu'un MurmurHash3 x86_32 de chaînes UTF-8 explicite.

Conclusion: pas un doublon direct face à un leader récent et meilleur pour ce scope exact.

## Nom retenu

`murmur-string-hash-kit`.

Justification: le nom est descriptif, lisible dans une liste npm/GitHub, indique le domaine (`murmur`), l'entrée (`string`) et l'action (`hash`), et reste cohérent avec les noms en `*-kit`. Il n'est pas trop proche de `murmurhash3js` et ne prétend pas couvrir tous les variants MurmurHash.

## Justification browser-friendly

Le coeur utilise uniquement `TextEncoder`, `Uint8Array`, `Math.imul` et des opérations numériques standard. Il n'importe pas `fs`, `path`, `node:url`, `Buffer`, `process`, module natif ou réseau implicite.

## CLI

Pas de CLI dans ce draft. Une CLI demanderait de lire arguments/stdin/fichiers côté Node, alors que le besoin naturel est une fonction de fingerprint intégrable en navigateur, tests, bundlers et frontends.

## API proposée

- `hashString(input, options?)`
- `hashStringToUint32(input, options?)`
- `hashStringToHex(input, options?)`
- `hashStrings(inputs, options?)`
- Types: `HashStringOptions`, `HashStringResult`, `BatchHashStringResult`

## Risques et limites

- MurmurHash3 n'est pas cryptographique.
- Le draft couvre seulement x86_32, pas x86_128 ni x64_128.
- Les vecteurs connus doivent être renforcés avec une référence indépendante avant publication.
- Un test navigateur réel reste à faire.
- Le nom a été vérifié par recherche web rapide, pas par `npm view` fiable si le réseau local échoue.

## Ce qui manque avant promotion

- Vérifier le nom avec `npm view murmur-string-hash-kit name`.
- Tester dans un vrai navigateur moderne si une démo ou preview est ajoutée.
- Décider si l'API doit rester strictement string, comme aujourd'hui, ou exposer aussi un helper bytes séparé.
- Ajouter l'hygiène repo complète si le brouillon devient une vraie lib: CI, README badges, `CONTRIBUTING.md`, `SECURITY.md`.

## Requalification 2026-05-14

Décision: GO local plus tard. La lib est maintenant beaucoup plus crédible: elle ne repose plus seulement sur quelques résultats opportunistes, mais sur des vecteurs indépendants attribués à des tests Murmur3_x86_32 alignés avec SMHasher.

Source de vecteurs ajoutée: réponse Stack Overflow "MurmurHash3 Test Vectors", qui liste des vecteurs Murmur3_x86_32 traduits depuis le code de test SMHasher, dont `""`, embedded nulls, `aaaa`, `abcd`, `Hello, world!`, `ππππππππ`, 256 `a`, `abc`, la longue chaîne SHA-2-like et `The quick brown fox jumps over the lazy dog`.

Passe utilisateur avancé 1: feature flags / rollout buckets. Les helpers `uint32`, `hex`, `base36` et `seed` restent simples, et les vecteurs confirment que les seeds sont bien traitées en unsigned 32-bit.

Passe utilisateur avancé 2: fingerprints de chaînes internationalisées. Les tests confirment que la lib hashe les bytes UTF-8, pas des unités UTF-16, avec un vecteur grec et le cas `café`.

Passe robustesse: ajout de `maxBytes` optionnel pour borner les entrées non fiables sans imposer de limite par défaut aux usages légitimes.

## État du Git local du brouillon

Tentative effectuée depuis le dossier du brouillon uniquement:

```text
git init && git branch -M main && git config user.name "Recoveredd" && git config user.email "recoveredd@users.noreply.github.com" && git add . && git commit -m "Create murmur-string-hash-kit draft"
```

Résultat: échec dès `git init` avec `.git: Operation not permitted`. Aucun contournement tenté et aucune commande Git lancée dans le workspace parent.

## Validations du draft

- `npm install`: OK. Note: audit npm signale 4 vulnérabilités modérées dans les dépendances de développement installées.
- `npm run typecheck`: OK après requalification.
- `npm test`: OK, 11 tests.
- `npm run build`: OK.
- `npm pack --dry-run`: premier essai KO à cause du cache npm global non inscriptible; essai OK avec `npm_config_cache=/private/tmp/murmur-string-hash-kit-npm-cache`, 8.8 kB packed.
- Smoke `dist`: OK, quick-brown-fox vector et `maxBytes` RangeError confirmés.
