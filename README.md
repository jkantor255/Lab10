# NextJS Labs of BackEnd Programming

## Lab 10 — środowisko testowe, CI/CD, backup i wydajność

Projekt posiada oddzielną bazę `shop_test` na porcie `5433`. Główna baza
pozostaje na porcie `5432` i jest przeznaczona wyłącznie do developmentu lub
odtworzonego środowiska demonstracyjnego.

```bash
docker compose up -d --wait
npm run db:test:prepare
npm run test:integration
npm run test:reservation
npm run test:index-plan
```

`db:test:prepare` usuwa i odtwarza wyłącznie schemat lokalnej bazy
`shop_test`, stosuje migracje i wykonuje seed. Skrypty testowe zawierają
dodatkową kontrolę nazwy i adresu bazy i odrzucają próbę zapisów do produkcji
lub innej lokalizacji.

GitHub Actions uruchamia PostgreSQL 17, resetuje i zasiewa `shop_test`,
następnie wykonuje lint, testy jednostkowe, testy integracyjne, test
konkurencyjnego rezerwowania oraz plan indeksu przed buildem aplikacji.
CI nie używa danych produkcyjnych ani wymaga danych uwierzytelniających GitHub.

Lokalny backup i przywracanie odbywają się przez Docker Compose:

```bash
npm run db:backup
npm run db:restore -- <plik.dump> --confirm
```

Pliki backupów trafiają do ignorowanego katalogu `backups/` i są tworzone w
niestandardowym formacie `pg_dump`. Restore jest jawnie zabezpieczony flagą
`--confirm`, aby nie uruchomić go przez pomyłkę. Przed restore należy zatrzymać
serwer aplikacji i sprawdzić, że Compose wskazuje właściwe środowisko.

Pomiar odpowiedzi przeglądarki można wykonać po uruchomieniu aplikacji:

```bash
npm run dev
npm run test:latency
```

Domyślnie skrypt pobiera `/`, `/product-list` i `/catalog`, wykonuje rozgrzewkę
oraz 20 pomiarów i raportuje średnią, medianę przybliżoną p50, p95 i liczbę
błędów. Parametry `APP_URL`, `LATENCY_PATHS`, `LATENCY_WARMUPS` i
`LATENCY_ITERATIONS` pozwalają dostosować próbę. Wyniki są lokalnym pomiarem i
zależą od maszyny, cache, bazy oraz obciążenia sieci; nie są gwarancją SLA.

## Test przeglądarkowy koszyka

Test E2E Playwright przygotowuje oddzielną bazę `shop_test`, uruchamia aplikację
z danymi testowymi i sprawdza:

- odmowę podglądu koszyka bez sesji,
- dodanie produktu do koszyka,
- zmianę ilości,
- usunięcie pozycji i stan pustego koszyka.

```bash
npm run test:e2e
```

Sesja testowa jest tworzona bezpośrednio w bazie testowej jako zwykły rekord
Better Auth. Test nie wywołuje GitHub OAuth, nie dodaje logowania alternatywnego
ani publicznej trasy obejścia uwierzytelnienia. Dane OAuth aplikacji są podczas
testu fikcyjne i serwer nie komunikuje się z GitHubem.

## Lab 09 — GitHub OAuth i własny koszyk

Wersje: Better Auth `1.7.7`, adapter Prisma `1.7.14`, CLI Better Auth
`1.7.7`, Next.js `16.3.8` i Prisma `7.10.1`.

Zarejestruj GitHub OAuth App z stroną główną `http://localhost:3000` oraz
callbackiem `http://localhost:3000/api/auth/callback/github`. Skopiuj
`.env.example` do `.env`, ustaw `BETTER_AUTH_SECRET` (co najmniej 32 znaki
losowych) oraz dane GitHub. `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`,
`GITHUB_CLIENT_ID` i `GITHUB_CLIENT_SECRET` są zmiennymi serwerowymi i nie
mogą mieć prefiksu `NEXT_PUBLIC_`.

Schemat CLI można odtworzyć przez:

```bash
npx --no-install auth generate --config auth.ts --adapter prisma --output auth.prisma
npx prisma validate
npx prisma migrate dev --create-only --name auth_cart
npx prisma migrate dev
npx prisma generate
```

Pomocniczy `auth.prisma` służy tylko do porównania generowanego schematu i
nie jest aktywnym schematem aplikacji. Główna konfiguracja runtime znajduje
się w `lib/auth.ts`, sesje mają wyłączony cache cookie i są sprawdzane z
bazy każdego żądania. Właściciel koszyka jest ustalany wyłącznie z
`session.user.id` w `lib/session.ts`; nie jest przyjmowany z formularza.
Należy wywołać `npm run db:migrate` przed uruchomieniem i `npm run db:seed`
wyłącznie na bazie demonstracyjnej — seed nie kasuje kont ani sesji OAuth.

Kontrakt koszyka:

| Operacja | Reguły serwera |
| --- | --- |
| `getMyCart()` | Czyta `Cart` po `session.user.id`; brak rekordu daje pusty widok. |
| `addProduct(productId)` | Atomowo dodaje jedną sztukę, uwzględnia limit 99 i stan. |
| `setQuantity(itemId, quantity)` | Aktualizuje tylko pozycję powiązaną z sesją i wymaga 1–99 oraz stanu. |
| `removeItem(itemId)` | Usuwa tylko pozycję właściciela sesji; cudze i nieistniejące ID są odmową. |

Cena i suma są liczone na serwerze z aktualnego pola `Product.price` w
groszach. Koszyk nie rezerwuje stanu. Ograniczenia bazy obejmują
`quantity BETWEEN 1 AND 99`, unikalną parę `(cartId, productId)` oraz
`onDelete` dla koszyka i produktów. Testy A/B, wygasłej sesji i konkurencyjne
dodawanie należy wykonywać na osobnej bazie testowej.

## Lab 07–08 — Sklep, PostgreSQL i Prisma

Projekt rozwija sklep z laboratorium 06 i 07. `data/products.json` jest
zwalidowanym źródłem importu i danych testowych; działająca aplikacja odczytuje
dane po stronie serwera z PostgreSQL przez Prisma ORM. Cena jest wyrażona
w groszach, a stan magazynowy w sztukach.

## Funkcje i trasy

- `/product-list` — katalog z filtrami `type`, `stock` i `sort`.
- `/product-list/[id]` — szczegóły produktu; ID jest sprawdzane przed
  wywołaniem repozytorium.
- `/product-list/image/[productId]` — bezpośrednia strona zdjęcia.
  Kliknięcie zdjęcia w katalogu przechwytuje tę trasę i otwiera modal.
- `/catalog` — lista kategorii; `/catalog/[category]` — produkty kategorii;
  `/catalog/[category]/[id]` — szczegóły tylko wtedy, gdy produkt należy do
  wskazanej kategorii.
- `/basket` i `/order-history` są powiązane z zalogowanym kontem. Koszyk
  pozwala zmieniać ilości i usuwać pozycje, a checkout zapisuje snapshoty
  nazw, kodów i cen oraz atomowo rezerwuje stan magazynowy.

### Kontrakt URL katalogu

| Parametr | Wartości | Domyślnie |
| --- | --- | --- |
| `type` | `all`, `cpu`, `gpu`, `ram`, `disk` | `all` |
| `stock` | `all`, `available`, `unavailable` | `all` |
| `sort` | `name`, `newest` | `name` |

Przykład: `/product-list?type=gpu&stock=available&sort=newest`.
Filtry łączą się, `available` oznacza `amount > 0`, a pusta lista jest
poprawnym wynikiem z linkiem do wyczyszczenia filtrów. Formularz GET zapisuje
zatwierdzone ustawienia w adresie i historii przeglądarki. Brak wartości daje
wartość domyślną; puste, nieznane lub powtórzone wartości znanych parametrów
są pomijane z komunikatem. Nieznane nazwy parametrów są ignorowane.

Sortowanie nazwy używa wspólnego `getProductNameSortKey` i porównania bajtów
UTF-8 (`Buffer.compare` w adapterze JSON, kolumna `nameSortKey` z kolacją
`C` w PostgreSQL). W obu porządkach identyfikator rośnie przy remisie.
Sortowanie `newest` porównuje daty malejąco.

## Rozwiązania i uzasadnienia

- `searchParams` i `params` są asynchroniczne w Next.js 16.3.8. Parser
  parametrów przyjmuje zwykły obiekt, uwzględnia tablice dla powtórzonych
  kluczy i przekazuje do repozytorium wyłącznie typowane kryteria. Kontrolki
  nie zastępują walidacji, bo adres można wpisać lub zmienić ręcznie.
- ID musi być dodatnim zapisem dziesiętnym bez znaku i zer wiodących,
  bezpieczną liczbą całkowitą nie większą niż `2147483647`. Zły format i brak
  produktu prowadzą do `notFound()`. Wyjątek repozytorium nie jest zamieniany
  na 404: strona oraz `generateMetadata` propagują go do bezpiecznej granicy
  awarii, bez ujawniania szczegółów użytkownikowi.
- Katalog, szczegóły, metadane, zdjęcia i promocje odczytują aktualne dane
  przy żądaniu dzięki `connection()` przed zapytaniem. Nie ma prerenderowania
  ani cache dla odczytów sklepu; awaria bazy jest błędem, a nie pustą listą
  lub brakiem produktu.
- `NavLink` jest małym komponentem klienckim używającym `usePathname`.
  Strona dokładna ma `aria-current="page"`, podstrona aktywnej sekcji
  `aria-current="location"`. To nie pobiera katalogu do przeglądarki.
  `Link` zachowuje przejścia po stronie klienta; bezpośrednie wejście
  i odświeżenie wykonują pełne żądanie. Komponent `use client` może mieć
  początkowy HTML wygenerowany po stronie serwera.
- `@products`, `@discounts` i `@modal` są slotami układu, a nie segmentami
  URL. Panel trzech rekomendowanych produktów ma stały wybór i rabat 10%.
  Pliki `default.tsx` zapewniają stan początkowy slotów, a trasa
  `@discounts/[...catchAll]` czyści panel na podstronach katalogu.
- Intercepting Route `(.)image` działa przy nawigacji z katalogu, a wejście
  bezpośrednie lub odświeżenie `/product-list/image/[productId]` renderuje
  pełną stronę. Modal zamyka się przyciskiem, kliknięciem tła lub Escape,
  ogranicza fokus do dialogu i przywraca go po zamknięciu. Wstecz/Dalej
  przywracają stan przechwyconej trasy.
- Katalog kategorii korzysta z opcjonalnego catch-all `[[...slug]]`.
  Brak segmentów oznacza `/catalog`, jeden oznacza kategorię, dwa kategorię
  i ID produktu; pozostałe długości lub niezgodność produktu z kategorią
  kończą się `notFound()`. `[...slug]` wymagałby co najmniej jednego segmentu.
  Parametry ścieżki są tablicą segmentów, a query string — obiektem
  `searchParams`.
- Tailwind CSS 4 styluje układ katalogu, kontrolki, szczegóły, promocje
  i zachowanie responsywne; CSS Modules pozostają dla charakterystycznych
  elementów kart i modalu. Użyto `@tailwindcss/postcss` — bez konfiguracji
  Tailwind 3.

## Wersje i sprawdzenia

- Node.js wymagany w laboratorium: 24 LTS (lokalne środowisko sprawdzające:
  `v26.13.0`).
- Next.js `16.3.8`, React i React DOM `19.2.8`, TypeScript `5.9.3`.
- Tailwind CSS `4.3.5`, `@tailwindcss/postcss` `4.3.5`, PostCSS `8.5.33`.
- ESLint `9.39.5`, Vitest `5.0.3`.
- Prisma CLI, Client i adapter PostgreSQL `7.10.1`; `pg` `8.23.1`;
  PostgreSQL image `postgres:17`.
- `npm test`: 45 testów zaliczonych; `npm run lint`, `npx tsc --noEmit`,
  `npm run db:validate`, `npm run db:generate` i `npm run build` zakończyły
  się pomyślnie. Build oznacza katalog i szczegóły jako dynamiczne.
- Wykonano odtworzenie obu baz z pustego schematu, migracje głównej i testowej
  bazy oraz dwukrotny seed. Po drugim seedzie pozostały 4 kategorie, 100
  produktów, 4 zamówienia demonstracyjne i identyczne wybrane wartości
  produktu ID 1 (kod, nazwa, cena, stan i data).
- Testy integracyjne, snapshotu zamówienia, rezerwacji współbieżnej i EXPLAIN
  zakończyły się powodzeniem. Próby rezerwacji ostatniej sztuki dały wyniki
  `[true, false]`, a stan końcowy `0`.
- Trwałość: stan produktu ID 1 zmieniono z `10` na `37`; wartość ujemna została
  odrzucona. Katalog i szczegóły zwracały HTTP 200 oraz stan `37` przed
  restartem, po restarcie PostgreSQL i po ponownym uruchomieniu produkcyjnego
  serwera — bez ponownego seedowania. Nawigacja przez `Link` także pokazała
  stan `37`.
- Po zatrzymaniu głównej bazy żądanie katalogu zwróciło HTTP 500, a
  przeglądarka pokazała granicę błędu zamiast pustego katalogu. Po ponownym
  uruchomieniu bazy przycisk ponawiania odświeżył stronę i przywrócił dane.
- Wykonany plan na 100 000 wierszy: przed indeksem PostgreSQL użył
  `Seq Scan + Sort` (szacowany koszt `3769.61`); po indeksie użył
  `Bitmap Index Scan` dla kategorii i nadal sortował wyniki (koszt `3365.05`).
  Pojedynczy pomiar trwał odpowiednio ok. `18.0 ms` i `11.6 ms`. Indeks
  obniżył koszt planu i czas w tym przebiegu, ale nie wyeliminował sortowania;
  czasy zależą od cache i obciążenia, nie są gwarancją wydajności.
- Lokalnie użyto obrazu `postgres:17` (serwer PostgreSQL `17.12`), z dwoma
  zdrowymi kontenerami i portami związanymi wyłącznie z `127.0.0.1`.

## Logowanie, koszyk i zamówienia

Logowanie GitHub jest opcjonalne lokalnie. Aby je włączyć, skonfiguruj
`BETTER_AUTH_URL`, `BETTER_AUTH_SECRET` (co najmniej 32 znaki),
`GITHUB_CLIENT_ID` i `GITHUB_CLIENT_SECRET` w `.env`. Callback OAuth musi
wskazywać na `/api/auth/callback/github` pod adresem `BETTER_AUTH_URL`.
Bez tych wartości aplikacja pozostaje dostępna, a sekcje konta wyświetlają
informację o wyłączonym logowaniu.

Operacje koszyka i checkout weryfikują sesję oraz własność pozycji po stronie
serwera. Checkout działa w transakcji serializowalnej z ponowieniem konfliktów
i warunkową aktualizacją stanu (`amount >= quantity`), więc równoległe
zamówienia nie mogą sprzedać tej samej sztuki. Błędy bazy nie są zamieniane na
pozorny sukces; zapisane pozycje zamówienia zachowują dane produktu z chwili
zakupu.

## PostgreSQL i Prisma

Wymagany jest Docker z Docker Compose. Skopiuj `.env.example` do `.env`
(PowerShell: `Copy-Item .env.example .env`; bash: `cp .env.example .env`) i
dostosuj poświadczenia, jeśli są inne niż domyślne ustawienia Compose.
Następnie uruchom bazę i skonfiguruj schemat oraz dane:

```bash
npm ci
docker compose up -d --wait
npm run db:validate
npm run db:generate
npm run db:migrate
npm run db:seed
```

`DATABASE_URL` w `.env.example` łączy hosta z usługą `postgres` na
`127.0.0.1:5432`; `TEST_DATABASE_URL` wskazuje odrębną bazę `shop_test` na
porcie `5433`. W kontenerze `localhost` oznacza ten kontener, dlatego
połączenia między usługami Compose używają nazwy hosta `postgres`. Hasło w
`.env` musi odpowiadać `POSTGRES_PASSWORD` oraz danym w obu URL. Zmiana
zmiennych nie aktualizuje istniejącego użytkownika ani bazy w zainicjalizowanym
wolumenie.
Nie commituj `.env`. Wolumen `shopdata` przechowuje dane głównej bazy;
zwykłe `stop`/`start` zachowują je, `down -v` usuwa je.

Healthcheck `pg_isready` potwierdza gotowość serwera do połączeń z podaną
bazą/użytkownikiem, ale nie potwierdza migracji ani poprawności danych.
`docker compose up -d --wait` czeka na status healthy.

`prisma.config.ts` konfiguruje CLI i seed. Generator tworzy typowany klient
w `lib/generated/prisma`; aplikacja używa go z `PrismaPg` i jedną współdzieloną
instancją PrismaClient po stronie serwera. Typy klienta nie walidują
niezaufanego wejścia — walidację wykonuje Zod, a trwałe reguły także CHECK,
UNIQUE i klucze obce w PostgreSQL.

`npm run db:migrate` używa `migrate dev` do lokalnego tworzenia i stosowania
migracji. Dla wdrożenia użyj `npm run db:deploy`, który stosuje zapisane
migracje bez generowania nowych. `npm run db:seed` jest osobnym, powtarzalnym
krokiem: waliduje wszystkie rekordy wejściowe przed transakcją, upsertuje
cztery kategorie i 100 produktów ze stabilnymi ID, kodami i kluczami sortowania
oraz przygotowuje fikcyjnego użytkownika, koszyk z dwiema przykładowymi
pozycjami i cztery deterministyczne zamówienia. Istniejące snapshoty zamówień
nie są nadpisywane przez ponowny seed. Dane demo pozostają przypisane do
osobnego użytkownika i nie są widoczne na kontach logowanych przez GitHub.

Migracje dodają kolację `C`, zakresy ID/cen/zapasów, format kodu, unikalności,
relacje i ograniczenia koszyka oraz zamówień. `nameSortKey` jest surową nazwą
zwróconą przez wspólną funkcję; kolacja C porządkuje jej UTF-8 bajtowo.
Indeks `Product_catalog_name_idx` ma prefiks kategorii i klucz nazwy/ID
z kolacją C; zastępuje redundantny indeks wyłącznie na `categoryId`. W
benchmarku na 100 000 wierszy zmniejszył szacowany koszt planu dla zapytania
katalogowego, ale planer wybrał skan bitmapowy po kategorii i osobne
sortowanie, a nie skan indeksu w kolejności wyników. Indeks zajmuje miejsce
i zwiększa koszt zapisów; przy małej tabeli skan sekwencyjny może być lepszy.

Testy DB sprawdzają lokalny host i nazwę `shop_test` przed zapisami. Przygotuj
bazę testową przez ustawienie `DATABASE_URL` na wartość `TEST_DATABASE_URL`,
a następnie wykonaj `npm run db:migrate` i `npm run db:seed`; przywróć potem
`DATABASE_URL` z głównej bazy przed uruchomieniem aplikacji.

- `npm run test:integration` porównuje wspólne zapytania repozytorium z
  adapterem JSON na polskich znakach, wielkości liter, remisach i
  milisekundach oraz bezpośrednio sprawdza SQL CHECK/UNIQUE/FK, ograniczenia
  koszyka i pozycji zamówień, a także snapshot. Skrypt tworzy własny klient
  Prisma; nie importuje modułu aplikacji oznaczonego `server-only`.
- `npm run test:order-snapshot` tymczasowo zmienia cenę produktu i sprawdza,
  że zapisane zamówienie pozostaje bez zmian.
- `npm run test:reservation` równolegle rezerwuje ostatnią sztukę przez
  atomowe `UPDATE ... WHERE amount >= 1`; dokładnie jedna próba ma się udać.
- `npm run test:index-plan` porównuje `EXPLAIN (ANALYZE, BUFFERS)` przed i po
  indeksie dla 100 000 wierszy tymczasowej tabeli. Działa w transakcji
  wycofywanej po teście; indeks na tabeli tymczasowej pokazuje koszt/zysk bez
  zmian w trwałym schemacie.

Trwałość sprawdzono poleceniem `npm run db:set-stock -- 1 37`; skrypt zapisuje
stan wyłącznie w lokalnej bazie `shop` i odrzuca stan ujemny. Po restarcie
kontenera PostgreSQL i produkcyjnego serwera odczytano stan `37` z katalogu
oraz szczegółów bez ponownego seedowania. Skrypt jest administracyjny, nie
publicznym API.

`npm run db:generate` i konfiguracja Prisma wymagają ustawionego
`DATABASE_URL`; sam `npm run build` nie łączy się z bazą, ponieważ odczyty
sklepu są dynamiczne i odbywają się dopiero przy żądaniu. Działająca baza jest
oczywiście wymagana podczas uruchomienia aplikacji. Build produkcyjny i
`npm run start` służą do końcowego scenariusza odbioru. Odczyty bazodanowe
wywołują `connection()` przed zapytaniem, więc szczegóły, metadane i katalog
nie są prerenderowane ani buforowane; awaria DB trafia do granicy błędu i nie
jest udawanym 404 lub pustym wynikiem.

## Źródła

- [Dynamiczne segmenty i catch-all](https://nextjs.org/docs/app/api-reference/file-conventions/dynamic-routes)
- [Page, params i searchParams](https://nextjs.org/docs/app/api-reference/file-conventions/page)
- [Obsługa not-found](https://nextjs.org/docs/app/api-reference/file-conventions/not-found)
- [Metadane](https://nextjs.org/docs/app/api-reference/functions/generate-metadata)
- [Parallel Routes](https://nextjs.org/docs/app/api-reference/file-conventions/parallel-routes)
- [Intercepting Routes](https://nextjs.org/docs/app/api-reference/file-conventions/intercepting-routes)
- [Linking and Navigating](https://nextjs.org/docs/app/getting-started/linking-and-navigating)
- [usePathname](https://nextjs.org/docs/app/api-reference/functions/use-pathname)
- [Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- [Tailwind CSS w Next.js](https://nextjs.org/docs/app/getting-started/css#tailwind-css)
- [`connection()`](https://nextjs.org/docs/app/api-reference/functions/connection)
- [Prisma ORM 7](https://www.prisma.io/docs/orm/v7)
- [Seeding Prisma 7](https://www.prisma.io/docs/orm/prisma-migrate/workflows/seeding)
- [Transakcje Prisma 7](https://www.prisma.io/docs/orm/prisma-client/queries/transactions)
- [PostgreSQL constraints](https://www.postgresql.org/docs/17/ddl-constraints.html)
- [EXPLAIN](https://www.postgresql.org/docs/17/using-explain.html)
=======
# Lab10
>>>>>>> 13febfba0b61aa268b487d27773770d334e7acbc
