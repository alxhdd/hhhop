# Hop by Hop — mapa akapitów

Każdy akapit `spec/hhhop-spec-v1.2.md` ma tu swój dom w Hop by Hop. Mapa jest
narzędziem kontroli kompletności: forma jest gotowa, gdy żaden wiersz nie ma
pustego pola „Dom” i każdy ma znak w kolumnie „Zapisane”.

- **Zakres na dziś:** sekcje źródłowe Etapów I i II (hopy 1–10). Sekcje
  źródłowe są rozpisane w całości — także te ich akapity, które trafiają do
  późniejszych hopów.
- **Linie:** numery linii v1.2 według stanu z 2026-12-13 (plik ma 3024 linie).
  Po zmianie źródła miarodajny jest początek akapitu, nie numer.
- **Dom:** adres sekcji z `PLAN.md`. „Lustro” oznacza miejsce, które tylko
  powtarza regułę (jak dziś §18 i §19).
- **Zapisane:** ✓, gdy akapit jest już w tekście hopa.

## Preambuła i spis treści

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1–3 | tytuł, „Version 1.2 · edited from the working draft…” | `README.md` katalogu (tytuł formy; numer wersji źródła) | ✓ |
| 5–8 | „hhhop is a contract specification language for software.” | Hop 1, wstęp | ✓ |
| 12–38 | Table of contents | `README.md` katalogu (spis etapów i hopów) | ✓ |

## §1 Design principles

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 44–55 | „hhhop is designed around an asymmetric pair of roles:” + dwa punkty | 1.1 | ✓ |
| 57–59 | „A consequence used throughout this document: where TypeScript has a settled notation…” | 1.1 | ✓ |

## §2 Documents and files

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 63–65 | „All `.hhhop` files in a directory and its subdirectories…” | 1.2 | ✓ |
| 67–68 | „The keyword `import` is reserved…” | 1.2; lustro R4 | ✓ |
| 69 | „This whole-directory model is provisional…” | 1.2 | ✓ |
| 70–72 | „Declaration order carries no meaning…” | 1.2 | ✓ |
| 73–76 | „The file is a meaningful unit in exactly three places…” | 26.1; zapowiedź w 1.2 | |
| 78–90 | „**The main file.** Directives that speak for the corpus as a whole…” | 26.1; zapowiedź w 1.2 | |

## §3.1 Blocks and indentation

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 96–97 | „Structure is expressed by indentation…” | 1.3 | ✓ |

## §3.2 Comments

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 101 | „`//` starts a comment that runs to the end of the line.” | 1.3 | ✓ |
| 103–106 | „A comment carries no specification content…” | 1.3 | ✓ |
| 108–110 | „Inside a prose line `//` is literal text, not a comment…” | 1.4 | ✓ |

## §3.3 Prose: `~`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 114–119 | „A line of free prose inside a specification is marked with a leading tilde:” + przykład | 1.4 | ✓ |
| 121 | „The tilde is optional when the linter has no doubt the line is prose.” | 1.4 | ✓ |
| 121–122 | „Prose may also appear inline where a condition is expected (see §13).” | 8.5 (treść w całości w akapicie 142–156, który mówi to samo szerzej); zapowiedź w 1.4 | ✓ |
| 124–133 | „Prose may also trail a declaration line whose last element is a type expression…” + przykład | 5.6; zapowiedź w 1.4 | ✓ |
| 135–140 | „Type expressions of the reference language contain no `~`…” | 5.6 | ✓ |
| 142–156 | „**Inline prose and its end.**” + trzy punkty | 8.5 | ✓ |
| 158–161 | „A `~` not surrounded by whitespace stays literal inside any prose.” | 8.5 (o prozie kończącej linię to samo mówi w 5.6 akapit 135–140) | ✓ |

## §3.4 Reference-language fragments: fences

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 165–172 | „A fragment enclosed in triple backticks is a snippet in the reference language (§4):” + przykład | 8.6 | ✓ |
| 174–175 | „Like prose (§3.3), a fence may also stand anywhere a condition is expected…” | 8.6 | ✓ |
| 177–180 | „**Multi-line form.** A fence may span several lines, Markdown-style…” | 8.6 | ✓ |
| 182–187 | „Inside a multi-line fence **all lexical rules are suspended**…” | 8.6 | ✓ |
| 189–198 | „**Language tag.** In the multi-line form, a word right after the opening…” + przykład | 8.6 | ✓ |
| 200–202 | „Without a tag the fragment is in the reference language (§4).” | 8.6 | ✓ |

## §3.5 Labels: `#Name`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 206–212 | „`#Name` attaches a label to a line…” + przykład | 7.7 | ✓ |
| 214–217 | „A label may appear anywhere in the line, including mid-text.” | 7.7 | ✓ |

## §3.6 Placeholders

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 221–224 | „A placeholder formally marks a detail that the spec deliberately leaves open.” | 3.1 | ✓ |
| 226–232 | tabela: wiersze `TBD`, `IMPL`, `IDC`, `IDK`, `PICK` | 3.1 | ✓ |
| 233–234 | tabela: wiersze `REF.<name>`, `NT.<name>` | 25.2; zapowiedź w 3.3 | |
| 236–241 | „Every placeholder except `NT` is positional…” | 3.2 | ✓ |
| 241–242 | „`NT` is the opposite: it occupies no position…” | 25.2 | |
| 244–248 | przykład: `-> TBD`, `archive(TBD)`, `IMPL` w `steps:` | 3.2 | ✓ |
| 249 | przykład: `NT.sorting` | 25.2 | |
| 252–258 | „**Prefer a declaration over an inline placeholder**…” | 5.7 | ✓ |
| 260–262 | „A placeholder-typed declaration is nominal and opaque…” | 5.7 | ✓ |
| 263–265 | „In an `api` operation a placeholder type is not an error…” | 24.2 | |
| 265–266 | „Placeholders compose with unions…” | 23.1; zapowiedź w 5.7 | |
| 266–268 | „…a trailing placeholder line inside a `struct` means…an open struct.” | 5.7 | ✓ |
| 270–272 | „The marker words…are reserved…” | 3.3 | ✓ |
| 274 | „How each placeholder behaves in the project phase is described in §22.” | 3.4 (odesłanie zastąpione treścią) | ✓ |

## §4 The reference language

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 278–285 | przykład `reference lang TypeScript` + „The `reference lang` directive (default when omitted: **TypeScript**)…” | 4.2 | ✓ |
| 287 | „`reference lang` also selects the default language of fence fragments (§3.4).” | 4.2; odesłanie do 8.6 | ✓ |
| 288–289 | „As a corpus-wide directive, `reference lang` lives in the corpus's main file (§2).” | 4.2; odesłanie do 26.1 | ✓ |
| 291–295 | „**Common types.** Regardless of the reference language, the following are always valid…” | 4.3 (wyliczenie w całości; `instant` i `duration` omówione w 4.4) | ✓ |
| 297–302 | „**Time.** `instant` is a point in time and `duration` a span of it.” | 4.4 | ✓ |
| 304–308 | przykład: `const REQUEST_TIMEOUT`, `fn schedule` | 4.4 | ✓ |
| 310–311 | „An `instant` has no literal form…” | 4.4 | ✓ |
| 313–324 | „**The spec-level map: `Dict<K, V>`.**” | 23.5; zapowiedź w 4.2 i 4.3 | |
| 326–331 | „**Function types are greedy.**” | 23.6; zapowiedź w 4.3 | |

## §5 Types (wstęp)

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 335–338 | „Type names start with a **capital letter**…” | 4.1 | ✓ |
| 340–348 | „**The rule binds the names the corpus declares**…” | 4.1 | ✓ |
| 350–352 | „A recommendation, not a rule: name array-typed fields and parameters in the plural…” | 4.1 | ✓ |

## §5.1 Constrained types: `type`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 356–368 | „`type` declares a named type as a base type plus constraint lines:” + przykład | 5.1 | ✓ |
| 370–376 | „The known constraints:” + tabela | 5.2 | ✓ |
| 378–381 | „Arguments are comma-separated words; a `regexp` is written bare…” | 5.1 | ✓ |
| 381–384 | „A constraint the catalog does not name is expressed as prose…” | 5.1 | ✓ |
| 386–396 | „**Bit-width limits.**” + przykład `MessageId` | 5.2 | ✓ |
| 398–405 | „**`secret`.** One constraint stands outside the table…” | 23.7; zapowiedź w 5.2 | |
| 407–415 | przykład: `type ApiKey`, `struct ProviderConfig` | 23.7 | |
| 417–418 | „Where a constraint line has no place to stand…” | 5.1 | ✓ |
| 420–426 | „**Any base is legal.**” | 23.6; zapowiedź w 5.1 | |

## §5.3 Enumerations: `enum`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 442–445 | „An `enum` declares its base type and a closed set of named members.” | 5.3 | ✓ |
| 447–455 | „**Multi-line form.**” + przykład `Status` | 5.3 | ✓ |
| 457–465 | „**Shorthand** when the value equals the name:” + przykład `Month` | 5.3 | ✓ |
| 467–472 | „**Single-line form.**” + przykład `Location` | 5.3 | ✓ |
| 474–485 | „**Integer enums** follow the same rule as string enums…” + przykłady `Flag`, `SecondaryFlag` | 5.3 | ✓ |

## §5.4 Structures: `struct`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 489–501 | „`struct` declares a record of typed fields…” + przykład `Item` | 5.4 | ✓ |
| 503–505 | „Optionality is abstract — "the value may be absent".” | 5.4 | ✓ |
| 507–516 | „**Constraint lines.** A field may own indented constraint lines…” + przykład `Grade` | 5.4 | ✓ |
| 518–523 | „The §5.1 catalog and its rules apply unchanged…” | 5.4 | ✓ |
| 525–526 | „Types may be recursive…” | 5.4 | ✓ |

## §5.5 Constants: `const`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 530–532 | przykład `const MAX_AMOUNT integer = 100` | 5.5 | ✓ |
| 534–546 | „A compound value (array, object) is written as **JSON**…” + przykłady | 5.5 | ✓ |
| 548–554 | „Scalars keep the plain forms above…” | 5.5 | ✓ |

## §5.6 The parameter dictionary: `param`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 558–567 | „`param` declares a module-level dictionary entry binding a parameter name to a type.” + przykład | 6.2 | ✓ |
| 569–570 | „A `param` may also be declared **inside a component**…” | 25.1; zapowiedź w 6.2 | |
| 570–571 | „Dictionary entries live in their own namespace…” | 6.2 | ✓ |
| 571–580 | „…and resolve through three scopes, most local first:” + trzy zakresy | 25.1 | |
| 582–585 | „A `param` entry may own constraint lines…” | 6.2 | ✓ |
| 585–587 | „An operation may further detail any parameter…in its `params:` section (§12.13).” | 6.2; odesłanie do 6.4 | ✓ |

## §5.8 Optional values: `?`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 612–620 | „A `?` after any type marks the value as optional…” + przykład | 4.5 | ✓ |
| 622–625 | „`?` reads as a postfix on what it directly follows…” | 4.5 | ✓ |

## §6.1 Declaration: `error`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 778–789 | „Every error that can be returned with `on fail` **and** every exception that can be thrown must be declared with `error`.” + przykład | 9.1 | |
| 791–794 | „There is a single catalog of errors…” | 9.1 | |

## §6.2 Thrown exceptions: `throws:` and `throw`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 798–803 | „An operation that may throw declares it in either of two ways:” + dwa punkty | 9.2 | |
| 805–814 | „**What "thrown" means.**” | 9.2 | |
| 816–824 | „For the caller both forms answer the same question…” | 9.3 | |
| 826–840 | dwa przykłady `op add` + „The first says `TooMuch` is raised at that point.” | 9.3 | |
| 842–851 | „This pairing is a pattern of the language, not a local rule…” | 9.3 | |
| 853–857 | „**Inherited exceptions.**” | 10.4 | |
| 859–860 | „An `op` does not inherit silently…” | 10.4 | |
| 860–862 | „Returned errors (`on fail`, §6.3) never propagate on their own…” | 10.4 | |

## §6.3 Returned errors: `on fail`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 866–876 | „The phrase `on fail` after the return type lists the errors the operation may **return**…” + przykład `fn tryToStore` | 9.4 | |
| 878–882 | „`bool on fail WriteError` is **not** the union `bool \| WriteError`…” | 9.4 | |
| 884–888 | „`on fail X`/`fail with X` pair by the §6.2 rule in an `fn` or `hlpr`…” | 9.4 | |
| 890–891 | „An operation may combine both mechanisms…” | 9.4 | |
| 893–903 | „**In a language with one error channel**…” | 9.5 | |

## §6.4 Handling callee errors: `on`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 907–918 | „When a called function declares thrown exceptions or returned errors…” + przykład | 10.1 | |
| 920 | „`on error` is the catch-all.” | 10.1 | |
| 920–921 | „`fail with X` means "return error `X` as the operation's failure outcome" (§6.3).” | 9.4 | |
| 923–932 | „**A returned error without a handler.**” | 10.2 | |
| 934–944 | „**Identity mapping: `on * -> fail with *`.**” + przykład | 10.3 | |
| 946–955 | „`on *` covers every error of the callee…” | 10.3 | |

## §8 Components (bez §8.1 i §8.2)

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1006–1010 | „A component declaration opens with a kind keyword and a name:” | 2.1 | ✓ |
| 1012–1026 | „`class` may be replaced by another kind…” + tabela rodzajów | 2.2 (tabela w całości; szczegóły rodzajów przez odesłania); lustro R6 | ✓ |
| 1028–1030 | „Throughout this document, component means a declaration of *any* kind…” | 2.2 | ✓ |
| 1032–1035 | „`utility` members are implicitly pure…” | 13.4 | |
| 1037–1046 | „A `utility` has no instance and no state…” | 13.4 | |
| 1048–1057 | „Directly under the component header, prose is welcome as the component's description.” + przykład | 2.1 | ✓ |
| 1059–1082 | „**Split across files: `continued`.**” | 26.2 | |
| 1084–1087 | „`external` must be declared…” | 11.3 | |
| 1089–1093 | „`stdlib` is the one component that needs no declaration at all…” | 11.3 | |
| 1095–1097 | „Together these form a scale of sources…” | 11.3 | |
| 1099–1108 | „`pattern` names a familiar design shape…” | 16.1 | |
| 1110–1116 | „A pattern says as much as its author chooses…” | 16.1 | |
| 1118–1122 | „A member of a follower claims a role in one of two ways…” | 16.3; zapowiedź w 16.1 | |
| 1124–1153 | przykład: `pattern Collection`, `pattern Singleton` i ich naśladowcy | 16.1 (wzorce), 16.3 (roszczenia) | |
| 1155–1160 | „Patterns live in the corpus like everything else…” | 16.1 | |
| 1162–1168 | „A pattern and an `interface` (§15.3) answer different questions.” | 16.4 | |
| 1170–1177 | „`app` denotes the application under specification as a whole…” | 11.4 | |
| 1179–1186 | „`app` is also the natural home for environment events…” | 21.7 | |
| 1188–1190 | „The catalog of kinds is not yet closed…” | 2.2 | ✓ |

## §9 Properties (bez §9.1)

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1271–1279 | „Five declarators cover component state:” + przykład | 2.3 (`state`, `prop`, `readonly`); 12.2 (`tool`, `part`) | ✓ (część 2.3) |
| 1281 | „`state` — private property…” | 2.3 | ✓ |
| 1282 | „`prop` — public property, read-write by default.” | 2.3 | ✓ |
| 1283 | „`readonly` — public property that can only be read.” | 2.3 | ✓ |
| 1283–1284 | „A `set` section under a `readonly` property is an error.” | 12.4 | |
| 1285–1293 | „`tool` — private member holding an out-of-domain executor…” | 12.2 | |
| 1294–1297 | „`part` — private member holding a domain component this one is composed of…” | 12.2 | |
| 1299–1315 | „**Ownership.**” + `supplied`, `managed`, sprzeczność obu naraz | 12.3 | |
| 1316–1320 | „Without a modifier, ownership is unstated…” (także: parametr `init`, suma zależności) | 12.3 | |
| 1320–1322 | „On a public component (§12.12) the types of `supplied` members join the surface closure…” | 26.3 | |
| 1324–1326 | „`supplied` says nothing about exclusivity…” | 12.3; odesłanie do 20.3 | |
| 1328–1329 | „A property declaration may end with `follows <role>`…” | 16.3 | |

## §9.2 Name collisions

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1351–1355 | „Member names share one namespace:” + trzy punkty | 2.5 | ✓ |
| 1357–1361 | „The parameter ↔ member rule has two grounds.” | 2.5; odesłanie do 8.5 | ✓ |
| 1363–1365 | „This binds only the parameter ↔ member relation.” | 2.5; odesłanie do 6.2 | ✓ |
| 1367–1374 | „**Invalid example**” | 2.5 | ✓ |

## §11.1 Intent: `op`, `fn`, `hlpr`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1412–1416 | przykład: `op add`, `fn validateItemId`, `hlpr formatItemId` | 2.4 | ✓ |
| 1418–1425 | „`op` declares an operation intended to be called from outside the component…” | 2.4 | ✓ |
| 1427–1428 | „A header may bind type parameters…” | 23.4 | |
| 1430–1431 | „A header may end with `follows <role>`…” | 16.3 | |
| 1433–1441 | „**Never returning.**” | 17.2 | |
| 1443–1450 | „`hlpr` declares a helper…” | 2.4 | ✓ |

## §11.2 Parameter forms

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1454–1460 | „A parameter may be written in three ways:” + przykład | 6.1 | ✓ |
| 1462–1466 | „A single word in a header's parentheses is **always a name**…” | 6.1 | ✓ |
| 1468–1474 | „In form 2 the bare name may carry a trailing `?`…” | 6.1 | ✓ |
| 1476–1484 | „The default after `=` is a literal, an enum member in qualified form, a fence…or prose:” + przykład | 6.3 | ✓ |
| 1486–1487 | „A placeholder (§3.6) is also legal in the default position…” | 6.3 | ✓ |
| 1489–1494 | „A qualified enum member (`SortDirection.asc`) is fully known…” | 6.3 | ✓ |
| 1496–1501 | „A parameter of any form may additionally carry a leading `&`…” + przykład | 14.2 | |
| 1503–1513 | „`&` speaks only about mutation. What the operation may hold on to **after** the call is a separate axis.” + przykład `kept` | 14.3; pierwsze zdanie także w 14.2 | |
| 1515–1525 | „`kept` says the operation holds on to the very object it was passed…” | 14.3 | |
| 1527–1528 | cytat: „`fn optionalParam(amount ItemAmount = 30)` — with the return type omitted the header is legal…” | 6.1 (reguła `-> void` ma dom w 2.4) | ✓ |

## §12 Contract sections (wstęp)

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1688–1689 | „Sections appear indented under an operation header…” | 7.1 | ✓ |
| 1691–1698 | „Every section has two equivalent forms…” | 7.1 | ✓ |
| 1700–1706 | „A section may be split into several blocks of the same kind…” | 7.1 | ✓ |

## §12.1 `requires:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1710–1715 | „Conditions the caller must satisfy…” + przykład | 7.2 | ✓ |
| 1717–1718 | „For state-machine components, `requires:` accepts the formal phrase `state is <name>` (§16).” | 22.2; zapowiedź w 7.2 | |

## §12.2 `guarantees`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1722–1727 | „The contract the caller may rely on:” + przykład | 7.3 | ✓ |
| 1729–1738 | „`guarantees` may also carry **named guarantees**…” + przykład | 7.3 | ✓ |
| 1740–1741 | „Named guarantees in v1: …” | 7.3 (lista w całości; pozostałe przez odesłania); lustro R6 | ✓ |
| 1743–1744 | „The first three are rungs of one ladder…” | 13.1 | |
| 1746–1748 | „`purity` means the operation **changes nothing and reads nothing that can change**…” | 13.1 | |
| 1750–1754 | „`read-only` means the operation **changes nothing but may look**…” | 13.1 | |
| 1756–1760 | „`semi-purity` means **business-pure**…” | 13.1 | |
| 1762–1771 | „`cancellation` means the operation **can be called off while it runs**…” + przykład | 20.1 | |
| 1773–1789 | „Four things follow from the word:” + cztery punkty | 20.1 | |
| 1791–1794 | „On a `stream` operation (§11.6) the guarantee completes stopping early…” | 20.1; odesłanie do 19.3 | |
| 1796–1806 | „`atomicity` means **all or nothing**…” + przykład | 20.2 | |
| 1808–1816 | „The guarantee covers what the operation can take back.” | 20.2; odesłanie do 20.3 | |

## §12.3 `effects:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1820–1825 | „Describes how the operation changes the state of its environment:” + przykład | 7.4 | ✓ |
| 1827–1839 | „Interaction with purity:” + cztery punkty | 13.2; zapowiedź w 7.4 | |

## §12.4 `steps:`, `must:`, `should:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1843–1853 | „The three body sections describe the implementation…” + trzy punkty | 8.1; odesłanie do 18.3 | ✓ |
| 1855–1859 | „All three share the §13 vocabulary.” | 8.1 | ✓ |

## §12.5 `example:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1863–1868 | „Inputs and expected results, as prose or literals:” + przykład | 7.5 | ✓ |
| 1870–1884 | „At **component level**, `example:` holds worked **scenarios**.” + przykład | 22.5; zapowiedź w 7.5 | |
| 1886–1896 | „The name is the scenario's own…” | 22.5 | |
| 1898–1904 | „A scenario is a claim about the component…” | 22.5 | |

## §12.7 `throws:`, `emits:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1924–1930 | „Declared-effect lists tying an operation to the error catalog (§6.2) and the event catalog (§7):” + przykład | 9.2 (`throws:`); 21.3 (`emits:`) | |
| 1932–1934 | „`throws:`/`throw X` and `emits:`/`emit E(...)` pair by the §6.2 rule…” | 9.3 (`throws:`); 21.3 (`emits:`) | |
| 1936–1949 | „`emits:` may also state **exclusive alternatives** with `one of`:” + przykład | 21.4 | |
| 1951–1953 | „An **ordered pair** of emissions needs no form of its own…” | 21.4 | |

## §12.8 `invariants:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1957–1963 | „Conditions that hold between any two `op` invocations:” + przykład | 7.6 | ✓ |

## §12.13 `params:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2055–2066 | „An operation may detail its parameters in a `params:` section…” + przykład | 6.4 | ✓ |
| 2068–2075 | „Every entry must name a parameter of this operation's header…” | 6.4; odesłanie do 25.2 | ✓ |

## §13 The steps vocabulary

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2185–2186 | „Lines inside `steps:` (and `must:`/`should:` alike) use a small vocabulary of formal phrases…” | 8.1; tabela zbiorcza fraz w R6 | ✓ |
| 2190–2192 | wiersze `call self.method(args)`, `call .method(args)`, `call dependency.method(args)` | 8.2 | ✓ |
| 2193 | wiersz `use <component>` | 11.2 | |
| 2194 | wiersz `convert x to Type` | 8.4 | ✓ |
| 2195–2196 | wiersze `if <condition>` / `else`, `if <condition> -> <action>` | 8.3 | ✓ |
| 2197–2198 | wiersze `match <x>`, `case <name> as <x>` | 23.3 | |
| 2199 | wiersz `iterate over <xs> as <x>` | 8.3 | ✓ |
| 2200 | wiersz `in parallel` | 18.3 | |
| 2201 | wiersz `iterate over <xs> as <x> in parallel` | 18.5 | |
| 2202 | wiersz `throw X` | 9.2 | |
| 2203 | wiersz `emit E(payload)` | 21.3 | |
| 2204 | wiersz `fail with X` | 9.4 | |
| 2205 | wiersz `yield <value>` | 19.2 | |
| 2206–2208 | wiersze `return <value>`, `return`, `return .method(args)` | 8.4 | ✓ |
| 2209 | wiersz `on X -> <action>` | 10.1 | |
| 2210 | wiersz `transition to <state>` | 22.2 | |
| 2211 | wiersz `super(...)` / `super.method()` | 15.3 | |
| 2213–2217 | „The word `call` itself is optional when the line starts directly with the call…” | 8.2 | ✓ |
| 2219–2222 | „**Identifier capture in prose.**” | 8.5 | ✓ |
| 2223–2225 | „`iterate over lines as line` introduces `line` the same way…; `case text as t` introduces `t` likewise…” | 8.5 (`iterate`); 23.3 (`case`) | ✓ (część `iterate`) |

## §22 Workflow: author and implementor

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2851–2854 | „A hhhop document passes through two phases:” + „Spec phase” | 27.4; zapowiedź w 3.4 | |
| 2855–2867 | „Project phase” + lista `IMPL`, `IDC`, `IDK`, `PICK`, `TBD` | 3.4 | ✓ |
| 2869–2870 | „Decisions left open by the spec's intent-only statements…” | 27.4 | |
| 2872–2880 | „Both phases assume the spec comes before the code… **Spec-after-the-fact**…” | 27.4 | |
| 2882–2889 | „The spec may also run ahead of a living implementation.” | 27.4 | |

## Tekst nowy (bez źródła w v1.2)

| Sekcja | Co | Zapisane |
|---|---|---|
| Hop 1, wstęp | akapit „This hop covers…” | ✓ |
| 1.2 | nazwanie całości słowem „corpus” przy pierwszym użyciu (v1.2 używa go bez definicji) | ✓ |
| 1.5 | przykład `ShoppingCart` okrojony z Appendix A oraz lista „gdzie to jest wyjaśnione” | ✓ |
| `README.md` | opis formy, zasada adresów, nazwy i obietnice etapów | ✓ |
| Hop 2, wstęp | akapit „A specification is made of components…” | ✓ |
| 2.2 | „see below” w wierszach `utility`, `external` i `app` zastąpione adresem sekcji | ✓ |
| 2.3 | zdanie „Five declarators cover component state. The first three:” (w źródle: „Five declarators cover component state:”) i przykład skrócony do trzech linii | ✓ |
| Hop 3, wstęp | akapit „A specification does not have to settle everything…” | ✓ |
| 3.2 | przykład bez linii `NT.sorting`; akapit urwany przed zdaniem o `NT` | ✓ |
| 3.4 | zdanie „A document passes through two phases…”; „Project phase” jako akapit zamiast punktu listy | ✓ |
| Hop 4, wstęp | akapit „A contract says what goes into an operation and what comes out of it…” | ✓ |
| 4.1 | „when §4 accounts for it” zapisane jako „when §4.2 or §4.3 accounts for it” (jedna sekcja źródła ma tu dwa adresy) | ✓ |
| 4.3, 4.4 | bez pogrubionego początku akapitu (`**Common types.**`, `**Time.**`) — jest tytułem sekcji | ✓ |
| Hop 5, wstęp | akapit „The types of §4.2 and §4.3 come ready-made…” | ✓ |
| 5.1 | adres „(§5.2)” po słowach „the catalog” — w źródle tabela stoi tuż nad tym zdaniem, tu jest w następnej sekcji | ✓ |
| 5.7 | zdanie „A trailing placeholder line inside a `struct` means…” zaczyna się tutaj wielką literą; w źródle jest drugą połową zdania o uniach (pierwsza połowa ma dom w 23.1) | ✓ |
| Hop 6, wstęp | akapit „An operation header lists its parameters between the parentheses…” | ✓ |
| 6.1 | uwaga „`fn optionalParam(amount ItemAmount = 30)` — with the return type omitted…” jako zwykły akapit; w źródle jest cytatem-blokiem, a ten jest tu zarezerwowany dla „Ahead” i „Invalid example” | ✓ |
| 6.2 | zdanie „Dictionary entries live in their own namespace (…).” kończy się na nawiasie; w źródle biegnie dalej („and resolve through three scopes…”, dom w 25.1) | ✓ |
| Hop 7, wstęp | akapit „The header says what an operation takes and what it returns…” | ✓ |
| 7.2, 7.4, 7.5, 7.7 | kontekst przykładu z nagłówkiem operacji: `op add(item object) -> bool` (7.2, 7.4, 7.7) i `fn validateItemId(id ItemId) -> bool` (7.5) — tak te sekcje stoją w Appendix A | ✓ |
| 7.3 | kontekst przykładu nazwanych gwarancji: `hlpr formatItemId(id ItemId) -> string` nad `guarantees purity` i `op remove(id ItemId) -> void` nad `guarantees idempotency:` — nagłówki wzięte z §11.1 i §8, w źródle oba fragmenty stoją bez nagłówka | ✓ |
| 7.6 | zdanie „`invariants:` stands at component level.” — w źródle mówi to tylko nagłówek sekcji („— component level”) | ✓ |
| Hop 8, wstęp | akapit „The contract of §7.1–§7.6 says what an operation does for its caller…” | ✓ |
| 8.1 | zdanie „A body in `steps:`, taken from the complete example (§R5):” i przykład — kroki `op add` z Appendix A bez `requires:`, `effects:` i końcowego `call .tryToStore()` z handlerami; §13 nie ma żadnego przykładu kodu | ✓ |
| 8.1 | „§13” zapisane jako §R6 (tabela zbiorcza fraz); w innych hopach „§13” to §8.1, gdzie słownik jest wprowadzany | ✓ |
| 8.2, 8.3, 8.4 | tabela fraz z §13 podzielona na trzy tabele z powtórzonym nagłówkiem „Phrase / Meaning”; wiersze dosłownie | ✓ |
| 8.5 | „(§13)” przy „an `iterate over` or `match` subject” zapisane jako dwa adresy (§8.3, §23.3); „Trailing prose (above)” jako „Trailing prose (§5.6)”; zdanie o `iterate over lines as line` kończy się kropką, bez części o `case text as t` (dom w 23.3) | ✓ |
| 8.6 | potrójny grawis w tekście zapisany jako kod w linii (`` ``` ``) w trzech miejscach — w źródle stoi goły i w Markdownie dwa pierwsze wystąpienia łączą się w fragment kodu | ✓ |
| 8.6 | kontekst przykładów: `fn validateItemId(id ItemId) -> bool` nad `steps:` z fence oraz `op add(item object) -> bool` nad `example:` z tagiem `sql` — w źródle oba fragmenty stoją bez nagłówka | ✓ |
| wszystkie | wiersze „Ahead” (odesłania w przód) | ✓ (hopy 1–8) |
| 1.4, 2.3, 2.4, 2.5, 3.2, 4.4, 4.5, 6.1, 6.2, 6.3, 6.4, 7.6 | kontekst przykładu: linia `class Example` nad fragmentem (w 1.4 także nagłówek `fn validateItemId(id ItemId) -> bool`, wzięty z §11.1) i wcięcie o poziom głębiej | ✓ |
